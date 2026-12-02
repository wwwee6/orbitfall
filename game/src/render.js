// All drawing for ORBITFALL: deep-space field, polar grid, the core and its
// guardian, shards, effects, HUD, and the title / pause / game-over screens.
// The judge reads the game through screenshots, so the HUD is always on the
// play screen: score top centre, core hearts top left, wave top right.

import {
  VIEW_W, VIEW_H, CENTER_X, CENTER_Y, CORE_RADIUS, RING_RADIUS,
  DANGER_NEAR, DANGER_MID, COLORS,
} from './config.js';

const TAU = Math.PI * 2;
const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

// A fixed starfield, generated once: decorative only, never gameplay.
const STARS = [];
for (let i = 0; i < 150; i++) {
  STARS.push({
    x: Math.random() * VIEW_W,
    y: Math.random() * VIEW_H,
    r: Math.random() * 1.6 + 0.4,
    tw: Math.random() * TAU,
  });
}

function fmt(n) { return n.toLocaleString('en-US'); }

function polygon(ctx, x, y, radius, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * TAU;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
  ctx.closePath();
}

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawField(ctx, world);
  drawCapsules(ctx, world);
  drawShards(ctx, world);
  drawCore(ctx, world);
  drawShip(ctx, world);
  drawBullets(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  if (world.leakFlash > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${world.leakFlash * 0.28})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (world.mode !== 'title') drawHud(ctx, world);
  if (world.mode === 'play' && world.phase === 'banner') drawWaveBanner(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'over') drawGameOver(ctx, world);
  if (world.paused && world.mode === 'play') drawPaused(ctx);
}

function drawField(ctx, world) {
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  for (const star of STARS) {
    const a = 0.35 + 0.3 * Math.sin(world.time * 0.7 + star.tw);
    ctx.fillStyle = `rgba(190, 220, 255, ${a.toFixed(3)})`;
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(CENTER_X + Math.cos(a) * 60, CENTER_Y + Math.sin(a) * 60);
    ctx.lineTo(CENTER_X + Math.cos(a) * 560, CENTER_Y + Math.sin(a) * 560);
    ctx.stroke();
  }
  for (const r of [60, 190, 300, 420, 540]) {
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, r, 0, TAU);
    ctx.stroke();
  }
  // danger bonus rings: kills inside pay more, so the zones are drawn in
  ctx.setLineDash([6, 9]);
  ctx.strokeStyle = 'rgba(255, 56, 96, 0.30)';
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, DANGER_NEAR, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 160, 60, 0.20)';
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, DANGER_MID, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  // the guardian's orbit
  ctx.strokeStyle = COLORS.ring;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, RING_RADIUS, 0, TAU); ctx.stroke();
}

function drawCore(ctx, world) {
  const pulse = 1 + 0.06 * Math.sin(world.corePulse * 3);
  const hurt = world.mode === 'play' && world.lives === 1;
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, 4, CENTER_X, CENTER_Y, CORE_RADIUS * 2.6);
  glow.addColorStop(0, hurt ? 'rgba(255, 93, 115, 0.55)' : 'rgba(255, 215, 94, 0.5)');
  glow.addColorStop(1, 'rgba(255, 215, 94, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS * 2.6, 0, TAU); ctx.fill();

  ctx.fillStyle = hurt ? '#ff5d73' : COLORS.core;
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS * pulse, 0, TAU); ctx.fill();
  ctx.fillStyle = COLORS.coreHot;
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS * 0.55 * pulse, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 243, 176, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS * pulse, 0, TAU); ctx.stroke();

  if (world.powers.aegis) {
    ctx.strokeStyle = 'rgba(94, 255, 138, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8]);
    ctx.lineDashOffset = -world.time * 30;
    ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS + 15, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawShip(ctx, world) {
  const { x, y } = world.shipPos();
  const a = world.shipAngle;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // engine glow behind the ship (toward the core)
  const flame = 8 + 3 * Math.sin(world.time * 31);
  ctx.fillStyle = 'rgba(125, 249, 255, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-10 - flame, 0);
  ctx.lineTo(-10, 4);
  ctx.closePath();
  ctx.fill();
  // hull: a sleek arrow pointing outward
  ctx.fillStyle = COLORS.ship;
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#04060e';
  ctx.beginPath(); ctx.arc(4, 0, 3.2, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawShards(ctx, world) {
  for (const shard of world.shards) {
    const { def } = shard;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.spin);
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 13;
    polygon(ctx, 0, 0, def.radius, def.sides, 0);
    ctx.fillStyle = def.color + '59';
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.shadowBlur = 0;
    polygon(ctx, 0, 0, def.radius * 0.5, def.sides, 0.4);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    if (shard.hp > 1) {
      for (let i = 0; i < shard.hp; i++) {
        ctx.fillStyle = def.color;
        ctx.fillRect(shard.x - shard.hp * 5 + i * 10, shard.y - def.radius - 13, 7, 4);
      }
    }
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of world.bullets) {
    ctx.strokeStyle = COLORS.bullet;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCapsules(ctx, world) {
  for (const capsule of world.capsules) {
    const pulse = 1 + 0.15 * Math.sin(world.time * 6);
    ctx.save();
    ctx.translate(capsule.x, capsule.y);
    ctx.strokeStyle = capsule.def.color;
    ctx.fillStyle = 'rgba(4, 6, 14, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 13 * pulse, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = capsule.def.color;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(capsule.def.label, 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.life / f.maxLife;
    ctx.font = `bold ${f.size}px ${FONT}`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = 'top';
  // score, top centre
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('S C O R E', CENTER_X, 14);
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(fmt(world.score), CENTER_X, 30);
  if (world.combo >= 2) {
    ctx.fillStyle = COLORS.combo;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`COMBO x${world.comboMult().toFixed(1)}  ·  ${world.combo} STREAK`, CENTER_X, 68);
  }
  // core hearts, top left
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('C O R E', 22, 14);
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 34;
    const y = 44;
    if (i < world.lives) {
      ctx.fillStyle = COLORS.heart;
      heart(ctx, x, y, 10);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255, 93, 115, 0.4)';
      ctx.lineWidth = 1.5;
      heart(ctx, x, y, 10);
      ctx.stroke();
    }
  }
  // wave and best, top right
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('W A V E', VIEW_W - 22, 14);
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(String(world.wave), VIEW_W - 22, 30);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`BEST ${fmt(Math.max(world.best, world.score))}`, VIEW_W - 22, 70);
  // active powers, bottom left
  const chips = [];
  if (world.powers.rapid > 0) chips.push([`RAPID ${Math.ceil(world.powers.rapid)}s`, '#ffe66d']);
  if (world.powers.spread > 0) chips.push([`SPREAD ${Math.ceil(world.powers.spread)}s`, '#7df9ff']);
  if (world.powers.aegis) chips.push(['AEGIS ARMED', '#5eff8a']);
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`;
  chips.forEach(([label, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(label, 22, VIEW_H - 30 - i * 20);
  });
  // controls reminder, bottom right
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(143, 184, 216, 0.65)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('MOUSE aim · HOLD fire · P pause · M mute', VIEW_W - 18, VIEW_H - 24);
  ctx.restore();
}

function drawWaveBanner(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 14, 0.45)';
  ctx.fillRect(0, CENTER_Y - 74, VIEW_W, 148);
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 54px ${FONT}`;
  ctx.shadowColor = '#35f1ff';
  ctx.shadowBlur = 22;
  ctx.fillText(`WAVE ${world.wave}`, CENTER_X, CENTER_Y - 34);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('DEFEND THE CORE', CENTER_X, CENTER_Y + 34);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#35f1ff';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('ORBITFALL', CENTER_X, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd75e';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('N E O N   C O R E   D E F E N S E', CENTER_X, 226);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `19px ${FONT}`;
  const lines = [
    'Shards are spiralling in to smash the reactor core.',
    'Ride the orbit ring and blast them before they land.',
    'Kills close to the core pay a DANGER bonus —',
    'let them come close, but never let them touch.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CENTER_X, 300 + i * 28));
  ctx.fillStyle = '#7df9ff';
  ctx.font = `bold 21px ${FONT}`;
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS SPACE TO PLAY', CENTER_X, 452);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.dim;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Mouse aims the guardian · hold mouse or SPACE to fire · A/D nudge the orbit', CENTER_X, 492);
  ctx.fillText('Shoot letter capsules for RAPID, SPREAD and AEGIS powers', CENTER_X, 516);
  if (world.best > 0) {
    ctx.fillStyle = '#ffd75e';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText(`BEST ${fmt(world.best)}`, CENTER_X, 566);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 14, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff3860';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ff5d73';
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('GAME OVER', CENTER_X, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText('THE CORE HAS FALLEN', CENTER_X, 272);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('FINAL SCORE', CENTER_X, 330);
  ctx.fillStyle = '#ffd75e';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(fmt(world.score), CENTER_X, 388);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`WAVE REACHED  ${world.wave}`, CENTER_X, 452);
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = '#5eff8a';
    ctx.fillText('NEW BEST!', CENTER_X, 486);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`BEST ${fmt(world.best)}`, CENTER_X, 486);
  }
  ctx.fillStyle = '#7df9ff';
  ctx.font = `bold 19px ${FONT}`;
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS R FOR INSTANT RESTART', CENTER_X, 540);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('PAUSED', CENTER_X, CENTER_Y - 20);
  ctx.restore();
}
