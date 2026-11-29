// Deterministic scenes for the screenshots: an autopilot steers both fighters
// from the match's seeded generator, so the same seed always stages the same
// frame. 'start' is the title screen; 'play' is nine seconds of even sparring;
// 'end' plays a full match out until one fighter takes it.
import { STEP } from './tune.js';

function blankInput() {
  return { move: 0, jump: false, down: false, block: false, punch: false, kick: false };
}

function autopilot(match, side, mode) {
  const me = match.fighters[side];
  const foe = match.fighters[1 - side];
  const input = blankInput();
  if (match.phase !== 'fight' || me.state === 'ko') return input;
  const rng = match.rng;
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const toward = gap > 0 ? 1 : -1;
  if (me.state === 'hurt' || me.attack) return input;
  if (mode === 'yield') {
    input.move = -toward;
    if (dist < 120 && rng() < 0.1) input.block = true;
    return input;
  }
  if (dist > 100) {
    input.move = toward;
    if (rng() < 0.015) input.jump = true;
    return input;
  }
  const r = rng();
  if (mode === 'press') {
    if (r < 0.5) input.punch = true;
    else if (r < 0.8) input.kick = true;
    else if (r < 0.9) input.block = true;
    else input.move = -toward;
    return input;
  }
  if (r < 0.36) input.punch = true;
  else if (r < 0.58) input.kick = true;
  else if (r < 0.72) input.block = true;
  else if (r < 0.8) {
    input.down = true;
    if (rng() < 0.5) input.punch = true;
    else input.kick = true;
  } else input.move = -toward;
  return input;
}

export function stageScene(name, match) {
  if (name === 'play') {
    match.pressStart();
    for (let i = 0; i < 540; i++) {
      match.step(STEP, autopilot(match, 0, 'even'), autopilot(match, 1, 'even'));
    }
  } else if (name === 'end') {
    match.pressStart();
    let i = 0;
    while (match.phase !== 'matchEnd' && i < 60 * 200) {
      match.step(STEP, autopilot(match, 0, 'press'), autopilot(match, 1, 'yield'));
      i++;
    }
    while (match.phase !== 'matchEnd' && i < 60 * 330) {
      match.step(STEP, autopilot(match, 0, 'press'), blankInput());
      i++;
    }
  }
  // 'start' (or anything else) leaves the title screen up. Either way the
  // staged frame is frozen: the live loop never advances it again.
  match.frozen = true;
}
