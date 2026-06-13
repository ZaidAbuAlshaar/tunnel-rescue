import Phaser from 'phaser';
import { CONFIG } from './config';

// Asset-slot abstraction.
// Each function returns a placeholder shape now. In Phase 3, replace the body
// of each function with a sprite/image load — the rest of the codebase is unchanged.

export function createP1Placeholder(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.rectangle(x, y, CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT, CONFIG.P1_COLOR);
}

export function createP2Placeholder(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.rectangle(x, y, CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT, CONFIG.P2_COLOR);
}

export function createCivilianPlaceholder(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.rectangle(x, y, CONFIG.CIVILIAN_WIDTH, CONFIG.CIVILIAN_HEIGHT, CONFIG.CIVILIAN_COLOR);
}

export function createHazardPlaceholder(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.rectangle(x, y, CONFIG.HAZARD_WIDTH, CONFIG.HAZARD_HEIGHT, CONFIG.HAZARD_COLOR, 0.85);
}
