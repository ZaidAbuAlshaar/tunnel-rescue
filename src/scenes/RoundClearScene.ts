import Phaser from 'phaser';
import { gameState } from '../utils/GameState';
import { Civilian } from '../entities/Civilian';

const CX = 640, CY = 360;

export class RoundClearScene extends Phaser.Scene {
  constructor() { super('RoundClearScene'); }

  create(): void {
    this.cameras.main.setBackgroundColor('#0a1a0a');

    this.add.text(CX, CY - 160, 'الجولة اكتملت!', {
      fontSize: '68px', color: '#2ecc71', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(CX, CY - 70, `الجولة ${gameState.roundNumber}`, {
      fontSize: '30px', color: '#95a5a6',
    }).setOrigin(0.5);

    this.add.text(CX - 200, CY + 10, `اللاعب الأول: ${gameState.p1Score} نقطة`, {
      fontSize: '28px', color: '#4fc3f7',
    }).setOrigin(0.5);

    this.add.text(CX + 200, CY + 10, `اللاعب الثاني: ${gameState.p2Score} نقطة`, {
      fontSize: '28px', color: '#f39c12',
    }).setOrigin(0.5);

    const promptText = this.add.text(CX, CY + 120, 'اضغط Enter للجولة التالية', {
      fontSize: '26px', color: '#f1c40f',
    }).setOrigin(0.5);
    this.tweens.add({ targets: promptText, alpha: 0.2, duration: 550, yoyo: true, repeat: -1 });

    const enter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    enter.once('down', this.nextRound, this);

    window.__TEST__ = {
      ready: true, sceneKey: 'RoundClearScene',
      role: null, roomCode: null, partnerJoined: false, partnerLeft: false,
      state: () => ({ scene: 'RoundClearScene' }),
      commands: { createRoom: () => {}, joinRoom: () => {}, startGame: () => this.nextRound() },
    };
  }

  private nextRound(): void {
    Civilian.resetIds();
    gameState.advanceRound();
    this.scene.start('GameScene');
  }
}
