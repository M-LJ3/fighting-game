// Boot: wire the canvas, read the staged scene (if any) from the URL, and run
// the fixed-step loop for live play. A ?shot=start|play|end&seed=1 URL (or the
// same in #shot=) stages one deterministic frame and freezes it there.
import { Match } from './match.js';
import { drawScene } from './draw.js';
import { Keyboard } from './keys.js';
import { stageScene } from './scenes.js';
import { STEP } from './tune.js';

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');

function readScene() {
  const params = new URLSearchParams(window.location.search);
  let shot = params.get('shot');
  let seed = Number.parseInt(params.get('seed') ?? '1', 10);
  if (!shot && window.location.hash.startsWith('#shot=')) {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    shot = hash.get('shot');
    const hashSeed = Number.parseInt(hash.get('seed') ?? '1', 10);
    if (Number.isFinite(hashSeed)) seed = hashSeed;
  }
  if (!Number.isFinite(seed)) seed = 1;
  return { shot, seed };
}

const { shot, seed } = readScene();
const match = new Match(seed);
const keyboard = new Keyboard();

if (shot) {
  stageScene(shot, match);
  drawScene(ctx, match);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const in1 = keyboard.inputFor(0);
    const in2 = keyboard.inputFor(1);
    if (keyboard.consumeConfirm()) match.pressStart();
    acc += dt;
    while (acc >= STEP) {
      match.step(STEP, in1, in2);
      acc -= STEP;
    }
    keyboard.endFrame();
    drawScene(ctx, match);
  }
  drawScene(ctx, match);
  requestAnimationFrame(frame);
}
