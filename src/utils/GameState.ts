import { CONFIG } from '../config';

export type BondState = 'bonded' | 'separated';

// Singleton — import and mutate in any scene without scene-to-scene passing.
export class GameState {
  health: number = CONFIG.HEALTH_MAX;
  p1Score    = 0;
  p2Score    = 0;
  roundNumber = 1;
  bond: BondState = 'bonded';
  roundStartTime  = 0;   // ms timestamp from Phaser time

  civiliansDelivered = 0;
  civiliansTotal     = 0;

  get bondRadius(): number {
    return Math.max(
      CONFIG.BOND_RADIUS_BASE - (this.roundNumber - 1) * CONFIG.BOND_RADIUS_DECREASE,
      CONFIG.BOND_RADIUS_MIN,
    );
  }

  get civiliansThisRound(): number {
    return CONFIG.CIVILIANS_BASE + (this.roundNumber - 1) * CONFIG.CIVILIANS_PER_ROUND;
  }

  get hazardsThisRound(): number {
    return CONFIG.HAZARDS_BASE + (this.roundNumber - 1) * CONFIG.HAZARDS_PER_ROUND;
  }

  isRoundComplete(): boolean {
    return this.civiliansDelivered >= this.civiliansTotal;
  }

  beginRound(nowMs: number): void {
    this.roundStartTime    = nowMs;
    this.civiliansDelivered = 0;
    this.civiliansTotal    = this.civiliansThisRound;
    this.bond = 'bonded';
  }

  advanceRound(): void {
    this.roundNumber++;
  }

  fullReset(): void {
    this.health      = CONFIG.HEALTH_MAX;
    this.p1Score     = 0;
    this.p2Score     = 0;
    this.roundNumber = 1;
    this.bond        = 'bonded';
    this.civiliansDelivered = 0;
    this.civiliansTotal     = 0;
    this.roundStartTime     = 0;
  }
}

export const gameState = new GameState();
