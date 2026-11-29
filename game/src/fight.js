// Ember Fist — the match: two fighters, a round clock, best-of rounds and the rules
// that turn an attack's active frames into damage. Screens: title, intro, fight,
// roundEnd, matchEnd. The simulation is deterministic for a fixed seed: it reads no
// wall clock and no Math.random, only the seeded generator it was built with.
import { ROUNDS_TO_WIN, ROUND_SECONDS } from './config.js';
import { createFighter, fighterBody, updateFighter } from './fighter.js';
import { mulberry32 } from './rng.js';

const IDLE_INPUT = Object.freeze({ move: 0, jump: false, down: false, block: false, punch: false, kick: false });

export class Fight {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.clock = 0;
    this.screen = 'title';
    this.round = 1;
    this.roundTime = ROUND_SECONDS;
    this.banner = '';
    this.bannerSub = '';
    this.bannerT = 0;
    this.matchWinner = null;
    this.fighters = [
      createFighter('CRIMSON', '#e83a3a', '#8f1d1d', '#ffb347', '#f2c79b', 300, 1),
      createFighter('AZURE', '#2f7fe0', '#174a8f', '#7fe0ff', '#e8b98d', 660, -1),
    ];
  }

  /** Put both fighters back at their corners, full health, for a new round. */
  resetRound() {
    const [p1, p2] = this.fighters;
    for (const [f, x, facing] of [[p1, 300, 1], [p2, 660, -1]]) {
      f.x = x;
      f.y = 470;
      f.vx = 0;
      f.vy = 0;
      f.facing = facing;
      f.health = 100;
      f.state = 'idle';
      f.hitstun = 0;
      f.attack = null;
      f.crouching = false;
      f.walkPhase = 0;
    }
    this.roundTime = ROUND_SECONDS;
  }

  /** Start a fresh match from the title screen. */
  pressStart() {
    if (this.screen !== 'title' && this.screen !== 'matchEnd') return;
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.round = 1;
    this.matchWinner = null;
    this.resetRound();
    this.screen = 'intro';
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'FIGHT!';
    this.bannerT = 0;
  }

  /** One fixed step of the match from both players' inputs. */
  step(dt, in1, in2) {
    this.clock += dt;
    if (this.screen === 'intro') {
      this.bannerT += dt;
      if (this.bannerT >= 1.4) this.screen = 'fight';
      return;
    }
    if (this.screen === 'roundEnd') {
      this.bannerT += dt;
      if (this.bannerT >= 2.0) {
        if (this.matchWinner) {
          this.screen = 'matchEnd';
        } else {
          this.round += 1;
          this.resetRound();
          this.screen = 'intro';
          this.banner = `ROUND ${this.round}`;
          this.bannerSub = 'FIGHT!';
          this.bannerT = 0;
        }
      }
      return;
    }
    if (this.screen !== 'fight') return;
    const [p1, p2] = this.fighters;
    for (const [f, foe] of [[p1, p2], [p2, p1]]) {
      if (f.state !== 'ko' && !f.attack && f.hitstun <= 0) f.facing = f.x < foe.x ? 1 : -1;
    }
    updateFighter(p1, in1, dt);
    updateFighter(p2, in2, dt);
    this.separate(p1, p2);
    this.resolveHits(p1, p2);
    this.resolveHits(p2, p1);
    this.roundTime -= dt;
    if (this.roundTime <= 0) {
      this.roundTime = 0;
      const [a, b] = this.fighters;
      if (a.health === b.health) this.finishRound(null, 'DRAW');
      else this.finishRound(a.health > b.health ? a : b, 'TIME UP');
    }
  }

  /** Keep the fighters from walking through each other. */
  separate(a, b) {
    const gap = 52;
    const overlap = gap - Math.abs(a.x - b.x);
    if (overlap <= 0) return;
    const push = overlap / 2;
    if (a.x < b.x) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }
    if (a.x < 56) a.x = 56;
    if (b.x < 56) b.x = 56;
    if (a.x > 904) a.x = 904;
    if (b.x > 904) b.x = 904;
  }

  /** One attacker's active frames against one defender, if they connect. */
  resolveHits(attacker, defender) {
    const atk = attacker.attack;
    if (!atk || atk.hasHit) return;
    const s = atk.spec;
    if (atk.t < s.activeStart || atk.t > s.activeEnd) return;
    if (defender.state === 'ko') return;
    const reach = attacker.x + attacker.facing * s.range;
    const body = fighterBody(defender);
    const crossed = attacker.facing > 0
      ? reach >= body.left && attacker.x <= body.right
      : reach <= body.right && attacker.x >= body.left;
    if (!crossed) return;
    const bandTop = attacker.y - s.bandTop;
    const bandBottom = attacker.y - s.bandBottom;
    if (bandBottom < body.top || bandTop > body.bottom) return;
    atk.hasHit = true;
    const blocking = defender.state === 'block' && defender.facing === -attacker.facing;
    if (blocking) {
      // Chip damage only, and it can never finish a fighter off.
      defender.health = Math.max(1, defender.health - 1);
      defender.vx = attacker.facing * 140;
      return;
    }
    defender.health -= s.damage;
    defender.attack = null;
    defender.vx = attacker.facing * s.knock;
    if (defender.health <= 0) {
      defender.health = 0;
      defender.state = 'ko';
      defender.hitstun = 0;
      this.finishRound(attacker, 'K.O.!');
    } else {
      defender.state = 'hit';
      defender.hitstun = s.hitstun;
    }
  }

  /** Close a round: count the win, set the banner, and note a match winner at two wins. */
  finishRound(winner, banner) {
    if (this.screen !== 'fight') return;
    this.screen = 'roundEnd';
    this.banner = banner;
    this.bannerT = 0;
    if (winner) {
      winner.wins += 1;
      this.bannerSub = `${winner.name} TAKES ROUND ${this.round}`;
      if (winner.wins >= ROUNDS_TO_WIN) this.matchWinner = winner;
    } else {
      this.bannerSub = 'NO ONE TAKES THE ROUND';
    }
  }
}

export { IDLE_INPUT };
