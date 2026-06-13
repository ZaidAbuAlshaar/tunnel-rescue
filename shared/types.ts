// ── Shared message protocol between server and browser client ──────────────

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface PlayerSnap {
  x: number;
  y: number;
  inTunnel: boolean;
}

export interface CivSnap {
  id: number;
  x: number;
  y: number;
  state: string;          // 'idle' | 'following' | 'delivered'
  escortedBy: number | null;
}

export interface HazardSnap {
  x: number;
  y: number;
}

export interface Snapshot {
  seq: number;
  phase: 'playing' | 'roundClear' | 'gameOver';
  round: number;
  health: number;
  p1Score: number;
  p2Score: number;
  bond: 'bonded' | 'separated';
  bondRadius: number;
  civDelivered: number;
  civTotal: number;
  players: [PlayerSnap, PlayerSnap];
  civilians: CivSnap[];
  hazards: HazardSnap[];
}

// ── Server → Client ─────────────────────────────────────────────────────────

export type S2C =
  | { t: 'roomCreated'; code: string; role: 'p1' }
  | { t: 'roomJoined';  role: 'p2' }
  | { t: 'partnerJoined' }
  | { t: 'snapshot';    snap: Snapshot }
  | { t: 'partnerLeft' }
  | { t: 'error';       msg: string };

// ── Client → Server ─────────────────────────────────────────────────────────

export type C2S =
  | { t: 'createRoom' }
  | { t: 'joinRoom';  code: string }
  | { t: 'startGame' }
  | { t: 'input';     input: PlayerInput };
