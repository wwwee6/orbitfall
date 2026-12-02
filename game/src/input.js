// Keyboard and mouse state for the game: held keys, the pointer position in
// canvas coordinates, and one-frame "pressed" edges the menus consume.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clicked = false;

    window.addEventListener('keydown', (event) => {
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (event) => this.updateMouse(event));
    canvas.addEventListener('mousedown', (event) => {
      this.updateMouse(event);
      this.mouseDown = true;
      this.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('touchstart', (event) => {
      const touch = event.touches[0];
      if (touch) this.updateMouse(touch);
      this.mouseDown = true;
      this.clicked = true;
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (event) => {
      const touch = event.touches[0];
      if (touch) this.updateMouse(touch);
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.mouseDown = false; });
  }

  updateMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouseX = (event.clientX - rect.left) * scaleX;
    this.mouseY = (event.clientY - rect.top) * scaleY;
  }

  // Call once at the end of every frame: edge triggers last exactly one frame.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
