// Keyboard + mouse input for Emberfall Foundry.
// Tracks held keys, edge-triggered presses, and the mouse position
// over the canvas. The game polls this once per frame, so controls
// answer in the same frame the key goes down.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = canvas.width / 2;
    this.mouseY = canvas.height / 2;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.usingMouse = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.held.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.usingMouse = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      this.mouseClicked = true;
      this.usingMouse = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  isHeld(key) {
    return this.held.has(key.toLowerCase());
  }

  // True only on the frame the key went down.
  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  get left() {
    return this.isHeld('arrowleft') || this.isHeld('a');
  }

  get right() {
    return this.isHeld('arrowright') || this.isHeld('d');
  }

  get vent() {
    return this.wasPressed(' ') || this.wasPressed('v');
  }

  get confirm() {
    return this.wasPressed('enter') || this.wasPressed(' ');
  }

  // Consume the edge-triggered presses at the end of the frame.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}
