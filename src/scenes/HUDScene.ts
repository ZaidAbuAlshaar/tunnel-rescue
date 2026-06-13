import Phaser from 'phaser';
import { CONFIG } from '../config';

const VW = CONFIG.VIEWPORT_WIDTH;
const HALF = VW / 2;

export class HUDScene extends Phaser.Scene {
  private healthBarBg!: Phaser.GameObjects.Rectangle;
  private healthBarFill!: Phaser.GameObjects.Rectangle;
  private roundText!:  Phaser.GameObjects.Text;
  private p1ScoreText!: Phaser.GameObjects.Text;
  private p2ScoreText!: Phaser.GameObjects.Text;
  private bondText!:   Phaser.GameObjects.Text;
  private civText!:    Phaser.GameObjects.Text;
  private divider!:    Phaser.GameObjects.Graphics;

  constructor() { super({ key: 'HUDScene', active: false }); }

  create(): void {
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');

    // Vertical divider between the two camera viewports
    this.divider = this.add.graphics();
    this.divider.lineStyle(2, 0x2c3e50, 0.9);
    this.divider.lineBetween(HALF, 0, HALF, CONFIG.VIEWPORT_HEIGHT);

    // Health bar background (centered, top)
    const BAR_W = 300, BAR_H = 18;
    const barX  = HALF - BAR_W / 2;
    this.healthBarBg   = this.add.rectangle(HALF, 18, BAR_W, BAR_H, 0x333333).setOrigin(0.5, 0);
    this.healthBarFill = this.add.rectangle(barX, 18, BAR_W, BAR_H, 0x27ae60).setOrigin(0, 0);

    this.add.text(HALF, 40, 'الصحة', {
      fontSize: '13px', color: '#95a5a6',
    }).setOrigin(0.5, 0);

    // Round number
    this.roundText = this.add.text(HALF, 56, '', {
      fontSize: '15px', color: '#ecf0f1',
    }).setOrigin(0.5, 0);

    // Bond state (center)
    this.bondText = this.add.text(HALF, 78, '', {
      fontSize: '15px', color: '#f1c40f',
    }).setOrigin(0.5, 0);

    // Civilian progress (center)
    this.civText = this.add.text(HALF, 97, '', {
      fontSize: '13px', color: '#bdc3c7',
    }).setOrigin(0.5, 0);

    // P1 score (top-left)
    this.add.text(16, 8, 'اللاعب الأول', {
      fontSize: '14px', color: '#4fc3f7',
    });
    this.p1ScoreText = this.add.text(16, 26, '0', {
      fontSize: '22px', color: '#4fc3f7', fontStyle: 'bold',
    });

    // P2 score (top-right)
    this.add.text(VW - 16, 8, 'اللاعب الثاني', {
      fontSize: '14px', color: '#f39c12',
    }).setOrigin(1, 0);
    this.p2ScoreText = this.add.text(VW - 16, 26, '0', {
      fontSize: '22px', color: '#f39c12', fontStyle: 'bold',
    }).setOrigin(1, 0);

    // HUDScene camera starts at origin and never scrolls, so all objects
    // are already screen-fixed without needing setScrollFactor(0).
  }

  update(): void {
    const reg = this.registry;
    const health      = (reg.get('health')       ?? CONFIG.HEALTH_MAX) as number;
    const p1Score     = (reg.get('p1Score')      ?? 0)                 as number;
    const p2Score     = (reg.get('p2Score')      ?? 0)                 as number;
    const round       = (reg.get('round')        ?? 1)                 as number;
    const bond        = (reg.get('bond')         ?? 'bonded')          as string;
    const civD        = (reg.get('civDelivered') ?? 0)                 as number;
    const civT        = (reg.get('civTotal')     ?? 0)                 as number;

    // Health bar
    const frac = Phaser.Math.Clamp(health / CONFIG.HEALTH_MAX, 0, 1);
    const BAR_W = 300;
    this.healthBarFill.width = BAR_W * frac;
    const hue = frac > 0.5 ? 0x27ae60 : frac > 0.25 ? 0xf39c12 : 0xe74c3c;
    this.healthBarFill.fillColor = hue;

    this.roundText.setText(`الجولة ${round}`);
    this.p1ScoreText.setText(`${p1Score}`);
    this.p2ScoreText.setText(`${p2Score}`);

    const bondBonded = bond === 'bonded';
    this.bondText.setText(bondBonded ? 'الرابطة سليمة ●' : '● الرابطة مقطوعة');
    this.bondText.setColor(bondBonded ? '#27ae60' : '#e74c3c');

    this.civText.setText(`الناجون: ${civD} / ${civT}`);
  }
}
