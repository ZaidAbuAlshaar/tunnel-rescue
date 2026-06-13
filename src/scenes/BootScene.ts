import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create(): void {
    // No assets to preload (all visuals are placeholder shapes).
    // In Phase 3 this scene will load the asset manifest before transitioning.
    this.scene.start('StartScene');
  }
}
