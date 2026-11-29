// Ember Fist — one fighter: its body, its state machine and its attacks. A fighter is a
// plain object; updateFighter advances it one fixed step from a per-step input, and the
// fight module (fight.js) owns hit detection, damage and rounds.
import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, GRAVITY, JUMP_SPEED, WALK_SPEED } from './config.js';

/** Every attack the game knows, keyed by the state it puts the fighter in. */
export const ATTACKS = {
  punch: { damage: 6, range: 84, duration: 0.28, activeStart: 0.07, activeEnd: 0.17, hitstun: 0.3, knock: 300, bandTop: 145, bandBottom: 88 },
  kick: { damage: 10, range: 102, duration: 0.44, activeStart: 0.12, activeEnd: 0.27, hitstun: 0.4, knock: 470, bandTop: 100, bandBottom: 22 },
  lowPunch: { damage: 5, range: 68, duration: 0.26, activeStart: 0.06, activeEnd: 0.15, hitstun: 0.26, knock: 220, bandTop: 78, bandBottom: 18 },
  lowKick: { damage: 8, range: 94, duration: 0.4, activeStart: 0.11, activeEnd: 0.25, hitstun: 0.36, knock: 390, bandTop: 82, bandBottom: 12 },
};

/**
 * A fresh fighter standing at `x` and looking toward `facing` (1 right, -1 left).
 * `state` is one of idle, walk, jump, crouch, block, punch, kick, lowPunch, lowKick, hit, ko.
 */
export function createFighter(name, color, dark, accent, skin, x, facing) {
  return {
    name, color, dark, accent, skin,
    x, y: FLOOR_Y, vx: 0, vy: 0,
    facing, health: 100, wins: 0,
    state: 'idle', hitstun: 0, attack: null, crouching: false, walkPhase: 0,
  };
}

/** The fighter's body box, used for hit tests: 52 wide, shorter while crouching. */
export function fighterBody(f) {
  const height = f.crouching || f.state === 'crouch' ? 100 : 152;
  return { left: f.x - 26, right: f.x + 26, top: f.y - height, bottom: f.y };
}

function clampArena(f) {
  if (f.x < ARENA_LEFT) f.x = ARENA_LEFT;
  if (f.x > ARENA_RIGHT) f.x = ARENA_RIGHT;
}

function applyGravity(f, dt) {
  f.vy += GRAVITY * dt;
  f.y += f.vy * dt;
  if (f.y >= FLOOR_Y) {
    f.y = FLOOR_Y;
    f.vy = 0;
    if (f.state === 'jump') f.state = 'idle';
  }
}

function startAttack(f, kind) {
  f.attack = { kind, spec: ATTACKS[kind], t: 0, hasHit: false };
  f.state = kind;
  f.vx = 0;
}

/**
 * Advance one fighter one fixed step. `input` is { move: -1|0|1, jump, down, block,
 * punch, kick } where jump/punch/kick are edge-triggered (true only on the step the
 * button went down). A fighter in hitstun or mid-attack ignores new input.
 */
export function updateFighter(f, input, dt) {
  if (f.state === 'ko') {
    f.vx = 0;
    return;
  }
  if (f.hitstun > 0) {
    f.hitstun -= dt;
    f.x += f.vx * dt;
    f.vx *= Math.max(0, 1 - 6 * dt);
    if (f.hitstun <= 0) {
      f.state = 'idle';
      f.vx = 0;
    }
    clampArena(f);
    return;
  }
  if (f.attack) {
    f.attack.t += dt;
    if (f.attack.t >= f.attack.spec.duration) {
      f.attack = null;
      f.state = 'idle';
    }
    applyGravity(f, dt);
    clampArena(f);
    return;
  }
  const grounded = f.y >= FLOOR_Y;
  if (grounded) {
    if (input.jump) {
      f.vy = -JUMP_SPEED;
      f.state = 'jump';
    } else if (input.down) {
      f.state = 'crouch';
      f.vx = 0;
    } else if (input.block) {
      f.state = 'block';
      f.vx = 0;
    } else if (input.move !== 0) {
      f.vx = input.move * WALK_SPEED;
      f.x += f.vx * dt;
      f.state = 'walk';
      f.walkPhase += dt * 11;
    } else {
      f.state = 'idle';
      f.vx = 0;
    }
    if (input.punch) startAttack(f, f.state === 'crouch' ? 'lowPunch' : 'punch');
    else if (input.kick) startAttack(f, f.state === 'crouch' ? 'lowKick' : 'kick');
  } else {
    if (input.move !== 0) {
      f.vx = input.move * WALK_SPEED * 0.6;
      f.x += f.vx * dt;
    }
    applyGravity(f, dt);
  }
  f.crouching = f.state === 'crouch';
  clampArena(f);
}
