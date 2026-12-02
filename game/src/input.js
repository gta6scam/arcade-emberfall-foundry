// input.js — EMBERFALL FOUNDRY: keyboard + mouse, one job.
// Tracks held keys and edge-triggered presses, plus the mouse position over the
// canvas in game coordinates (1280×720 logical). The game reads this each frame;
// nothing here knows about game rules.

// Logical playfield size — every module uses these same constants.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = VIEW_W / 2;
    this.mouseY = VIEW_H - 120;
    this.mouseActive = false;
    this.mouseClicked = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.held.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
      this.mouseActive = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
      this.mouseActive = true;
      this.mouseClicked = true;
    });
    // Losing the window must never leave a key stuck down.
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  // True only on the frame the key went down.
  wasPressed(...keys) {
    return keys.some((k) => this.pressed.has(k));
  }

  // True while the key is held.
  isHeld(...keys) {
    return keys.some((k) => this.held.has(k));
  }

  left() {
    return this.isHeld('arrowleft', 'a');
  }

  right() {
    return this.isHeld('arrowright', 'd');
  }

  // Edge-triggered presses are consumed at the end of each frame by the main loop.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}
