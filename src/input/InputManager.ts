import Phaser from 'phaser';

// Wraps keyboard bindings so scenes never reference raw key codes.
// In Phase 2, replace with network-driven input for the remote player.
export class InputManager {
  private keys: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };

  constructor(scene: Phaser.Scene, layout: 'wasd' | 'arrows' = 'wasd') {
    const kb = scene.input.keyboard!;
    if (layout === 'wasd') {
      this.keys = kb.addKeys({
        up:    Phaser.Input.Keyboard.KeyCodes.W,
        down:  Phaser.Input.Keyboard.KeyCodes.S,
        left:  Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D,
      }) as typeof this.keys;
    } else {
      this.keys = kb.addKeys({
        up:    Phaser.Input.Keyboard.KeyCodes.UP,
        down:  Phaser.Input.Keyboard.KeyCodes.DOWN,
        left:  Phaser.Input.Keyboard.KeyCodes.LEFT,
        right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      }) as typeof this.keys;
    }
  }

  get up()    { return this.keys.up.isDown; }
  get down()  { return this.keys.down.isDown; }
  get left()  { return this.keys.left.isDown; }
  get right() { return this.keys.right.isDown; }
}
