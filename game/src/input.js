// Ember Fist — the keyboard. Player 1 fights on WASD plus F/G/R; player 2 on the
// arrow keys plus comma, period and slash. snapshot() returns one step's input and
// consumes the edge-triggered presses (jump, punch, kick) so a single keypress never
// fires twice; heldSnapshot() returns the same held keys with no edges, for the
// extra fixed steps a long frame runs.
const KEYS = [
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', block: 'KeyR' },
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', punch: 'Comma', kick: 'Period', block: 'Slash' },
];

export function createKeyboard() {
  const held = new Set();
  const pressed = new Set();
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));

  function read(player, consume) {
    const k = KEYS[player];
    const snap = {
      move: (held.has(k.right) ? 1 : 0) - (held.has(k.left) ? 1 : 0),
      jump: pressed.has(k.up),
      down: held.has(k.down),
      block: held.has(k.block),
      punch: pressed.has(k.punch),
      kick: pressed.has(k.kick),
    };
    if (consume) {
      pressed.delete(k.up);
      pressed.delete(k.punch);
      pressed.delete(k.kick);
    }
    return snap;
  }

  return {
    snapshot(player) {
      return read(player, true);
    },
    heldSnapshot(player) {
      return read(player, false);
    },
  };
}
