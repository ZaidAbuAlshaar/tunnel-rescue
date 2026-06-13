import Phaser from 'phaser';
import { CONFIG } from '../config';
import { createCivilianPlaceholder } from '../assets';
import { Player } from './Player';

export type CivilianState = 'idle' | 'following' | 'delivered';

export class Civilian {
  private static _nextId = 0;
  static resetIds() { Civilian._nextId = 0; }

  readonly id: number;
  readonly rect: Phaser.GameObjects.Rectangle;
  state: CivilianState = 'idle';
  escortedBy: Player | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.id   = Civilian._nextId++;
    this.rect = createCivilianPlaceholder(scene, x, y);
  }

  get x() { return this.rect.x; }
  get y() { return this.rect.y; }

  update(delta: number, bonded: boolean, p1: Player, p2: Player): void {
    if (this.state === 'delivered') return;

    if (this.state === 'idle') {
      const d1 = Phaser.Math.Distance.Between(this.x, this.y, p1.x, p1.y);
      const d2 = Phaser.Math.Distance.Between(this.x, this.y, p2.x, p2.y);
      const closer = d1 <= d2 ? p1 : p2;
      if (Math.min(d1, d2) < CONFIG.ESCORT_RADIUS) {
        this.state     = 'following';
        this.escortedBy = closer;
      }
    }

    if (this.state === 'following' && bonded && this.escortedBy) {
      const dt  = delta / 1000;
      const tx  = this.escortedBy.x;
      const ty  = this.escortedBy.y + CONFIG.PLAYER_HEIGHT * 0.6;
      const dist = Phaser.Math.Distance.Between(this.x, this.y, tx, ty);
      if (dist > 6) {
        const ang = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
        const spd = Math.min(CONFIG.CIVILIAN_FOLLOW_SPEED, dist * 3);
        this.rect.x += Math.cos(ang) * spd * dt;
        this.rect.y += Math.sin(ang) * spd * dt;
      }
      if (this.inHubZone()) {
        this.state = 'delivered';
        this.rect.setVisible(false);
      }
    }
  }

  private inHubZone(): boolean {
    const cx = CONFIG.TUNNEL_HUB_X + CONFIG.TUNNEL_HUB_WIDTH  / 2;
    const cy = CONFIG.TUNNEL_HUB_Y + CONFIG.TUNNEL_HUB_HEIGHT / 2;
    return (
      Math.abs(this.x - cx) < CONFIG.TUNNEL_HUB_WIDTH  / 2 &&
      Math.abs(this.y - cy) < CONFIG.TUNNEL_HUB_HEIGHT / 2
    );
  }
}
