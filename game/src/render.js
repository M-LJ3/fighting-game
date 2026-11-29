// Ember Fist — everything the eye sees, drawn on one canvas: the arena, the two
// fighters in their poses, the health bars and timer, and the title, banner and
// result screens. All motion reads fight.clock (simulation time), so a staged
// screenshot frame is the same every time it is drawn.
import { ARENA_HEIGHT, ARENA_WIDTH, FLOOR_Y } from './config.js';

// The crowd and skyline are fixed at load from a hard-coded shuffle, never from a
// live random source, so the backdrop is identical on every run.
function fixedShuffle(count, seed) {
  let s = seed >>> 0;
  const out = [];
  for (let i = 0; i < count; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    out.push(s / 4294967296);
  }
  return out;
}
const CROWD = fixedShuffle(240, 20261129);
const WINDOWS = fixedShuffle(160, 77);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArena(ctx, clock) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#120a2e');
  sky.addColorStop(0.55, '#2a1450');
  sky.addColorStop(1, '#57224f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA_WIDTH, FLOOR_Y);
  // Moon with a soft halo.
  const halo = ctx.createRadialGradient(830, 74, 8, 830, 74, 90);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.55)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(730, -26, 200, 200);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(830, 74, 30, 0, Math.PI * 2);
  ctx.fill();
  // Skyline silhouettes with lit windows.
  ctx.fillStyle = '#1b0f33';
  for (let i = 0; i < 14; i++) {
    const w = 52 + WINDOWS[i] * 46;
    const h = 60 + WINDOWS[i + 14] * 110;
    const x = i * 70 - 8;
    ctx.fillRect(x, FLOOR_Y - 150 - h + 60, w, h);
  }
  ctx.fillStyle = 'rgba(255, 214, 120, 0.75)';
  for (let i = 0; i < 60; i++) {
    const x = 20 + WINDOWS[i] * 920;
    const y = 210 + WINDOWS[i + 60] * 120;
    ctx.fillRect(x, y, 4, 6);
  }
  // The crowd: two packed rows of heads.
  for (let i = 0; i < 120; i++) {
    const x = 16 + CROWD[i] * 928;
    const y = 330 + CROWD[i + 120] * 66;
    const r = 3 + CROWD[i + 60] * 4;
    ctx.fillStyle = `hsl(${Math.floor(CROWD[i] * 360)}, 45%, ${28 + CROWD[i + 120] * 30}%)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Neon arena sign.
  const pulse = 0.75 + 0.25 * Math.sin(clock * 2.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ff4d6d';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ EMBER FIST ARENA ★', ARENA_WIDTH / 2, 176);
  ctx.restore();
  // Floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, ARENA_HEIGHT);
  floor.addColorStop(0, '#3a2a52');
  floor.addColorStop(1, '#120c1e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, ARENA_WIDTH, ARENA_HEIGHT - FLOOR_Y);
  ctx.fillStyle = '#ff4d6d';
  ctx.fillRect(0, FLOOR_Y, ARENA_WIDTH, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let i = 0; i < 7; i++) ctx.fillRect(60 + i * 130, FLOOR_Y + 14 + i * 8, 90, 2);
  // Spotlights sweeping the floor.
  ctx.save();
  ctx.globalAlpha = 0.1 + 0.04 * Math.sin(clock * 1.3);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.lineTo(300, FLOOR_Y);
  ctx.lineTo(420, FLOOR_Y);
  ctx.lineTo(240, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(840, 0);
  ctx.lineTo(660, FLOOR_Y);
  ctx.lineTo(540, FLOOR_Y);
  ctx.lineTo(720, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function limb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** One fighter in its current pose, drawn from its feet up. */
function drawFighter(ctx, f, clock) {
  const x = f.x;
  const y = f.y;
  const flash = f.state === 'hit';
  const main = flash ? '#ffffff' : f.color;
  const dark = flash ? '#dddddd' : f.dark;
  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 12, 48, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') {
    // Lying flat, head toward the side it fell from.
    ctx.fillStyle = main;
    roundRect(ctx, x - 54, y - 26, 108, 24, 10);
    ctx.fill();
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(x - f.facing * 62, y - 14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - f.facing * 70, y - 20);
    ctx.lineTo(x - f.facing * 54, y - 8);
    ctx.moveTo(x - f.facing * 54, y - 20);
    ctx.lineTo(x - f.facing * 70, y - 8);
    ctx.stroke();
    return;
  }
  const crouch = f.state === 'crouch' || (f.attack && f.attack.kind.startsWith('low'));
  const hipY = y - (crouch ? 56 : 84);
  const headY = y - (crouch ? 102 : 156);
  const lean = f.state === 'hit' ? -f.facing * 12 : f.state === 'walk' ? f.facing * 5 : 0;
  const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 15 : 0;
  const airborne = f.state === 'jump';
  // Legs.
  if (f.attack && (f.attack.kind === 'kick' || f.attack.kind === 'lowKick')) {
    limb(ctx, x, hipY, x - f.facing * 18, y, dark, 11);
    limb(ctx, x, hipY, x + f.facing * 74, y - 44, dark, 11);
    ctx.fillStyle = f.accent;
    ctx.beginPath();
    ctx.arc(x + f.facing * 78, y - 46, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (airborne) {
    limb(ctx, x, hipY, x - f.facing * 12, y - 34, dark, 11);
    limb(ctx, x, hipY, x + f.facing * 14, y - 26, dark, 11);
  } else if (crouch) {
    limb(ctx, x, hipY, x - f.facing * 26, y, dark, 11);
    limb(ctx, x, hipY, x + f.facing * 26, y, dark, 11);
  } else {
    limb(ctx, x, hipY, x - f.facing * 16 - swing, y, dark, 11);
    limb(ctx, x, hipY, x + f.facing * 16 + swing, y, dark, 11);
  }
  // Torso.
  ctx.fillStyle = main;
  roundRect(ctx, x - 22 + lean * 0.4, headY + 22, 44, hipY - headY - 16, 9);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(x - 22 + lean * 0.4, hipY - 12, 44, 7);
  // Head with headband and trailing ribbons.
  ctx.fillStyle = f.skin;
  ctx.beginPath();
  ctx.arc(x + lean + f.facing * 3, headY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.accent;
  ctx.fillRect(x + lean + f.facing * 3 - 16, headY - 8, 32, 6);
  const flutter = Math.sin(clock * 6 + x) * 4;
  limb(ctx, x + lean - f.facing * 14, headY - 5, x + lean - f.facing * 30, headY - 12 + flutter, f.accent, 4);
  limb(ctx, x + lean - f.facing * 14, headY - 1, x + lean - f.facing * 28, headY + 6 + flutter, f.accent, 4);
  // Eyes, looking toward the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(x + lean + f.facing * 9, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Arms.
  const shoulderX = x + lean * 0.5;
  const shoulderY = headY + 32;
  if (f.attack && (f.attack.kind === 'punch' || f.attack.kind === 'lowPunch')) {
    const reach = f.attack.t >= f.attack.spec.activeStart ? 62 : 40;
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * reach, shoulderY + 4, f.skin, 9);
    ctx.fillStyle = f.accent;
    ctx.beginPath();
    ctx.arc(shoulderX + f.facing * (reach + 4), shoulderY + 4, 8, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, shoulderX, shoulderY + 8, shoulderX - f.facing * 8, shoulderY + 22, f.skin, 9);
  } else if (f.state === 'block') {
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 30, shoulderY - 18, f.skin, 9);
    limb(ctx, shoulderX, shoulderY + 6, shoulderX + f.facing * 30, shoulderY + 14, f.skin, 9);
  } else if (f.attack && (f.attack.kind === 'kick' || f.attack.kind === 'lowKick')) {
    limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 26, shoulderY + 14, f.skin, 9);
    limb(ctx, shoulderX, shoulderY + 6, shoulderX - f.facing * 20, shoulderY + 26, f.skin, 9);
  } else if (f.state === 'hit') {
    limb(ctx, shoulderX, shoulderY, shoulderX - f.facing * 16, shoulderY - 26, f.skin, 9);
    limb(ctx, shoulderX, shoulderY + 6, shoulderX + f.facing * 6, shoulderY - 24, f.skin, 9);
  } else {
    limb(ctx, shoulderX, shoulderY, shoulderX + f.facing * 26, shoulderY + 10, f.skin, 9);
    limb(ctx, shoulderX, shoulderY + 6, shoulderX - f.facing * 8, shoulderY + 20, f.skin, 9);
  }
}

function healthColor(hp) {
  if (hp > 50) return '#57d977';
  if (hp > 25) return '#ffc93c';
  return '#ff5252';
}

function drawHud(ctx, fight) {
  const [p1, p2] = fight.fighters;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Names and round pips.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('P1 · CRIMSON', 36, 22);
  ctx.textAlign = 'right';
  ctx.fillText('P2 · AZURE', 924, 22);
  ctx.textAlign = 'left';
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = p1.wins > i ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(44 + i * 22, 52, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p2.wins > i ? '#7fe0ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(916 - i * 22, 52, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health bars.
  const bar = (x, hp, anchorRight) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, 28, 388, 20);
    ctx.fillStyle = healthColor(hp);
    const w = Math.round((388 * hp) / 100);
    if (anchorRight) ctx.fillRect(x + 388 - w, 28, w, 20);
    else ctx.fillRect(x, 28, w, 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 28, 388, 20);
  };
  bar(36, p1.health, false);
  bar(536, p2.health, true);
  // Round timer.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(480, 40, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(fight.roundTime)), 480, 49);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, big, small, t) {
  const scale = 1 + 0.35 * Math.exp(-t * 4);
  ctx.save();
  ctx.translate(ARENA_WIDTH / 2, 250);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-ARENA_WIDTH / 2, -64, ARENA_WIDTH, 128);
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 8;
  ctx.font = 'bold 76px Arial, sans-serif';
  ctx.strokeText(big, 0, 8);
  ctx.fillText(big, 0, 8);
  if (small) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(small, 0, 52);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawTitle(ctx, fight) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.62)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, 110, 0, 210);
  grad.addColorStop(0, '#ffd94d');
  grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 10;
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.strokeText('EMBER FIST', ARENA_WIDTH / 2, 196);
  ctx.fillText('EMBER FIST', ARENA_WIDTH / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('T W O - P L A Y E R   F I G H T I N G', ARENA_WIDTH / 2, 240);
  // Controls panel.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 130, 268, 700, 132, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PLAYER 1 — CRIMSON', 300, 300);
  ctx.fillStyle = '#7fe0ff';
  ctx.fillText('PLAYER 2 — AZURE', 660, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('A / D move · W jump · S crouch', 300, 330);
  ctx.fillText('F punch · G kick · R block', 300, 356);
  ctx.fillText('← / → move · ↑ jump · ↓ crouch', 660, 330);
  ctx.fillText(', punch · . kick · / block', 660, 356);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('BEST OF 3 ROUNDS — FIRST TO 2 WINS', ARENA_WIDTH / 2, 428);
  if (Math.floor(fight.clock * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('PRESS ENTER TO FIGHT', ARENA_WIDTH / 2, 470);
  }
  ctx.textAlign = 'left';
}

function drawResult(ctx, fight) {
  const winner = fight.matchWinner;
  ctx.fillStyle = 'rgba(8, 4, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner ? winner.color : '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 10;
  ctx.font = 'bold 84px Arial, sans-serif';
  const line = winner ? `${winner.name} WINS!` : 'DRAW';
  ctx.strokeText(line, ARENA_WIDTH / 2, 250);
  ctx.fillText(line, ARENA_WIDTH / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(`ROUNDS  ${fight.fighters[0].wins}  —  ${fight.fighters[1].wins}`, ARENA_WIDTH / 2, 310);
  if (Math.floor(fight.clock * 2) % 2 === 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('PRESS ENTER TO FIGHT AGAIN', ARENA_WIDTH / 2, 360);
  }
  ctx.textAlign = 'left';
}

/** Draw the whole current frame of `fight` onto `ctx`. */
export function render(ctx, fight) {
  ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  drawArena(ctx, fight.clock);
  for (const f of fight.fighters) drawFighter(ctx, f, fight.clock);
  if (fight.screen !== 'title') drawHud(ctx, fight);
  if (fight.screen === 'title') drawTitle(ctx, fight);
  else if (fight.screen === 'intro') drawBanner(ctx, fight.banner, fight.bannerSub, fight.bannerT);
  else if (fight.screen === 'roundEnd') drawBanner(ctx, fight.banner, fight.bannerSub, fight.bannerT);
  else if (fight.screen === 'matchEnd') drawResult(ctx, fight);
}
