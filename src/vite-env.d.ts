/// <reference types="vite/client" />

export {};

interface PlayerSnapshot   { x: number; y: number; inTunnel: boolean; }
interface CivilianSnapshot { id: number; x: number; y: number; state: string; }

interface NetworkGameState {
  scene:        string;
  phase?:       'playing' | 'roundClear' | 'gameOver';
  role?:        'p1' | 'p2';
  health?:      number;
  round?:       number;
  bondRadius?:  number;
  bondState?:   'bonded' | 'separated';
  p1Score?:     number;
  p2Score?:     number;
  civDelivered?: number;
  civTotal?:    number;
  players?:     PlayerSnapshot[];
  civilians?:   CivilianSnapshot[];
}

interface TestSeam {
  ready:          boolean;
  sceneKey:       string | null;
  role:           'p1' | 'p2' | null;
  roomCode:       string | null;
  partnerJoined:  boolean;
  partnerLeft:    boolean;
  state:          () => NetworkGameState;
  commands:       {
    createRoom: () => void;
    joinRoom:   (code: string) => void;
    startGame:  () => void;
  };
}

declare global {
  interface Window { __TEST__?: TestSeam; }
}
