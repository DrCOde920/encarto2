import Phaser from 'phaser';
import { InputBuffer, CoyoteTimer } from '../../utils/juice.ts';

export interface InputVector {
  x: number;
  y: number;
  aimAngle: number;
  aimWorldX: number;
  aimWorldY: number;
  isAttacking: boolean;
  isSpecialAttacking: boolean;
  isDashing: boolean;
}

export class InputController {
  private scene: Phaser.Scene;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keyW: Phaser.Input.Keyboard.Key | null = null;
  private keyA: Phaser.Input.Keyboard.Key | null = null;
  private keyS: Phaser.Input.Keyboard.Key | null = null;
  private keyD: Phaser.Input.Keyboard.Key | null = null;
  private keySpace: Phaser.Input.Keyboard.Key | null = null;
  private keyQ: Phaser.Input.Keyboard.Key | null = null;
  private keyE: Phaser.Input.Keyboard.Key | null = null;
  private isMousePointerDown: boolean = false;
  private isRightMouseDown: boolean = false;

  // Virtual mobile touch controls
  private touchMoveX: number = 0;
  private touchMoveY: number = 0;
  private touchAimAngle: number | null = null;
  private usingTouchControls: boolean = false;
  private touchAttacking: boolean = false;
  private touchSpecial: boolean = false;
  private touchDashing: boolean = false;

  // 100-150ms Input Buffering & Coyote Time
  private inputBuffer = new InputBuffer<'attack' | 'special' | 'dash'>(140);
  public coyoteTimer = new CoyoteTimer(120);

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.setupKeys();
  }

  public setTouchMove(x: number, y: number, aimAngle?: number, isActive?: boolean) {
    this.usingTouchControls = true;
    this.touchMoveX = x;
    this.touchMoveY = y;
    if (typeof aimAngle === 'number' && (isActive || this.touchAimAngle === null)) {
      this.touchAimAngle = aimAngle;
    }
  }

  public setTouchAttack(isAttacking: boolean) {
    this.usingTouchControls = true;
    this.touchAttacking = isAttacking;
    if (isAttacking) {
      this.inputBuffer.press('attack');
    }
  }

  public setTouchSpecial(isSpecial: boolean) {
    this.usingTouchControls = true;
    this.touchSpecial = isSpecial;
    if (isSpecial) {
      this.inputBuffer.press('special');
    }
  }

  public triggerTouchDash() {
    this.usingTouchControls = true;
    this.touchDashing = true;
    this.inputBuffer.press('dash');
    setTimeout(() => {
      this.touchDashing = false;
    }, 120);
  }

  public clearAllInputs() {
    this.isMousePointerDown = false;
    this.isRightMouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchAttacking = false;
    this.touchSpecial = false;
    this.touchDashing = false;
    this.inputBuffer.clear();
  }

  private setupKeys() {
    if (!this.scene.input || !this.scene.input.keyboard) return;

    this.cursors = this.scene.input.keyboard.createCursorKeys();
    this.keyW = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keySpace = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyQ = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyE = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    this.keySpace.on('down', () => this.inputBuffer.press('dash'));
    this.keyQ.on('down', () => this.inputBuffer.press('attack'));
    this.keyE.on('down', () => this.inputBuffer.press('special'));

    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Ignore canvas pointer clicks if user is driving via virtual touch overlay
      if (pointer.wasTouch) {
        this.usingTouchControls = true;
        return;
      }
      if (pointer.rightButtonDown()) {
        this.isRightMouseDown = true;
        this.inputBuffer.press('special');
      } else {
        this.isMousePointerDown = true;
        this.inputBuffer.press('attack');
      }
    });

    this.scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.rightButtonDown()) {
        this.isRightMouseDown = false;
      }
      if (!pointer.leftButtonDown()) {
        this.isMousePointerDown = false;
      }
    });
  }

  public getInputVector(
    playerX: number,
    playerY: number,
    nearestTarget?: { x: number; y: number } | null
  ): InputVector {
    let moveX = this.touchMoveX;
    let moveY = this.touchMoveY;

    if (this.keyA?.isDown || this.cursors?.left.isDown) moveX -= 1;
    if (this.keyD?.isDown || this.cursors?.right.isDown) moveX += 1;
    if (this.keyW?.isDown || this.cursors?.up.isDown) moveY -= 1;
    if (this.keyS?.isDown || this.cursors?.down.isDown) moveY += 1;

    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    }

    let aimAngle = 0;
    let aimWorldX = playerX + 100;
    let aimWorldY = playerY;

    if (this.usingTouchControls) {
      // On touch devices: prefer auto-aiming at nearest living target when firing, or joystick heading
      if (nearestTarget && (this.touchAttacking || this.touchSpecial)) {
        aimAngle = Phaser.Math.Angle.Between(playerX, playerY, nearestTarget.x, nearestTarget.y);
      } else if (this.touchAimAngle !== null) {
        aimAngle = this.touchAimAngle;
      } else if (nearestTarget) {
        aimAngle = Phaser.Math.Angle.Between(playerX, playerY, nearestTarget.x, nearestTarget.y);
      }
      aimWorldX = playerX + Math.cos(aimAngle) * 160;
      aimWorldY = playerY + Math.sin(aimAngle) * 160;
    } else {
      const pointer = this.scene.input.activePointer;
      const worldPoint = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
      aimWorldX = worldPoint.x;
      aimWorldY = worldPoint.y;
      aimAngle = Phaser.Math.Angle.Between(playerX, playerY, aimWorldX, aimWorldY);
    }

    const isAttacking =
      this.isMousePointerDown ||
      (this.keyQ?.isDown ?? false) ||
      this.touchAttacking ||
      this.inputBuffer.consume('attack');
    const isSpecialAttacking =
      this.isRightMouseDown ||
      (this.keyE?.isDown ?? false) ||
      this.touchSpecial ||
      this.inputBuffer.consume('special');
    const isDashing =
      (this.keySpace?.isDown ?? false) ||
      this.touchDashing ||
      this.inputBuffer.consume('dash');

    return {
      x: moveX,
      y: moveY,
      aimAngle,
      aimWorldX,
      aimWorldY,
      isAttacking,
      isSpecialAttacking,
      isDashing,
    };
  }
}
