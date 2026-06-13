import Phaser from 'phaser';
import { CONFIG } from '../config';
import { createHazardPlaceholder } from '../assets';

export class Hazard {
  readonly rect: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.rect = createHazardPlaceholder(scene, x, y);
  }

  get x() { return this.rect.x; }
  get y() { return this.rect.y; }

  overlapsPoint(px: number, py: number, pw: number, ph: number): boolean {
    return (
      Math.abs(px - this.x) < (CONFIG.HAZARD_WIDTH  + pw) / 2 &&
      Math.abs(py - this.y) < (CONFIG.HAZARD_HEIGHT + ph) / 2
    );
  }
}
