// One fighter: position, health, and a small state machine for walking,
// jumping, crouching, blocking, attacking, reeling from hits and lying knocked out.
import {
  ARENA_LEFT, ARENA_RIGHT, BLOCK_CHIP, BLOCK_STUN, CROUCH_H, CROUCH_KICK,
  CROUCH_PUNCH, FIGHTER_HALF_W, GRAVITY, GROUND_Y, JUMP_SPEED, KICK, PUNCH,
  STAND_H, WALK_SPEED,
} from './tune.js';

export class Fighter {
  constructor(name, color, x, facing) {
    this.name = name;
    this.color = color;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.shownHp = 100;
    this.wins = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.crouching = false;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0;
    this.walkCycle = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.shownHp = 100;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.crouching = false;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0;
    this.walkCycle = 0;
  }

  height() {
    return this.crouching ? CROUCH_H : STAND_H;
  }

  beginAttack(spec, kind) {
    this.state = 'attack';
    this.stateT = 0;
    this.attack = { spec, kind, t: 0, hitDone: false };
    this.vx = 0;
  }

  // Take a hit: a clean hit stuns and shoves; a blocked hit only chips (and
  // chip damage can never finish a fighter off).
  absorb(damage, push, stun, blocked, dir) {
    if (blocked) {
      this.hp = Math.max(1, this.hp - BLOCK_CHIP);
      this.state = 'block';
      this.stateT = BLOCK_STUN;
      this.vx = push * 0.35 * dir;
    } else {
      this.hp -= damage;
      this.flash = 0.14;
      if (this.hp <= 0) {
        this.hp = 0;
        this.state = 'ko';
        this.stateT = 0;
        this.vx = push * 0.6 * dir;
        this.vy = -260;
        this.onGround = false;
      } else {
        this.state = 'hurt';
        this.stateT = stun;
        this.vx = push * dir;
      }
    }
    this.attack = null;
  }

  update(dt, input, foe, sparks, rng) {
    if (this.flash > 0) this.flash -= dt;
    if (this.shownHp > this.hp) this.shownHp = Math.max(this.hp, this.shownHp - dt * 45);
    else if (this.shownHp < this.hp) this.shownHp = this.hp;

    if (this.state === 'ko') {
      this.vy += GRAVITY * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx -= this.vx * 6 * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.vx = 0;
      }
      this.x = Math.max(ARENA_LEFT + FIGHTER_HALF_W, Math.min(ARENA_RIGHT - FIGHTER_HALF_W, this.x));
      return;
    }

    if (this.state === 'hurt' || this.state === 'block') {
      this.stateT -= dt;
      this.vx -= this.vx * 8 * dt;
      if (this.stateT <= 0) {
        this.state = 'idle';
        this.vx = 0;
      }
    } else if (this.state === 'attack' && this.attack) {
      const atk = this.attack;
      atk.t += dt;
      this.stateT += dt;
      const { spec } = atk;
      if (!atk.hitDone && atk.t >= spec.startup && atk.t <= spec.startup + spec.active) {
        this.tryHit(foe, spec, sparks, rng);
      }
      if (atk.t >= spec.startup + spec.active + spec.recover) {
        this.attack = null;
        this.state = 'idle';
      }
    } else {
      // Free to act: face the foe, walk, jump, crouch, block or start a blow.
      this.facing = foe.x >= this.x ? 1 : -1;
      this.crouching = Boolean(input.down) && this.onGround;
      this.blocking = Boolean(input.block) && this.onGround && !this.crouching;
      if (input.jump && this.onGround) {
        this.vy = -JUMP_SPEED;
        this.onGround = false;
        this.state = 'jump';
      } else if (this.onGround && input.punch) {
        this.beginAttack(this.crouching ? CROUCH_PUNCH : PUNCH, 'punch');
      } else if (this.onGround && input.kick) {
        this.beginAttack(this.crouching ? CROUCH_KICK : KICK, 'kick');
      } else if (!this.onGround) {
        this.state = 'jump';
      } else if (this.blocking) {
        this.state = 'block';
      } else if (this.crouching) {
        this.state = 'crouch';
      } else if (input.move !== 0) {
        this.state = 'walk';
        this.vx = input.move * WALK_SPEED;
        this.walkCycle += dt * 11;
      } else {
        this.state = 'idle';
        this.vx = 0;
      }
    }

    if (this.state !== 'walk') this.vx = this.state === 'hurt' || this.state === 'block' ? this.vx : 0;
    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') this.state = 'idle';
    } else {
      this.onGround = false;
    }
    this.x = Math.max(ARENA_LEFT + FIGHTER_HALF_W, Math.min(ARENA_RIGHT - FIGHTER_HALF_W, this.x));
  }

  // One attempt to land the active attack on the foe: it must be in front,
  // in reach, and near the ground (a jump dodges a grounded blow).
  tryHit(foe, spec, sparks, rng) {
    const dx = foe.x - this.x;
    const inFront = dx * this.facing > 0;
    const inReach = Math.abs(dx) < spec.reach + FIGHTER_HALF_W;
    const lowEnough = foe.y > GROUND_Y - 60;
    if (!inFront || !inReach || !lowEnough || foe.state === 'ko') return;
    this.attack.hitDone = true;
    const blocked = foe.blocking && foe.facing === -this.facing && foe.onGround;
    foe.absorb(spec.damage, spec.push, spec.stun, blocked, this.facing);
    const hx = this.x + this.facing * (spec.reach * 0.7);
    const hy = this.y - foe.height() * 0.62;
    for (let i = 0; i < 6; i++) {
      sparks.push({
        x: hx, y: hy,
        vx: (rng() - 0.5) * 420, vy: -rng() * 260 - 40,
        life: 0.28 + rng() * 0.14, max: 0.42,
      });
    }
  }
}
