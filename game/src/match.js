// The match: two fighters, a 60-second clock, best-of-three rounds and the
// flow between title, fight, round end and match end.
import { Fighter } from './combatant.js';
import { FIGHTER_HALF_W, GROUND_Y, ROUND_SECONDS, VIEW_W, WINS_TO_TAKE_MATCH } from './tune.js';
import { makeRng } from './seed.js';

export class Match {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.phase = 'title';
    this.clock = ROUND_SECONDS;
    this.elapsed = 0;
    this.round = 1;
    this.fighters = [
      new Fighter('CRIMSON', '#e5484d', 300, 1),
      new Fighter('AZURE', '#3f8cff', VIEW_W - 300, -1),
    ];
    this.banner = '';
    this.bannerT = 0;
    this.pauseT = 0;
    this.pendingDraw = false;
    this.pendingOver = false;
    this.frozen = false;
    this.sparks = [];
    this.winner = null;
  }

  resetRound() {
    this.fighters[0].reset(300, 1);
    this.fighters[1].reset(VIEW_W - 300, -1);
    this.clock = ROUND_SECONDS;
    this.phase = 'fight';
    this.banner = `ROUND ${this.round}`;
    this.bannerT = 1.1;
    this.sparks = [];
  }

  pressStart() {
    if (this.phase === 'title') {
      this.round = 1;
      this.fighters[0].wins = 0;
      this.fighters[1].wins = 0;
      this.winner = null;
      this.resetRound();
    } else if (this.phase === 'matchEnd') {
      this.round = 1;
      this.fighters[0].wins = 0;
      this.fighters[1].wins = 0;
      this.winner = null;
      this.resetRound();
    }
  }

  step(dt, in1, in2) {
    if (this.frozen) return;
    if (this.phase === 'roundEnd') {
      this.pauseT -= dt;
      if (this.bannerT > 0) this.bannerT -= dt;
      if (this.pauseT <= 0) {
        if (this.pendingOver) {
          this.phase = 'matchEnd';
          this.banner = `${this.winner.name} WINS THE MATCH`;
          this.bannerT = 0;
        } else {
          if (!this.pendingDraw) this.round += 1;
          this.resetRound();
        }
      }
      return;
    }
    if (this.phase !== 'fight') return;
    this.elapsed += dt;
    this.clock -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    const [a, b] = this.fighters;
    a.update(dt, in1, b, this.sparks, this.rng);
    b.update(dt, in2, a, this.sparks, this.rng);
    this.keepApart();
    this.updateSparks(dt);
    const koA = a.state === 'ko';
    const koB = b.state === 'ko';
    if (koA || koB) {
      this.endRound(koA && koB ? -1 : koA ? 1 : 0);
      return;
    }
    if (this.clock <= 0) {
      this.clock = 0;
      if (a.hp === b.hp) this.endRound(-1);
      else this.endRound(a.hp > b.hp ? 0 : 1);
    }
  }

  // The fighters are solid: push them apart when they overlap on the ground.
  keepApart() {
    const [a, b] = this.fighters;
    if (a.y > GROUND_Y - 60 && b.y > GROUND_Y - 60) {
      const gap = b.x - a.x;
      const minGap = FIGHTER_HALF_W * 2;
      if (Math.abs(gap) < minGap) {
        const push = (minGap - Math.abs(gap)) / 2;
        const dir = gap >= 0 ? 1 : -1;
        a.x -= push * dir;
        b.x += push * dir;
      }
    }
  }

  updateSparks(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 900 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  endRound(winnerIndex) {
    this.phase = 'roundEnd';
    this.pauseT = 1.7;
    if (winnerIndex < 0) {
      this.pendingDraw = true;
      this.pendingOver = false;
      this.banner = 'DRAW — ROUND REPLAYED';
      this.bannerT = 1.6;
      return;
    }
    this.pendingDraw = false;
    const winner = this.fighters[winnerIndex];
    winner.wins += 1;
    this.banner = `${winner.name} TAKES ROUND ${this.round}`;
    this.bannerT = 1.6;
    if (winner.wins >= WINS_TO_TAKE_MATCH) {
      this.pendingOver = true;
      this.winner = winner;
    } else {
      this.pendingOver = false;
    }
  }
}
