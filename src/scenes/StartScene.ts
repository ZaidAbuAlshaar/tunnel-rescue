import Phaser from 'phaser';
import { NetworkManager } from '../network/NetworkManager';

const CX = 640;
const CY = 360;

type LobbyState = 'menu' | 'creating' | 'waiting-p1' | 'joining' | 'waiting-p2';

export class StartScene extends Phaser.Scene {
  private network!: NetworkManager;
  private lobbyState: LobbyState = 'menu';
  private role: 'p1' | 'p2' | null = null;

  // Dynamic UI elements
  private statusText!: Phaser.GameObjects.Text;
  private codeDisplay!: Phaser.GameObjects.Text;  // room code shown to P1
  private codeInput    = '';                       // typed code for P2
  private codeInputTxt!: Phaser.GameObjects.Text;
  private startBtn!:  Phaser.GameObjects.Container;
  private errorText!: Phaser.GameObjects.Text;

  constructor() { super('StartScene'); }

  create(): void {
    this.lobbyState = 'menu';
    this.role       = null;
    this.codeInput  = '';

    this.cameras.main.setBackgroundColor('#0a0a0a');

    // ── Title ──────────────────────────────────────────────────────────────
    this.add.text(CX, CY - 150, 'نجاة', {
      fontSize: '96px', color: '#4fc3f7', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(CX, CY - 55, 'لعبة الإنقاذ التعاونية', {
      fontSize: '30px', color: '#ecf0f1',
    }).setOrigin(0.5);

    // ── Create / Join buttons ───────────────────────────────────────────────
    this.makeButton(CX - 160, CY + 30, 'إنشاء غرفة', 0x1abc9c, () => this.handleCreateRoom());
    this.makeButton(CX + 160, CY + 30, 'انضمام لغرفة', 0x8e44ad, () => this.switchToJoining());

    // ── Dynamic status line ─────────────────────────────────────────────────
    this.statusText = this.add.text(CX, CY + 110, '', {
      fontSize: '22px', color: '#f1c40f', align: 'center',
    }).setOrigin(0.5);

    // ── Room code display (P1 sees this after creating) ────────────────────
    this.codeDisplay = this.add.text(CX, CY + 155, '', {
      fontSize: '54px', color: '#4fc3f7', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5).setVisible(false);

    // ── Code input display (P2 types here) ────────────────────────────────
    this.codeInputTxt = this.add.text(CX, CY + 155, '_ _ _ _', {
      fontSize: '54px', color: '#8e44ad', fontStyle: 'bold', letterSpacing: 12,
    }).setOrigin(0.5).setVisible(false);

    // ── Start button (P1 after partner joins) ──────────────────────────────
    this.startBtn = this.makeButton(CX, CY + 240, 'بدء اللعبة', 0x27ae60, () => this.handleStartGame())
      .setVisible(false);

    // ── Error text ─────────────────────────────────────────────────────────
    this.errorText = this.add.text(CX, CY + 300, '', {
      fontSize: '18px', color: '#e74c3c',
    }).setOrigin(0.5);

    // ── Controls reminder ──────────────────────────────────────────────────
    this.add.text(CX, CY + 360,
      'اللاعب الأول: W A S D    |    اللاعب الثاني: ↑ ↓ ← →', {
        fontSize: '16px', color: '#7f8c8d',
      }).setOrigin(0.5);

    // ── Keyboard listener for code input ───────────────────────────────────
    this.input.keyboard!.on('keydown', this.onKeyDown, this);

    // ── Connect to game server ─────────────────────────────────────────────
    this.network = new NetworkManager();
    const wsHost = window.location.hostname;
    this.network.connect(`ws://${wsHost}:3131`)
      .then(() => this.setupNetworkHandlers())
      .catch(() => this.showError('تعذّر الاتصال بالخادم'));

    // ── Test seam ──────────────────────────────────────────────────────────
    this.exposeTestSeam();
  }

  // ── Network ────────────────────────────────────────────────────────────────

  private setupNetworkHandlers(): void {
    this.network.on('roomCreated', (msg) => {
      this.role       = 'p1';
      this.lobbyState = 'waiting-p1';
      this.statusText.setText('شارك الكود مع اللاعب الثاني — في انتظار الانضمام…');
      this.codeDisplay.setText(msg.code).setVisible(true);
      if (window.__TEST__) window.__TEST__.roomCode = msg.code;
    });

    this.network.on('roomJoined', () => {
      this.role       = 'p2';
      this.lobbyState = 'waiting-p2';
      this.codeInputTxt.setVisible(false);
      this.statusText.setText('انضممت! في انتظار اللاعب الأول لبدء اللعبة…');
    });

    this.network.on('partnerJoined', () => {
      this.statusText.setText('انضم اللاعب الثاني! ابدأ اللعبة.');
      this.startBtn.setVisible(true);
      if (window.__TEST__) window.__TEST__.partnerJoined = true;
    });

    this.network.on('error', (msg) => this.showError(msg.msg));
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  private handleCreateRoom(): void {
    if (this.lobbyState !== 'menu') return;
    this.lobbyState = 'creating';
    this.statusText.setText('جارٍ إنشاء الغرفة…');
    this.network.send({ t: 'createRoom' });
  }

  private switchToJoining(): void {
    if (this.lobbyState !== 'menu') return;
    this.lobbyState = 'joining';
    this.codeInput  = '';
    this.codeInputTxt.setVisible(true);
    this.updateCodeDisplay();
    this.statusText.setText('اكتب كود الغرفة ثم اضغط Enter');
  }

  private handleJoinRoom(code: string): void {
    if (this.lobbyState !== 'joining') return;
    this.network.send({ t: 'joinRoom', code });
    this.statusText.setText('جارٍ الانضمام…');
  }

  private handleStartGame(): void {
    if (this.role !== 'p1') return;
    this.network.send({ t: 'startGame' });
    this.scene.start('GameScene', { network: this.network, role: 'p1' });
    // P2 transition is triggered by first snapshot arrival in GameScene after P2 waits
    // Actually both transition via exposeTestSeam below — handled differently:
    // P1 transitions immediately; P2 transitions when it receives a snapshot.
    // We handle this by passing network to GameScene for BOTH.
    // But StartScene only knows about P1's context. P2 handles it in its own
    // StartScene instance via the partnerJoined + startGame message path.
    //
    // Correction: the server doesn't send a "startGame" message — it starts
    // broadcasting snapshots. P2 detects this in GameScene after StartScene
    // transitions. We let the network handler in P2's StartScene start GameScene
    // when the first snapshot arrives. Register that handler now:
    this.network.on('snapshot', () => {
      // This fires for P1 too, but scene is already transitioning — safe to ignore.
    });
  }

  private showError(msg: string): void {
    this.errorText.setText(msg);
    this.time.delayedCall(3_000, () => this.errorText.setText(''));
  }

  // ── Keyboard ───────────────────────────────────────────────────────────────

  private onKeyDown(event: KeyboardEvent): void {
    if (this.lobbyState !== 'joining') return;
    if (event.key === 'Backspace') {
      this.codeInput = this.codeInput.slice(0, -1);
    } else if (/^[A-Za-z0-9]$/.test(event.key) && this.codeInput.length < 4) {
      this.codeInput += event.key.toUpperCase();
    } else if (event.key === 'Enter' && this.codeInput.length === 4) {
      this.handleJoinRoom(this.codeInput);
    }
    this.updateCodeDisplay();
  }

  private updateCodeDisplay(): void {
    const slots = this.codeInput.padEnd(4, '_');
    this.codeInputTxt.setText(slots.split('').join(' '));
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private makeButton(
    x: number, y: number, label: string, color: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const bg   = this.add.rectangle(0, 0, 200, 52, color, 0.9).setInteractive({ useHandCursor: true });
    const text = this.add.text(0, 0, label, { fontSize: '18px', color: '#fff' }).setOrigin(0.5);
    const container = this.add.container(x, y, [bg, text]);

    bg.on('pointerover',  () => bg.setFillStyle(color, 1));
    bg.on('pointerout',   () => bg.setFillStyle(color, 0.9));
    bg.on('pointerdown',  onClick);
    return container;
  }

  // ── Test seam ──────────────────────────────────────────────────────────────

  private exposeTestSeam(): void {
    const self = this;
    window.__TEST__ = {
      ready:         true,
      sceneKey:      'StartScene',
      role:          null,
      roomCode:      null,
      partnerJoined: false,
      partnerLeft:   false,
      state: () => ({ scene: 'StartScene' }),
      commands: {
        createRoom: () => {
          // Wait for network ready, then create
          const tryCreate = () => {
            if (self.network.readyState === WebSocket.OPEN) {
              self.handleCreateRoom();
            } else {
              setTimeout(tryCreate, 50);
            }
          };
          tryCreate();
        },
        joinRoom: (code: string) => {
          const tryJoin = () => {
            if (self.network.readyState === WebSocket.OPEN) {
              // Switch to joining state first, then submit code
              if (self.lobbyState === 'menu') self.switchToJoining();
              self.codeInput = code.toUpperCase().slice(0, 4);
              self.handleJoinRoom(self.codeInput);
            } else {
              setTimeout(tryJoin, 50);
            }
          };
          tryJoin();
        },
        startGame: () => self.handleStartGame(),
      },
    };

    // When P2 receives the first snapshot (after P1 hits startGame),
    // transition to GameScene.
    // We register this handler after network is ready:
    const attachSnapshotStart = () => {
      self.network.on('snapshot', () => {
        if (self.role === 'p2' && self.scene.isActive('StartScene')) {
          self.scene.start('GameScene', { network: self.network, role: 'p2' });
        }
      });
    };
    const waitForWs = () => {
      if (self.network.readyState === WebSocket.OPEN) {
        attachSnapshotStart();
      } else {
        setTimeout(waitForWs, 50);
      }
    };
    waitForWs();
  }
}
