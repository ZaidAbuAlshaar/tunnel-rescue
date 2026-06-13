import Phaser from 'phaser';
import { CONFIG } from '../config';
import { InputManager } from '../input/InputManager';
import { createP1Placeholder, createP2Placeholder } from '../assets';

export type PlayerId = 'p1' | 'p2';

export class Player {
  readonly id: PlayerId;
  readonly rect: Phaser.GameObjects.Rectangle;
  readonly input: InputManager;
  inTunnel = false;

  constructor(scene: Phaser.Scene, id: PlayerId, x: number, y: number) {
    this.id   = id;
    this.rect = id === 'p1'
      ? createP1Placeholder(scene, x, y)
      : createP2Placeholder(scene, x, y);
    this.input = new InputManager(scene, id === 'p1' ? 'wasd' : 'arrows');
  }

  get x() { return this.rect.x; }
  get y() { return this.rect.y; }

  update(delta: number): void {
    const dt    = delta / 1000;
    const speed = CONFIG.PLAYER_SPEED;
    let dx = 0, dy = 0;

    if (this.input.left)  dx -= speed;
    if (this.input.right) dx += speed;
    if (this.input.up)    dy -= speed;
    if (this.input.down)  dy += speed;

    if (dx !== 0 && dy !== 0) { const f = 1 / Math.SQRT2; dx *= f; dy *= f; }

    const hw = CONFIG.PLAYER_WIDTH  / 2;
    const hh = CONFIG.PLAYER_HEIGHT / 2;
    this.rect.x = Phaser.Math.Clamp(this.rect.x + dx * dt, hw, CONFIG.WORLD_WIDTH  - hw);
    this.rect.y = Phaser.Math.Clamp(this.rect.y + dy * dt, hh, CONFIG.WORLD_HEIGHT - hh);
    this.inTunnel = this.rect.y > CONFIG.SURFACE_HEIGHT;
  }

  syncTunnel(): void {
    this.inTunnel = this.rect.y > CONFIG.SURFACE_HEIGHT;
  }

  distanceTo(other: Player): number {
    return Phaser.Math.Distance.Between(this.x, this.y, other.x, other.y);
  }

  setPosition(x: number, y: number): void {
    const hw = CONFIG.PLAYER_WIDTH  / 2;
    const hh = CONFIG.PLAYER_HEIGHT / 2;
    this.rect.x = Phaser.Math.Clamp(x, hw, CONFIG.WORLD_WIDTH  - hw);
    this.rect.y = Phaser.Math.Clamp(y, hh, CONFIG.WORLD_HEIGHT - hh);
    this.inTunnel = this.rect.y > CONFIG.SURFACE_HEIGHT;
  }
}
