import Phaser from 'phaser';
import { CONFIG } from '../config';
import { Wall } from '../entities/Wall';
import { InputManager } from '../input/InputManager';
import { NetworkManager } from '../network/NetworkManager';
import type { Snapshot } from '../../shared/types';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export class GameScene extends Phaser.Scene {
  // Passed in via scene.start data
  private network!: NetworkManager;
  private role: 'p1' | 'p2' = 'p1';

  // Local keyboard reading (only for this client's own player)
  private localInput!: InputManager;

  // Visual player rectangles — positions driven by server snapshots
  private p1Rect!: Phaser.GameObjects.Rectangle;
  private p2Rect!: Phaser.GameObjects.Rectangle;

  // Dynamic world objects (built from snapshots)
  private civRects:     Map<number, Phaser.GameObjects.Rectangle> = new Map();
  private hazardRects:  Phaser.GameObjects.Rectangle[] = [];
  private hazardLabels: Phaser.GameObjects.Text[]      = [];
  private lastRound     = 0;

  // Graphics
  private bondGfx!:      Phaser.GameObjects.Graphics;
  private indicatorGfx!: Phaser.GameObjects.Graphics;

  // Overlay (round-clear / game-over / partner-left)
  private overlayBg!:   Phaser.GameObjects.Rectangle;
  private overlayMsg!:  Phaser.GameObjects.Text;
  private overlayPhase: 'playing' | 'roundClear' | 'gameOver' | 'partnerLeft' = 'playing';

  // Latest server snapshot
  private latestSnap: Snapshot | null = null;

  constructor() { super('GameScene'); }

  // ─── LIFECYCLE ─────────────────────────────────────────────────────────────

  create(data: { network: NetworkManager; role: 'p1' | 'p2' }): void {
    this.network      = data.network;
    this.role         = data.role;
    this.latestSnap   = null;
    this.overlayPhase = 'playing';
    this.lastRound    = 0;
    this.civRects     = new Map();
    this.hazardRects  = [];
    this.hazardLabels = [];

    // Keyboard: local player only
    this.localInput = new InputManager(this, this.role === 'p1' ? 'wasd' : 'arrows');

    this.drawWorld();
    this.createWalls();
    this.createPlayerRects();
    this.setupCamera();
    this.setupGraphics();
    this.createOverlay();

    this.network.on('snapshot',    (msg) => { this.latestSnap = msg.snap; });
    this.network.on('partnerLeft', ()    => { this.showOverlay('انتهت اللعبة\nاللاعب الآخر غادر', 'partnerLeft'); });

    this.scene.launch('HUDScene');
    this.exposeTestSeam();
  }

  update(_time: number, delta: number): void {
    // Send local input to server every frame
    this.network.send({
      t: 'input',
      input: {
        left:  this.localInput.left,
        right: this.localInput.right,
        up:    this.localInput.up,
        down:  this.localInput.down,
      },
    });

    // Client-side prediction for local player (reduces perceived latency)
    this.predictLocalPlayer(delta);

    // Apply latest server snapshot
    if (this.latestSnap) this.applySnapshot(this.latestSnap);

    this.drawBondTether();
    this.drawPartnerIndicator();
  }

  // ─── SETUP ─────────────────────────────────────────────────────────────────

  private drawWorld(): void {
    const { WORLD_WIDTH, WORLD_HEIGHT, SURFACE_HEIGHT } = CONFIG;
    const g = this.add.graphics();

    g.fillStyle(0x1c2833, 1);
    g.fillRect(0, 0, WORLD_WIDTH, SURFACE_HEIGHT);

    g.fillStyle(0x0f0a06, 1);
    g.fillRect(0, SURFACE_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT - SURFACE_HEIGHT);

    g.lineStyle(6, 0x6b4c2a, 1);
    g.lineBetween(0, SURFACE_HEIGHT, WORLD_WIDTH, SURFACE_HEIGHT);

    const hx = CONFIG.TUNNEL_HUB_X, hy = CONFIG.TUNNEL_HUB_Y;
    const hw = CONFIG.TUNNEL_HUB_WIDTH, hh = CONFIG.TUNNEL_HUB_HEIGHT;
    g.fillStyle(0x27ae60, 0.25);
    g.fillRect(hx, hy, hw, hh);
    g.lineStyle(3, 0x27ae60, 0.8);
    g.strokeRect(hx, hy, hw, hh);

    this.add.text(220, 28, 'المنطقة الخطرة — السطح', {
      fontSize: '22px', color: '#e74c3c',
    });
    this.add.text(hx + hw / 2, hy + hh / 2, 'الملجأ\nالآمن', {
      fontSize: '20px', color: '#2ecc71', align: 'center',
    }).setOrigin(0.5);
  }

  private createWalls(): void {
    const gfx = this.add.graphics();
    gfx.fillStyle(0x5d4037, 1);
    gfx.lineStyle(2, 0x8d6e63, 0.7);
    for (const def of CONFIG.TUNNEL_WALLS) {
      new Wall(def.x, def.y, def.w, def.h).draw(gfx);
    }
  }

  private createPlayerRects(): void {
    // Spawn at hub centre — server will correct positions on first snapshot
    const sx = CONFIG.TUNNEL_HUB_X + CONFIG.TUNNEL_HUB_WIDTH  / 2;
    const sy = CONFIG.TUNNEL_HUB_Y + CONFIG.TUNNEL_HUB_HEIGHT / 2;
    this.p1Rect = this.add.rectangle(sx - 40, sy, CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT, CONFIG.P1_COLOR);
    this.p2Rect = this.add.rectangle(sx + 40, sy, CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT, CONFIG.P2_COLOR);
  }

  private setupCamera(): void {
    const { WORLD_WIDTH, WORLD_HEIGHT, CAMERA_LERP, VIEWPORT_WIDTH, VIEWPORT_HEIGHT } = CONFIG;
    const cam = this.cameras.main;

    // Single full-screen camera following the local player (Part B)
    cam.setViewport(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    cam.startFollow(
      this.role === 'p1' ? this.p1Rect : this.p2Rect,
      true, CAMERA_LERP, CAMERA_LERP,
    );
  }

  private setupGraphics(): void {
    // Bond tether — world space
    this.bondGfx = this.add.graphics();
    // Partner indicator — screen-space (scrollFactor 0)
    this.indicatorGfx = this.add.graphics().setScrollFactor(0);
  }

  private createOverlay(): void {
    const VW = CONFIG.VIEWPORT_WIDTH, VH = CONFIG.VIEWPORT_HEIGHT;
    this.overlayBg  = this.add.rectangle(VW / 2, VH / 2, VW, VH, 0x000000, 0.65)
      .setScrollFactor(0).setVisible(false).setDepth(10);
    this.overlayMsg = this.add.text(VW / 2, VH / 2, '', {
      fontSize: '42px', color: '#f1c40f', align: 'center',
    }).setScrollFactor(0).setOrigin(0.5).setVisible(false).setDepth(11);
  }

  // ─── UPDATE HELPERS ────────────────────────────────────────────────────────

  private predictLocalPlayer(delta: number): void {
    const dt   = Math.min(delta / 1000, 0.1);
    const rect = this.role === 'p1' ? this.p1Rect : this.p2Rect;
    const inp  = this.localInput;

    let dx = 0, dy = 0;
    if (inp.left)  dx -= CONFIG.PLAYER_SPEED;
    if (inp.right) dx += CONFIG.PLAYER_SPEED;
    if (inp.up)    dy -= CONFIG.PLAYER_SPEED;
    if (inp.down)  dy += CONFIG.PLAYER_SPEED;
    if (dx !== 0 && dy !== 0) { dx /= Math.SQRT2; dy /= Math.SQRT2; }

    const hw = CONFIG.PLAYER_WIDTH  / 2;
    const hh = CONFIG.PLAYER_HEIGHT / 2;
    rect.x = Phaser.Math.Clamp(rect.x + dx * dt, hw, CONFIG.WORLD_WIDTH  - hw);
    rect.y = Phaser.Math.Clamp(rect.y + dy * dt, hh, CONFIG.WORLD_HEIGHT - hh);
  }

  private applySnapshot(snap: Snapshot): void {
    const [p1s, p2s] = snap.players;
    const localIdx   = this.role === 'p1' ? 0 : 1;
    const localSnap  = this.role === 'p1' ? p1s : p2s;
    const remoteSnap = this.role === 'p1' ? p2s : p1s;
    const localRect  = this.role === 'p1' ? this.p1Rect : this.p2Rect;
    const remoteRect = this.role === 'p1' ? this.p2Rect : this.p1Rect;

    // Local player: soft-correct prediction toward authoritative position
    const errX = Math.abs(localRect.x - localSnap.x);
    const errY = Math.abs(localRect.y - localSnap.y);
    if (errX > 60 || errY > 60) {
      localRect.x = localSnap.x;  // hard snap on large error
      localRect.y = localSnap.y;
    } else {
      localRect.x = lerp(localRect.x, localSnap.x, 0.15);
      localRect.y = lerp(localRect.y, localSnap.y, 0.15);
    }

    // Remote player: lerp toward server position
    remoteRect.x = lerp(remoteRect.x, remoteSnap.x, 0.30);
    remoteRect.y = lerp(remoteRect.y, remoteSnap.y, 0.30);

    // Hazards (rebuild only when round changes)
    if (snap.round !== this.lastRound) {
      this.rebuildHazards(snap);
      this.lastRound = snap.round;
    }

    // Civilians (create/update/hide)
    for (const civ of snap.civilians) {
      let rect = this.civRects.get(civ.id);
      if (!rect) {
        rect = this.add.rectangle(civ.x, civ.y, CONFIG.CIVILIAN_WIDTH, CONFIG.CIVILIAN_HEIGHT, CONFIG.CIVILIAN_COLOR);
        this.civRects.set(civ.id, rect);
      }
      const delivered = civ.state === 'delivered';
      rect.setVisible(!delivered);
      if (!delivered) { rect.x = civ.x; rect.y = civ.y; }
    }

    // HUD registry
    this.registry.set('health',       snap.health);
    this.registry.set('p1Score',      snap.p1Score);
    this.registry.set('p2Score',      snap.p2Score);
    this.registry.set('round',        snap.round);
    this.registry.set('bond',         snap.bond);
    this.registry.set('civDelivered', snap.civDelivered);
    this.registry.set('civTotal',     snap.civTotal);
    this.registry.set('bondRadius',   snap.bondRadius);

    // Phase overlays
    if (snap.phase === 'roundClear'  && this.overlayPhase === 'playing')   this.showOverlay('أحسنت!\nالجولة التالية…', 'roundClear');
    if (snap.phase === 'playing'     && this.overlayPhase === 'roundClear') this.hideOverlay();
    if (snap.phase === 'gameOver'    && this.overlayPhase === 'playing')    this.showOverlay('انتهت اللعبة', 'gameOver');

    void localIdx; // suppress unused warning (used implicitly via localSnap)
  }

  private rebuildHazards(snap: Snapshot): void {
    for (const r of this.hazardRects)  r.destroy();
    for (const t of this.hazardLabels) t.destroy();
    this.hazardRects  = [];
    this.hazardLabels = [];
    for (const h of snap.hazards) {
      this.hazardRects.push(
        this.add.rectangle(h.x, h.y, CONFIG.HAZARD_WIDTH, CONFIG.HAZARD_HEIGHT, CONFIG.HAZARD_COLOR),
      );
      this.hazardLabels.push(
        this.add.text(h.x, h.y - CONFIG.HAZARD_HEIGHT / 2 - 18, 'خطر', {
          fontSize: '14px', color: '#e74c3c',
        }).setOrigin(0.5),
      );
    }
  }

  // ─── RENDERING ─────────────────────────────────────────────────────────────

  private drawBondTether(): void {
    const snap   = this.latestSnap;
    const bonded = snap ? snap.bond === 'bonded' : true;
    const radius = snap?.bondRadius ?? CONFIG.BOND_RADIUS_BASE;
    const color  = bonded ? 0x27ae60 : 0xe74c3c;

    this.bondGfx.clear();
    this.bondGfx.lineStyle(1, color, 0.18);
    this.bondGfx.strokeCircle(this.p1Rect.x, this.p1Rect.y, radius);
    this.bondGfx.strokeCircle(this.p2Rect.x, this.p2Rect.y, radius);
    this.bondGfx.lineStyle(3, color, 0.75);
    this.bondGfx.lineBetween(this.p1Rect.x, this.p1Rect.y, this.p2Rect.x, this.p2Rect.y);
  }

  private drawPartnerIndicator(): void {
    this.indicatorGfx.clear();
    const remoteRect  = this.role === 'p1' ? this.p2Rect : this.p1Rect;
    const remoteColor = this.role === 'p1' ? CONFIG.P2_COLOR : CONFIG.P1_COLOR;
    const cam         = this.cameras.main;

    // Partner screen position
    const sx = remoteRect.x - cam.scrollX;
    const sy = remoteRect.y - cam.scrollY;
    const VW = CONFIG.VIEWPORT_WIDTH, VH = CONFIG.VIEWPORT_HEIGHT;
    const M  = 22;

    // On-screen — no indicator needed
    if (sx >= M && sx <= VW - M && sy >= M && sy <= VH - M) return;

    const cx = VW / 2, cy = VH / 2;
    const dx = sx - cx, dy = sy - cy;
    const angle = Math.atan2(dy, dx);

    let ex: number, ey: number;
    if (Math.abs(dy) * VW <= Math.abs(dx) * VH) {
      const sign = dx > 0 ? 1 : -1;
      ex = cx + sign * (VW / 2 - M);
      ey = cy + dy * (VW / 2 - M) / Math.abs(dx || 1);
    } else {
      const sign = dy > 0 ? 1 : -1;
      ey = cy + sign * (VH / 2 - M);
      ex = cx + dx * (VH / 2 - M) / Math.abs(dy || 1);
    }
    ex = Phaser.Math.Clamp(ex, M, VW - M);
    ey = Phaser.Math.Clamp(ey, M, VH - M);

    const R = 10;
    this.indicatorGfx.fillStyle(remoteColor, 0.9);
    this.indicatorGfx.fillTriangle(
      ex + Math.cos(angle) * R,           ey + Math.sin(angle) * R,
      ex + Math.cos(angle + 2.4) * R * 0.6, ey + Math.sin(angle + 2.4) * R * 0.6,
      ex + Math.cos(angle - 2.4) * R * 0.6, ey + Math.sin(angle - 2.4) * R * 0.6,
    );
  }

  // ─── OVERLAY ───────────────────────────────────────────────────────────────

  private showOverlay(
    msg: string,
    phase: 'roundClear' | 'gameOver' | 'partnerLeft',
  ): void {
    this.overlayPhase = phase;
    this.overlayMsg.setText(msg);
    this.overlayBg.setVisible(true);
    this.overlayMsg.setVisible(true);
  }

  private hideOverlay(): void {
    this.overlayPhase = 'playing';
    this.overlayBg.setVisible(false);
    this.overlayMsg.setVisible(false);
  }

  // ─── TEST SEAM ─────────────────────────────────────────────────────────────

  private exposeTestSeam(): void {
    const self = this;
    window.__TEST__ = {
      ready:         true,
      sceneKey:      'GameScene',
      role:          this.role,
      roomCode:      window.__TEST__?.roomCode ?? null,
      partnerJoined: window.__TEST__?.partnerJoined ?? false,
      partnerLeft:   false,
      state: () => {
        const snap = self.latestSnap;
        if (!snap) return { scene: 'GameScene', role: self.role };
        return {
          scene:        'GameScene',
          phase:        snap.phase,
          role:         self.role,
          health:       snap.health,
          round:        snap.round,
          bondRadius:   snap.bondRadius,
          bondState:    snap.bond,
          p1Score:      snap.p1Score,
          p2Score:      snap.p2Score,
          civDelivered: snap.civDelivered,
          civTotal:     snap.civTotal,
          players:      snap.players,
          civilians:    snap.civilians,
        };
      },
      commands: {
        createRoom: () => {},
        joinRoom:   () => {},
        startGame:  () => {},
      },
    };

    // Keep partnerLeft flag on test seam so disconnect test can check it
    this.network.on('partnerLeft', () => {
      if (window.__TEST__) window.__TEST__.partnerLeft = true;
    });
  }
}
