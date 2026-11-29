// Ember Fist — the deterministic screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh match for a fixed amount of
// fight time, steered by a small autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { IDLE_INPUT } from './fight.js';

const EMPTY = () => ({ move: 0, jump: false, down: false, block: false, punch: false, kick: false });

/**
 * One step of steering for `side` (0 or 1). `mode` is balanced (a real fight),
 * aggressive (presses the attack) or passive (drifts away, rarely blocks, never
 * attacks — the loser of the end scene). All choices come from the fight's seeded
 * generator, so the scene is identical for a given seed.
 */
function autopilot(fight, side, mode) {
  const me = fight.fighters[side];
  const foe = fight.fighters[1 - side];
  const input = EMPTY();
  if (fight.screen !== 'fight') return input;
  if (me.state === 'ko' || me.hitstun > 0 || me.attack) return input;
  const d = foe.x - me.x;
  const dist = Math.abs(d);
  const dir = d > 0 ? 1 : -1;
  const rng = fight.rng;
  if (mode === 'passive') {
    input.move = -dir;
    if (dist < 110 && rng() < 0.12) input.block = true;
    return input;
  }
  if (foe.attack && dist < 130 && rng() < 0.45) {
    input.block = true;
    return input;
  }
  if (dist > 100) {
    input.move = dir;
    if (rng() < 0.015) input.jump = true;
    return input;
  }
  const r = rng();
  if (r < 0.42) input.punch = true;
  else if (r < 0.68) input.kick = true;
  else if (r < 0.78) {
    input.down = true;
    if (rng() < 0.5) input.punch = true;
    else input.kick = true;
  } else if (r < 0.86) input.block = true;
  else input.move = -dir;
  return input;
}

/**
 * Set `fight` to the named scene (start, play or end; any other name is start).
 * start shows the title screen; play shows a mid-fight moment after nine seconds of
 * sparring; end plays a full match out until one fighter takes it.
 */
export function stageShot(name, fight) {
  if (name !== 'play' && name !== 'end') {
    fight.clock = 0.3;
    return;
  }
  fight.pressStart();
  const cap = name === 'end' ? 60 * 200 : 60 * 9;
  for (let i = 0; i < cap; i++) {
    const in1 = autopilot(fight, 0, name === 'end' ? 'aggressive' : 'balanced');
    const in2 = autopilot(fight, 1, name === 'end' ? 'passive' : 'balanced');
    fight.step(STEP, in1, in2);
    if (name === 'play' && fight.screen === 'fight') {
      // Nine seconds of fight time have passed once the intro is done and the
      // clock has run down nine seconds; the loop count covers it.
    }
    if (name === 'end' && fight.screen === 'matchEnd') break;
  }
  if (name === 'end' && fight.screen !== 'matchEnd') {
    // Safety net: keep pressing with the loser idle until the match closes.
    for (let i = 0; i < 60 * 130 && fight.screen !== 'matchEnd'; i++) {
      fight.step(STEP, autopilot(fight, 0, 'aggressive'), IDLE_INPUT);
    }
  }
  if (name === 'play') {
    // Freeze the frame mid-fight: the loop above ran nine seconds of sparring.
  }
}
