import Phaser from 'phaser';
import { BootScene }       from './scenes/BootScene';
import { StartScene }      from './scenes/StartScene';
import { GameScene }       from './scenes/GameScene';
import { HUDScene }        from './scenes/HUDScene';
import { CONFIG }          from './config';

// Always Phaser.AUTO — WebGL with Canvas fallback.
// Tests use real SwiftShader WebGL via playwright.config.ts launch args.
const config: Phaser.Types.Core.GameConfig = {
  type:   Phaser.AUTO,
  width:  CONFIG.VIEWPORT_WIDTH,
  height: CONFIG.VIEWPORT_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#0a0a0a',
  scale: {
    mode:       Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade:  { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [BootScene, StartScene, GameScene, HUDScene],
};

new Phaser.Game(config);
