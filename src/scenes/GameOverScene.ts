import Phaser from 'phaser';
import { gameState } from '../utils/GameState';

const CX = 640, CY = 360;

export class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOverScene'); }

  create(): void {
    this.cameras.main.setBackgroundColor('#1a0a0a');

    this.add.text(CX, CY - 160, 'انتهت اللعبة', {
      fontSize: '72px', color: '#e74c3c', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(CX, CY - 70, `وصلتم إلى الجولة ${gameState.roundNumber}`, {
      fontSize: '28px', color: '#95a5a6',
    }).setOrigin(0.5);

    this.add.text(CX - 200, CY + 10, `اللاعب الأول: ${gameState.p1Score} نقطة`, {
      fontSize: '26px', color: '#4fc3f7',
    }).setOrigin(0.5);

    this.add.text(CX + 200, CY + 10, `اللاعب الثاني: ${gameState.p2Score} نقطة`, {
      fontSize: '26px', color: '#f39c12',
    }).setOrigin(0.5);

    const promptText = this.add.text(CX, CY + 110, 'اضغط Enter للعودة', {
      fontSize: '26px', color: '#f1c40f',
    }).setOrigin(0.5);
    this.tweens.add({ targets: promptText, alpha: 0.2, duration: 550, yoyo: true, repeat: -1 });

    const enter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    enter.once('down', () => this.scene.start('StartScene'), this);

    window.__TEST__ = {
      ready: true, sceneKey: 'GameOverScene',
      role: null, roomCode: null, partnerJoined: false, partnerLeft: false,
      state: () => ({ scene: 'GameOverScene' }),
      commands: { createRoom: () => {}, joinRoom: () => {}, startGame: () => {} },
    };
  }
}
