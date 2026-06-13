import Phaser from 'phaser';

export class Wall {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly w: number,
    readonly h: number,
  ) {}

  draw(gfx: Phaser.GameObjects.Graphics): void {
    gfx.fillRect(this.x, this.y, this.w, this.h);
    gfx.strokeRect(this.x, this.y, this.w, this.h);
  }

  /**
   * AABB minimum-translation-vector resolution.
   * Returns the delta to ADD to the entity position to push it out of this wall.
   * Returns {dx:0, dy:0} if no overlap.
   */
  resolve(ex: number, ey: number, ew: number, eh: number): { dx: number; dy: number } {
    const eLeft  = ex - ew / 2,  eRight = ex + ew / 2;
    const eTop   = ey - eh / 2,  eBot   = ey + eh / 2;

    const overlapX = Math.min(eRight, this.x + this.w) - Math.max(eLeft, this.x);
    const overlapY = Math.min(eBot,   this.y + this.h) - Math.max(eTop,  this.y);

    if (overlapX <= 0 || overlapY <= 0) return { dx: 0, dy: 0 };

    if (overlapX <= overlapY) {
      const dx = ex < this.x + this.w / 2 ? -overlapX : overlapX;
      return { dx, dy: 0 };
    } else {
      const dy = ey < this.y + this.h / 2 ? -overlapY : overlapY;
      return { dx: 0, dy };
    }
  }
}
