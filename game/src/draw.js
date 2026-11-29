// The renderer: a night rooftop over a city skyline, two stick fighters posed
// by their state, health bars, the round timer and the title and win screens.
import { GROUND_Y, ROUND_SECONDS, VIEW_H, VIEW_W } from './tune.js';

const STARS = [
  [70, 60], [150, 34], [230, 78], [310, 44], [390, 66], [470, 30], [560, 58],
  [640, 36], [720, 70], [800, 42], [880, 62], [920, 30], [110, 110], [430, 96],
  [680, 104], [840, 118], [260, 120], [40, 150], [920, 150],
];
const TOWERS = [
  [0, 300, 90, 170], [80, 260, 70, 210], [150, 320, 110, 150], [260, 240, 80, 230],
  [340, 300, 100, 170], [440, 270, 70, 200], [510, 320, 110, 150], [620, 250, 80, 220],
  [700, 310, 90, 160], [790, 270, 70, 200], [860, 300, 100, 170],
];

function limb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawBackdrop(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(0.55, '#2c1b4d');
  sky.addColorStop(0.78, '#6e2f52');
  sky.addColorStop(1, '#1a1024');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f5e9c8';
  for (const [x, y] of STARS) {
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.beginPath();
  ctx.arc(830, 92, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ead0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(818, 84, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#171233';
  ctx.fill();
  ctx.fillStyle = '#120d24';
  for (const [x, y, w, h] of TOWERS) {
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffd76a';
    for (let wy = y + 14; wy < y + h - 12; wy += 26) {
      for (let wx = x + 10; wx < x + w - 10; wx += 22) {
        if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 5, 7);
      }
    }
    ctx.fillStyle = '#120d24';
  }
  ctx.fillStyle = '#241a3a';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#e5484d';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(229, 72, 77, 0.14)';
  ctx.fillRect(0, GROUND_Y + 3, VIEW_W, 26);
}

function drawFighter(ctx, f, time) {
  const h = f.height();
  const x = f.x;
  const y = f.y;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 10, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') {
    // Lying flat on the roof, head on the side the foe came from.
    const dir = f.facing;
    limb(ctx, x - 34 * dir, y - 8, x + 34 * dir, y - 8, f.color, 7);
    ctx.beginPath();
    ctx.arc(x + 40 * dir, y - 10, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c79b';
    ctx.fill();
    limb(ctx, x - 10 * dir, y - 8, x - 30 * dir, y - 22, f.color, 5);
    limb(ctx, x - 10 * dir, y - 8, x - 28 * dir, y + 2, f.color, 5);
    limb(ctx, x + 12 * dir, y - 8, x + 30 * dir, y - 20, f.color, 5);
    limb(ctx, x + 12 * dir, y - 8, x + 28 * dir, y + 2, f.color, 5);
    return;
  }
  const lean = f.state === 'hurt' ? -0.34 * f.facing : f.state === 'attack' && f.attack ? 0.1 * f.facing : 0;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + f.x) * 2 : 0;
  const hipY = y - 46 + (f.crouching ? 16 : 0);
  const shoulderY = y - h + 24 + bob;
  const shoulderX = x + lean * 22;
  const hipX = x + lean * 8;
  const headX = shoulderX + lean * 14;
  const headY = shoulderY - 14;
  // Legs.
  const swing = f.state === 'walk' ? Math.sin(f.walkCycle) * 16 : 0;
  const airTuck = f.state === 'jump' ? 16 : 0;
  if (f.state === 'attack' && f.attack && f.attack.kind === 'kick') {
    // A kick drives the front leg out toward the foe.
    const reach = 46;
    limb(ctx, hipX, hipY, shoulderX + f.facing * reach, y - 34, f.color, 6);
    limb(ctx, hipX, hipY, x - f.facing * 14, y, f.color, 6);
  } else {
    limb(ctx, hipX, hipY, x - 12 + swing, y, f.color, 6);
    limb(ctx, hipX, hipY, x + 12 - swing, y - airTuck, f.color, 6);
  }
  // Torso.
  limb(ctx, hipX, hipY, shoulderX, shoulderY, f.color, 8);
  // Arms.
  if (f.state === 'attack' && f.attack) {
    const isKick = f.attack.kind === 'kick';
    if (!isKick) {
      // A punch snaps the front arm straight at the foe.
      limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 46, shoulderY - 2, f.color, 6);
      limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 12, shoulderY + 12, f.color, 5);
    } else {
      limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 16, shoulderY + 14, f.color, 5);
      limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 12, shoulderY + 4, f.color, 5);
    }
  } else if (f.blocking || f.state === 'block') {
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 20, shoulderY - 14, f.color, 6);
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 18, shoulderY + 6, f.color, 5);
  } else if (f.state === 'hurt') {
    limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 16, shoulderY - 18, f.color, 5);
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 10, shoulderY - 20, f.color, 5);
  } else if (f.state === 'jump') {
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 14, shoulderY - 16, f.color, 5);
    limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 14, shoulderY - 12, f.color, 5);
  } else {
    const armSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : Math.sin(time * 2 + f.x) * 3;
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 12 + armSwing, shoulderY + 18, f.color, 5);
    limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 12 - armSwing, shoulderY + 18, f.color, 5);
  }
  // Head with a headband in the fighter's colour.
  ctx.beginPath();
  ctx.arc(headX, headY, 11, 0, Math.PI * 2);
  ctx.fillStyle = f.flash > 0 ? '#ffffff' : '#f2c79b';
  ctx.fill();
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(headX, headY, 11, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  limb(ctx, headX - 10, headY - 4, headX - 10 - f.facing * 14, headY - 2 + Math.sin(time * 5) * 2, f.color, 3);
}

function healthBar(ctx, x, w, frac, ghostFrac, alignRight, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, 24, w + 4, 22);
  ctx.fillStyle = '#3a2f5e';
  ctx.fillRect(x, 26, w, 18);
  const ghostW = Math.max(0, w * ghostFrac);
  const hpW = Math.max(0, w * frac);
  ctx.fillStyle = '#f5e9c8';
  if (alignRight) ctx.fillRect(x + w - ghostW, 26, ghostW, 18);
  else ctx.fillRect(x, 26, ghostW, 18);
  ctx.fillStyle = color;
  if (alignRight) ctx.fillRect(x + w - hpW, 26, hpW, 18);
  else ctx.fillRect(x, 26, hpW, 18);
}

function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  healthBar(ctx, 40, 390, a.hp / 100, a.shownHp / 100, false, a.color);
  healthBar(ctx, 530, 390, b.hp / 100, b.shownHp / 100, true, b.color);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`P1 · ${a.name}`, 40, 18);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.name} · P2`, 920, 18);
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(52 + i * 22, 56, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < a.wins ? a.color : 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(908 - i * 22, 56, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < b.wins ? b.color : 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
  }
  const shown = Math.max(0, Math.ceil(match.clock));
  ctx.beginPath();
  ctx.arc(480, 36, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#14102a';
  ctx.fill();
  ctx.strokeStyle = '#e8d9a0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(shown), 480, 45);
  ctx.fillStyle = '#b9b3d6';
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`ROUND ${match.round}`, 480, 78);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(10, 7, 22, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 74px "Segoe UI", Arial, sans-serif';
  ctx.fillText('★ EMBER FIST ★', 480, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('TWO-PLAYER FIGHTING', 480, 208);
  ctx.fillStyle = '#d9d2f0';
  ctx.font = '17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S crouch · F punch · G kick · R block', 480, 268);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ crouch · , punch · . kick · / block', 480, 296);
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS ENTER TO FIGHT', 480, 360);
  ctx.fillStyle = '#8f86ad';
  ctx.font = '14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Best of three rounds · 60 seconds a round · first to two round wins', 480, 398);
}

export function drawScene(ctx, match) {
  drawBackdrop(ctx);
  for (const s of match.sparks) {
    const alpha = Math.max(0, s.life / s.max);
    ctx.strokeStyle = `rgba(255, 214, 106, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
  for (const f of match.fighters) drawFighter(ctx, f, match.elapsed);
  drawHud(ctx, match);
  if (match.phase === 'title') {
    drawTitle(ctx);
    return;
  }
  if (match.bannerT > 0 && match.banner) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10, 7, 22, 0.55)';
    ctx.fillRect(0, 216, VIEW_W, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText(match.banner, 480, 264);
  }
  if (match.phase === 'matchEnd' && match.winner) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10, 7, 22, 0.66)';
    ctx.fillRect(0, 190, VIEW_W, 130);
    ctx.fillStyle = match.winner.color;
    ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${match.winner.name} WINS!`, 480, 248);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`ROUNDS ${match.fighters[0].wins} — ${match.fighters[1].wins}`, 480, 284);
    ctx.fillStyle = '#e8d9a0';
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', 480, 312);
  }
}
