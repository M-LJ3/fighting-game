// Ember Fist — bootstrap. With ?shot=start|play|end&seed=N the page stages that
// deterministic scene, draws one frame and raises window.__shotReady for the
// screenshot tool; without a shot it runs the live two-player game: Enter starts a
// match, the keyboard drives both fighters, and the loop advances in fixed steps.
import { STEP } from './config.js';
import { Fight } from './fight.js';
import { createKeyboard } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
const shot = params.get('shot') ?? hash.get('shot');
const seedText = params.get('seed') ?? hash.get('seed') ?? '1';
const seed = Number.parseInt(seedText, 10) || 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const fight = new Fight(seed);

if (shot) {
  stageShot(shot, fight);
  render(ctx, fight);
  window.__shotReady = true;
} else {
  const keyboard = createKeyboard();
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' && !e.repeat) fight.pressStart();
  });
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let first = true;
    while (acc >= STEP) {
      const in1 = first ? keyboard.snapshot(0) : keyboard.heldSnapshot(0);
      const in2 = first ? keyboard.snapshot(1) : keyboard.heldSnapshot(1);
      fight.step(STEP, in1, in2);
      first = false;
      acc -= STEP;
    }
    render(ctx, fight);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
