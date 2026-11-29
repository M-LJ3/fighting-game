// Keyboard: tracks held keys and edge-triggered presses, and turns them into
// one input object per player each frame. Punches, kicks and jumps fire on the
// press edge; moving, crouching and blocking read the held state.
const GAME_KEYS = [
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyR',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash', 'Enter',
];

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (GAME_KEYS.includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this.onKeyUp = (e) => {
      this.held.delete(e.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  inputFor(player) {
    const h = this.held;
    const p = this.pressed;
    if (player === 0) {
      return {
        move: (h.has('KeyD') ? 1 : 0) - (h.has('KeyA') ? 1 : 0),
        jump: p.has('KeyW'),
        down: h.has('KeyS'),
        block: h.has('KeyR'),
        punch: p.has('KeyF'),
        kick: p.has('KeyG'),
      };
    }
    return {
      move: (h.has('ArrowRight') ? 1 : 0) - (h.has('ArrowLeft') ? 1 : 0),
      jump: p.has('ArrowUp'),
      down: h.has('ArrowDown'),
      block: h.has('Slash'),
      punch: p.has('Comma'),
      kick: p.has('Period'),
    };
  }

  consumeConfirm() {
    const hit = this.pressed.has('Enter');
    if (hit) this.pressed.delete('Enter');
    return hit;
  }

  endFrame() {
    this.pressed.clear();
  }
}
