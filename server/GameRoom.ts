import { WebSocket } from 'ws';
import { CONFIG } from '../src/config.js';
import type { PlayerInput, Snapshot, S2C } from '../shared/types.js';

// ── Pure math (no Phaser) ──────────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

function dist2D(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

function resolveWall(
  ex: number, ey: number, ew: number, eh: number,
  wx: number, wy: number, ww: number, wh: number,
): { dx: number; dy: number } {
  const overlapX = Math.min(ex + ew / 2, wx + ww) - Math.max(ex - ew / 2, wx);
  const overlapY = Math.min(ey + eh / 2, wy + wh) - Math.max(ey - eh / 2, wy);
  if (overlapX <= 0 || overlapY <= 0) return { dx: 0, dy: 0 };
  if (overlapX <= overlapY) {
    return { dx: ex < wx + ww / 2 ? -overlapX : overlapX, dy: 0 };
  }
  return { dx: 0, dy: ey < wy + wh / 2 ? -overlapY : overlapY };
}

function resolveAllWalls(entity: { x: number; y: number }, ew: number, eh: number): void {
  for (const w of CONFIG.TUNNEL_WALLS) {
    const { dx, dy } = resolveWall(entity.x, entity.y, ew, eh, w.x, w.y, w.w, w.h);
    entity.x += dx;
    entity.y += dy;
  }
}

// ── Internal state types ───────────────────────────────────────────────────

interface PState { x: number; y: number; inTunnel: boolean; }

interface CState {
  id: number; x: number; y: number;
  state: 'idle' | 'following' | 'delivered';
  escortedBy: 0 | 1 | null;
}

interface HState { x: number; y: number; }

interface RoomState {
  players:       [PState, PState];
  civilians:     CState[];
  hazards:       HState[];
  health:        number;
  p1Score:       number;
  p2Score:       number;
  round:         number;
  bond:          'bonded' | 'separated';
  bondRadius:    number;
  civDelivered:  number;
  civTotal:      number;
  delivered:     Set<number>;
  roundStartMs:  number;
  phase:         'playing' | 'roundClear' | 'gameOver';
  clearMs:       number;   // ms remaining in roundClear
  transitioning: boolean;
}

// ── GameRoom ───────────────────────────────────────────────────────────────

export class GameRoom {
  private p1: WebSocket;
  private p2: WebSocket | null = null;
  private p1Input: PlayerInput = { left: false, right: false, up: false, down: false };
  private p2Input: PlayerInput = { left: false, right: false, up: false, down: false };
  private roomState: RoomState | null = null;
  private tickHandle: ReturnType<typeof setInterval> | null = null;
  private seq = 0;

  readonly code: string;

  constructor(code: string, p1: WebSocket) {
    this.code = code;
    this.p1   = p1;
  }

  isFull(): boolean { return this.p2 !== null; }

  addP2(ws: WebSocket): void {
    this.p2 = ws;
    this.send(this.p1, { t: 'partnerJoined' });
  }

  receiveInput(ws: WebSocket, input: PlayerInput): void {
    if (ws === this.p1) this.p1Input = input;
    else if (ws === this.p2) this.p2Input = input;
  }

  startGame(): void {
    this.roomState  = this.makeState(1);
    this.tickHandle = setInterval(() => this.tick(), 50);  // 20 Hz
    this.broadcast({ t: 'snapshot', snap: this.buildSnap() });
  }

  handleDisconnect(ws: WebSocket): void {
    if (this.tickHandle) { clearInterval(this.tickHandle); this.tickHandle = null; }
    const other = ws === this.p1 ? this.p2 : this.p1;
    if (other && other.readyState === WebSocket.OPEN) {
      this.send(other, { t: 'partnerLeft' });
    }
  }

  // ── Private ──────────────────────────────────────────────────────────────

  private makeState(round: number): RoomState {
    const startX = CONFIG.TUNNEL_HUB_X + CONFIG.TUNNEL_HUB_WIDTH  / 2;
    const startY = CONFIG.TUNNEL_HUB_Y + CONFIG.TUNNEL_HUB_HEIGHT / 2;

    const civCount = CONFIG.CIVILIANS_BASE + (round - 1) * CONFIG.CIVILIANS_PER_ROUND;
    const hazCount = CONFIG.HAZARDS_BASE   + (round - 1) * CONFIG.HAZARDS_PER_ROUND;

    return {
      players: [
        { x: startX - 40, y: startY, inTunnel: true },
        { x: startX + 40, y: startY, inTunnel: true },
      ],
      civilians:    this.spawnCivilians(civCount),
      hazards:      this.spawnHazards(hazCount),
      health:       CONFIG.HEALTH_MAX,
      p1Score:      this.roomState?.p1Score ?? 0,
      p2Score:      this.roomState?.p2Score ?? 0,
      round,
      bond:         'bonded',
      bondRadius:   this.bondRadius(round),
      civDelivered: 0,
      civTotal:     civCount,
      delivered:    new Set(),
      roundStartMs: Date.now(),
      phase:        'playing',
      clearMs:      0,
      transitioning: false,
    };
  }

  private spawnCivilians(count: number): CState[] {
    const civs: CState[] = [];
    const usedX: number[] = [];
    for (let i = 0; i < count; i++) {
      let x: number;
      do { x = rand(200, CONFIG.WORLD_WIDTH - 200); }
      while (usedX.some(ux => Math.abs(ux - x) < 180));
      usedX.push(x);
      const y = rand(100, CONFIG.SURFACE_HEIGHT - 60);
      civs.push({ id: i, x, y, state: 'idle', escortedBy: null });
    }
    return civs;
  }

  private spawnHazards(count: number): HState[] {
    const hzs: HState[] = [];
    const usedX: number[] = [];
    for (let i = 0; i < count; i++) {
      let x: number;
      do { x = rand(150, CONFIG.WORLD_WIDTH - 150); }
      while (usedX.some(ux => Math.abs(ux - x) < 200));
      usedX.push(x);
      const y = rand(100, CONFIG.SURFACE_HEIGHT - 80);
      hzs.push({ x, y });
    }
    return hzs;
  }

  private bondRadius(round: number): number {
    return Math.max(
      CONFIG.BOND_RADIUS_BASE - (round - 1) * CONFIG.BOND_RADIUS_DECREASE,
      CONFIG.BOND_RADIUS_MIN,
    );
  }

  private tick(): void {
    const s = this.roomState;
    if (!s) return;

    const DT = 50 / 1000;  // 50 ms in seconds

    if (s.phase === 'roundClear') {
      s.clearMs -= 50;
      if (s.clearMs <= 0) this.nextRound();
      this.broadcast({ t: 'snapshot', snap: this.buildSnap() });
      return;
    }

    if (s.phase === 'gameOver') {
      this.broadcast({ t: 'snapshot', snap: this.buildSnap() });
      return;
    }

    // ── Players ─────────────────────────────────────────────────────────
    this.movePlayer(s.players[0], this.p1Input, DT);
    resolveAllWalls(s.players[0], CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT);
    s.players[0].inTunnel = s.players[0].y > CONFIG.SURFACE_HEIGHT;

    this.movePlayer(s.players[1], this.p2Input, DT);
    resolveAllWalls(s.players[1], CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT);
    s.players[1].inTunnel = s.players[1].y > CONFIG.SURFACE_HEIGHT;

    // ── Bond ────────────────────────────────────────────────────────────
    const radius = this.bondRadius(s.round);
    s.bondRadius = radius;
    s.bond = dist2D(s.players[0].x, s.players[0].y, s.players[1].x, s.players[1].y) <= radius
      ? 'bonded' : 'separated';

    // ── Civilians ────────────────────────────────────────────────────────
    const hubCX = CONFIG.TUNNEL_HUB_X + CONFIG.TUNNEL_HUB_WIDTH  / 2;
    const hubCY = CONFIG.TUNNEL_HUB_Y + CONFIG.TUNNEL_HUB_HEIGHT / 2;

    for (const civ of s.civilians) {
      if (civ.state === 'delivered') continue;

      if (civ.state === 'idle') {
        const d0 = dist2D(civ.x, civ.y, s.players[0].x, s.players[0].y);
        const d1 = dist2D(civ.x, civ.y, s.players[1].x, s.players[1].y);
        if (Math.min(d0, d1) < CONFIG.ESCORT_RADIUS) {
          civ.state = 'following';
          civ.escortedBy = d0 <= d1 ? 0 : 1;
        }
      }

      if (civ.state === 'following' && s.bond === 'bonded' && civ.escortedBy !== null) {
        const escort = s.players[civ.escortedBy];
        const tx = escort.x;
        const ty = escort.y + CONFIG.PLAYER_HEIGHT * 0.6;
        const d  = dist2D(civ.x, civ.y, tx, ty);
        if (d > 6) {
          const ang = Math.atan2(ty - civ.y, tx - civ.x);
          const spd = Math.min(CONFIG.CIVILIAN_FOLLOW_SPEED, d * 3);
          civ.x += Math.cos(ang) * spd * DT;
          civ.y += Math.sin(ang) * spd * DT;
        }
        resolveAllWalls(civ, CONFIG.CIVILIAN_WIDTH, CONFIG.CIVILIAN_HEIGHT);

        if (Math.abs(civ.x - hubCX) < CONFIG.TUNNEL_HUB_WIDTH  / 2 &&
            Math.abs(civ.y - hubCY) < CONFIG.TUNNEL_HUB_HEIGHT / 2) {
          civ.state = 'delivered';
        }
      }
    }

    // ── Deliveries ───────────────────────────────────────────────────────
    for (const civ of s.civilians) {
      if (civ.state === 'delivered' && !s.delivered.has(civ.id)) {
        s.delivered.add(civ.id);
        s.civDelivered++;
        if (civ.escortedBy === 0) s.p1Score += CONFIG.POINTS_PER_CIVILIAN;
        else                       s.p2Score += CONFIG.POINTS_PER_CIVILIAN;
      }
    }

    // ── Health ───────────────────────────────────────────────────────────
    const onSurface0 = !s.players[0].inTunnel;
    const onSurface1 = !s.players[1].inTunnel;
    let drain = 0;
    if (onSurface0 || onSurface1) {
      drain += CONFIG.HEALTH_DRAIN_SURFACE;
      for (const h of s.hazards) {
        if (onSurface0 && this.hitsHazard(s.players[0], h)) { drain += CONFIG.HEALTH_DRAIN_HAZARD; break; }
        if (onSurface1 && this.hitsHazard(s.players[1], h)) { drain += CONFIG.HEALTH_DRAIN_HAZARD; break; }
      }
    }
    if (!onSurface0 && !onSurface1) drain -= CONFIG.HEALTH_REGEN_TUNNEL;
    s.health = clamp(s.health - drain * DT, 0, CONFIG.HEALTH_MAX);
    if (s.health <= 0) { s.phase = 'gameOver'; }

    // ── Round complete ───────────────────────────────────────────────────
    if (!s.transitioning && s.civDelivered >= s.civTotal &&
        s.players[0].inTunnel && s.players[1].inTunnel) {
      s.transitioning = true;
      const elapsed = (Date.now() - s.roundStartMs) / 1000;
      const frac  = Math.max(0, 1 - elapsed / CONFIG.SPEED_BONUS_SECONDS);
      const bonus = Math.floor(CONFIG.SPEED_BONUS_MAX * frac);
      s.p1Score += CONFIG.ROUND_COMPLETION_BONUS + bonus;
      s.p2Score += CONFIG.ROUND_COMPLETION_BONUS + bonus;
      s.phase   = 'roundClear';
      s.clearMs = 3_000;
    }

    this.broadcast({ t: 'snapshot', snap: this.buildSnap() });
  }

  private nextRound(): void {
    const prev = this.roomState!;
    this.roomState = this.makeState(prev.round + 1);
    // carry forward scores (makeState reads them from this.roomState which still points to prev at call time)
    this.roomState.p1Score = prev.p1Score;
    this.roomState.p2Score = prev.p2Score;
  }

  private movePlayer(p: PState, input: PlayerInput, dt: number): void {
    let dx = 0, dy = 0;
    if (input.left)  dx -= CONFIG.PLAYER_SPEED;
    if (input.right) dx += CONFIG.PLAYER_SPEED;
    if (input.up)    dy -= CONFIG.PLAYER_SPEED;
    if (input.down)  dy += CONFIG.PLAYER_SPEED;
    if (dx !== 0 && dy !== 0) { dx *= 1 / Math.SQRT2; dy *= 1 / Math.SQRT2; }
    const hw = CONFIG.PLAYER_WIDTH  / 2;
    const hh = CONFIG.PLAYER_HEIGHT / 2;
    p.x = clamp(p.x + dx * dt, hw, CONFIG.WORLD_WIDTH  - hw);
    p.y = clamp(p.y + dy * dt, hh, CONFIG.WORLD_HEIGHT - hh);
  }

  private hitsHazard(p: PState, h: HState): boolean {
    return (
      Math.abs(p.x - h.x) < (CONFIG.HAZARD_WIDTH  + CONFIG.PLAYER_WIDTH)  / 2 &&
      Math.abs(p.y - h.y) < (CONFIG.HAZARD_HEIGHT + CONFIG.PLAYER_HEIGHT) / 2
    );
  }

  private buildSnap(): Snapshot {
    const s = this.roomState!;
    return {
      seq:         ++this.seq,
      phase:       s.phase,
      round:       s.round,
      health:      s.health,
      p1Score:     s.p1Score,
      p2Score:     s.p2Score,
      bond:        s.bond,
      bondRadius:  s.bondRadius,
      civDelivered: s.civDelivered,
      civTotal:    s.civTotal,
      players:     [
        { x: s.players[0].x, y: s.players[0].y, inTunnel: s.players[0].inTunnel },
        { x: s.players[1].x, y: s.players[1].y, inTunnel: s.players[1].inTunnel },
      ],
      civilians: s.civilians.map(c => ({
        id: c.id, x: c.x, y: c.y, state: c.state, escortedBy: c.escortedBy,
      })),
      hazards: s.hazards.map(h => ({ x: h.x, y: h.y })),
    };
  }

  private send(ws: WebSocket, msg: S2C): void {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }

  private broadcast(msg: S2C): void {
    this.send(this.p1, msg);
    if (this.p2) this.send(this.p2, msg);
  }
}

function rand(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min));
}
