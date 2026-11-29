// Rendering: the sunset dojo stage, the two fighters drawn from shapes, hit
// sparks, and the HUD (health, meter, timer, round pips, banners, title).
import { GROUND_Y, REMATCH_BUTTON, START_BUTTON, VIEW } from './config.js';

const TAU = Math.PI * 2;

/** A thick limb segment with round caps. */
function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The sunset dojo rooftop: sky, sun, mountains, pagoda, floor and torches. */
function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e8632c');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);

  // Low sun and drifting clouds.
  const sunGlow = ctx.createRadialGradient(700, 330, 10, 700, 330, 190);
  sunGlow.addColorStop(0, 'rgba(255,220,120,0.95)');
  sunGlow.addColorStop(0.35, 'rgba(255,160,70,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(480, 110, 440, 440);
  circle(ctx, 700, 330, 52, '#ffd97a');
  ctx.fillStyle = 'rgba(255,200,160,0.16)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 0.12 + i * 340) % 1100) - 70;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + i * 46, 90, 14, 0, 0, TAU);
    ctx.fill();
  }

  // Mountain ridges and a pagoda silhouette.
  ctx.fillStyle = '#4a2350';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 380); ctx.lineTo(140, 300); ctx.lineTo(300, 390); ctx.lineTo(430, 320);
  ctx.lineTo(600, 400); ctx.lineTo(760, 310); ctx.lineTo(960, 390); ctx.lineTo(960, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33203f';
  ctx.fillRect(120, 300, 54, 96);
  ctx.beginPath();
  ctx.moveTo(108, 302); ctx.lineTo(147, 272); ctx.lineTo(186, 302); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(112, 332); ctx.lineTo(182, 332); ctx.lineTo(174, 316); ctx.lineTo(120, 316); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(112, 362); ctx.lineTo(182, 362); ctx.lineTo(174, 346); ctx.lineTo(120, 346); ctx.closePath(); ctx.fill();

  // Wooden floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
  floor.addColorStop(0, '#8a5a33');
  floor.addColorStop(1, '#5d3a1e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.strokeStyle = 'rgba(60,30,10,0.55)';
  ctx.lineWidth = 2;
  for (let x = 20; x < VIEW.width; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x - 14, VIEW.height); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,200,120,0.25)';
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 1); ctx.lineTo(VIEW.width, GROUND_Y + 1); ctx.stroke();

  // Torches at the stage edges, flames flickering.
  for (const tx of [70, 890]) {
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(tx - 4, GROUND_Y - 64, 8, 64);
    const flick = Math.sin(time * 0.35 + tx) * 3;
    const flame = ctx.createRadialGradient(tx, GROUND_Y - 78, 2, tx, GROUND_Y - 78, 26);
    flame.addColorStop(0, 'rgba(255,230,120,0.95)');
    flame.addColorStop(0.5, 'rgba(255,130,40,0.7)');
    flame.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(tx + flick, GROUND_Y - 78, 13, 20 + flick, 0, 0, TAU);
    ctx.fill();
  }
}

/** One fighter, drawn facing right in local space (the caller mirrors by facing). */
function drawFighter(ctx, f, time) {
  const d = f.def;
  const h = d.height;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 7, 0, 0, TAU);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat, stars circling.
    ctx.rotate(-Math.PI / 2 * 0.92 * f.koPose);
    ctx.translate(0, -6);
    drawBody(ctx, d, h, 'ko', 0, time, flash);
    ctx.restore();
    const sx = f.x + 26 * f.facing;
    const sy = f.y - h - 6 + Math.sin(time * 0.1) * 3;
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.08 + (i * TAU) / 3;
      circle(ctx, sx + Math.cos(a) * 16, sy + Math.sin(a) * 6, 3.5, '#ffd23e');
    }
    return;
  }

  const bob = f.state === 'idle' ? Math.sin(time * 0.08) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' ? 0.14 : 0;
  ctx.rotate(lean);
  ctx.translate(0, bob);
  drawBody(ctx, d, h, f.state, f, time, flash);
  ctx.restore();
}

/** The body itself: torso, head, ears/tail, arms and legs per pose. */
function drawBody(ctx, d, h, pose, f, time, flash) {
  const main = flash ? '#ffffff' : d.body;
  const dark = flash ? '#ffffff' : d.dark;
  const light = flash ? '#ffffff' : d.light;
  const skin = flash ? '#ffffff' : d.skin;
  const attack = f && f.attack ? f.attack : null;
  const clock = f ? f.attackClock : 0;
  const prog = attack ? Math.min(1, Math.max(0, (clock - attack.startup) / Math.max(1, attack.active))) : 0;
  const bulky = d.id === 'bram';
  const hipY = -h * 0.42;
  const shoulderY = -h * 0.78;

  // Tail behind the body.
  if (d.id === 'kira') {
    const wag = Math.sin(time * 0.12) * 6;
    ctx.strokeStyle = main;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, hipY + 6);
    ctx.quadraticCurveTo(-34, hipY - 6 + wag, -30, hipY - 34 + wag);
    ctx.stroke();
    circle(ctx, -30, hipY - 36 + wag, 9, flash ? '#fff' : '#ffd23e');
  } else {
    circle(ctx, -16, hipY + 2, 10, dark);
  }

  // Legs: walk cycle, jump tuck, or planted.
  const legSwing = pose === 'walk' && f ? Math.sin(f.walkPhase) * 12 : 0;
  const backLeg = pose === 'jump' ? [-14, -8, -26, -2] : [-6, 0, -10 - legSwing, 0];
  const frontLeg = pose === 'jump' ? [8, -8, 20, -2] : [6, 0, 12 + legSwing, 0];
  if (pose === 'kick' && attack) {
    const reach = 34 + prog * 30;
    limb(ctx, 4, hipY, 4 + reach, hipY + 16, bulky ? 15 : 11, dark);
    circle(ctx, 4 + reach, hipY + 16, bulky ? 10 : 8, light);
  } else {
    limb(ctx, backLeg[0], hipY, backLeg[2], backLeg[3], bulky ? 15 : 11, dark);
    limb(ctx, frontLeg[0], hipY, frontLeg[2], frontLeg[3], bulky ? 15 : 11, main);
  }

  // Torso.
  ctx.fillStyle = main;
  roundRect(ctx, bulky ? -20 : -14, shoulderY - 6, bulky ? 40 : 28, hipY - shoulderY + 12, 10);
  ctx.fill();
  ctx.fillStyle = light;
  roundRect(ctx, bulky ? -14 : -9, shoulderY + 2, bulky ? 26 : 18, hipY - shoulderY - 2, 8);
  ctx.fill();

  // Head: fox muzzle and ears, or badger stripe and broad snout.
  const headY = -h + 12;
  if (d.id === 'kira') {
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-8, headY + 2); ctx.lineTo(-16, headY - 22); ctx.lineTo(0, headY - 8); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, headY + 2); ctx.lineTo(16, headY - 22); ctx.lineTo(24, headY - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-6, headY); ctx.lineTo(-12, headY - 14); ctx.lineTo(-2, headY - 6); ctx.closePath(); ctx.fill();
    circle(ctx, 8, headY, 13, main);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(16, headY + 4, 9, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1c0f0a';
    circle(ctx, 24, headY + 2, 2.5, '#1c0f0a');
    // Headband with tails.
    ctx.fillStyle = flash ? '#fff' : d.accent;
    ctx.fillRect(-6, headY - 10, 28, 4);
    ctx.beginPath();
    ctx.moveTo(-6, headY - 6); ctx.lineTo(-16, headY + 8); ctx.lineTo(-10, headY + 8); ctx.closePath(); ctx.fill();
  } else {
    circle(ctx, 8, headY, 15, main);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(8, headY - 2, 7, 12, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(19, headY + 5, 10, 7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1c0f0a';
    circle(ctx, 27, headY + 3, 3, '#1c0f0a');
    circle(ctx, 12, headY - 2, 3, '#1c0f0a');
    // Badger ears.
    circle(ctx, -2, headY - 12, 5, dark);
    circle(ctx, 16, headY - 13, 5, dark);
  }
  // Eye.
  ctx.fillStyle = '#14100c';
  circle(ctx, 13, headY - 2, 2.6, '#14100c');
  ctx.fillStyle = '#fff';
  circle(ctx, 14, headY - 3, 1, '#fff');

  // Arms per pose.
  const armY = shoulderY + 8;
  if (pose === 'block') {
    limb(ctx, -2, armY, 26, armY - 14, 11, dark);
    limb(ctx, 2, armY + 4, 24, armY + 12, 11, main);
    circle(ctx, 26, armY - 14, 7, light);
    circle(ctx, 24, armY + 12, 7, light);
  } else if (pose === 'punch' || (pose === 'attack' && attack && attack.key === 'punch')) {
    const reach = 18 + prog * 34;
    limb(ctx, 4, armY, 4 + reach, armY - 2, 11, main);
    circle(ctx, 4 + reach, armY - 2, 8, light);
    limb(ctx, -2, armY + 6, 12, armY + 16, 10, dark);
  } else if (pose === 'kick' && attack) {
    limb(ctx, 4, armY, 20, armY + 8, 11, main);
    limb(ctx, -2, armY + 6, -14, armY + 14, 10, dark);
  } else if (pose === 'attack' && attack && attack.key === 'bolt') {
    limb(ctx, 4, armY, 30, armY - 8, 11, main);
    limb(ctx, 2, armY + 6, 28, armY + 6, 10, dark);
    circle(ctx, 32, armY - 8, 7, flash ? '#fff' : '#ffd23e');
  } else if (pose === 'attack' && attack && attack.key === 'rush') {
    limb(ctx, 4, armY, 34, armY, 13, main);
    limb(ctx, 2, armY + 8, 30, armY + 10, 12, dark);
    circle(ctx, 36, armY, 9, light);
  } else if (pose === 'win') {
    const wave = Math.sin(time * 0.15) * 6;
    limb(ctx, 4, armY, 22, armY - 34 + wave, 11, main);
    circle(ctx, 22, armY - 36 + wave, 8, light);
    limb(ctx, -2, armY + 6, 12, armY + 16, 10, dark);
  } else if (pose === 'jump') {
    limb(ctx, 4, armY, 22, armY - 16, 11, main);
    limb(ctx, -2, armY + 6, -14, armY - 8, 10, dark);
  } else {
    const swing = pose === 'walk' && f ? Math.sin(f.walkPhase) * 5 : Math.sin(time * 0.08) * 2;
    limb(ctx, 4, armY, 14 + swing, armY + 18, 11, main);
    limb(ctx, -2, armY + 4, -12 - swing, armY + 18, 10, dark);
    circle(ctx, 14 + swing, armY + 18, 7, light);
    circle(ctx, -12 - swing, armY + 18, 7, light);
  }
}

function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255,220,120,0.95)');
  glow.addColorStop(0.45, 'rgba(255,130,40,0.7)');
  glow.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
  ctx.rotate(p.spin);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    const r = i % 2 === 0 ? 14 : 6;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  circle(ctx, 0, 0, 6, '#fff2c0');
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    circle(ctx, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 22, 6); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x, y, w, 16, 4); ctx.fill();
  const fillW = Math.max(0, (w * hp) / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, '#c81e1e');
  ctx.fillStyle = grad;
  if (flip) roundRect(ctx, x + w - fillW, y, fillW, 16, 4);
  else roundRect(ctx, x, y, fillW, 16, 4);
  ctx.fill();
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textBaseline = 'alphabetic';
  // Names and health.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`P1 · ${p1.def.name}`, 24, 30);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} · P2`, VIEW.width - 24, 30);
  healthBar(ctx, 24, 40, 380, p1.hp, '#ff7a1a', false);
  healthBar(ctx, VIEW.width - 404, 40, 380, p2.hp, '#37b58c', true);
  // Meter bars.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 24, 66, 200, 10, 5); ctx.fill();
  roundRect(ctx, VIEW.width - 224, 66, 200, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, 26, 68, 196 * (p1.meter / 100), 6, 3); ctx.fill();
  roundRect(ctx, VIEW.width - 222, 68, 196 * (p2.meter / 100), 6, 3); ctx.fill();
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 25 ? 'SPECIAL READY (H)' : `METER ${Math.floor(p1.meter)}`, 24, 90);
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 25 ? 'SPECIAL READY (/)' : `METER ${Math.floor(p2.meter)}`, VIEW.width - 24, 90);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    circle(ctx, 420 + i * 22, 50, 7, i < p1.roundWins ? '#ffd23e' : 'rgba(255,255,255,0.25)');
    circle(ctx, 540 - i * 22, 50, 7, i < p2.roundWins ? '#ffd23e' : 'rgba(255,255,255,0.25)');
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  circle(ctx, VIEW.width / 2, 48, 26, 'rgba(0,0,0,0.55)');
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW.width / 2, 48, 26, 0, TAU); ctx.stroke();
  ctx.fillStyle = match.timerSeconds <= 10 ? '#ff5a4e' : '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timerSeconds), VIEW.width / 2, 57);
  // Controls hint during the fight.
  if (match.phase === 'fight') {
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special      P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special      M mute', VIEW.width / 2, 528);
  }
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const age = banner.t;
  const scale = age < 8 ? 0.6 + (age / 8) * 0.4 : 1;
  const alpha = age > 100 ? Math.max(0, 1 - (age - 100) / 20) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW.width / 2, 210);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,4,0.85)';
  ctx.strokeText(banner.text, 0, 0);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = '20px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(banner.sub, 0, 36);
    ctx.fillStyle = '#fff';
    ctx.fillText(banner.sub, 0, 36);
  }
  ctx.restore();
}

function drawButton(ctx, rect, label, sub) {
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.stroke();
  ctx.fillStyle = '#3a1c00';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 34);
  if (sub) {
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h + 20);
  }
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(20,8,30,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,8,4,0.9)';
  ctx.strokeText('EMBER CLASH', VIEW.width / 2, 150);
  const titleGrad = ctx.createLinearGradient(0, 80, 0, 160);
  titleGrad.addColorStop(0, '#ffd23e');
  titleGrad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBER CLASH', VIEW.width / 2, 150);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('A two-player fighting game — first to 2 rounds takes the match', VIEW.width / 2, 190);

  // Fighter cards with controls.
  for (const [i, f] of [match.p1, match.p2].entries()) {
    const cx = i === 0 ? 250 : 710;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, cx - 190, 220, 380, 150, 12); ctx.fill();
    ctx.fillStyle = f.def.accent;
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillText(`P${i + 1} · ${f.def.name} — ${f.def.title}`, cx, 254);
    ctx.fillStyle = '#fff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(f.def.blurb, cx, 280);
    ctx.fillText(f.def.specialLabel, cx, 302);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '14px system-ui, sans-serif';
    if (i === 0) {
      ctx.fillText('Move A / D · Jump W · Block S', cx, 330);
      ctx.fillText('Punch F · Kick G · Special H', cx, 350);
    } else {
      ctx.fillText('Move ← / → · Jump ↑ · Block ↓', cx, 330);
      ctx.fillText('Punch , · Kick . · Special /', cx, 350);
    }
  }
  drawButton(ctx, START_BUTTON, 'FIGHT!', 'or press Enter — click to start');
}

/** Draw the whole match frame onto the canvas context. */
export function drawMatch(ctx, match) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, match.time);
  drawFighter(ctx, match.p2, match.time);
  drawFighter(ctx, match.p1, match.time);
  for (const p of match.projectiles) drawProjectile(ctx, p);
  drawParticles(ctx, match.particles);
  ctx.restore();

  if (match.phase !== 'title') drawHud(ctx, match);
  drawBanner(ctx, match.banner);

  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(20,8,30,0.35)';
    ctx.fillRect(0, 300, VIEW.width, 190);
    drawButton(ctx, REMATCH_BUTTON, 'REMATCH', 'or press R');
    ctx.textAlign = 'center';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const w = match.winner;
    if (w) ctx.fillText(`${w.def.name} ${w.def.title} — ${w.roundWins} rounds to ${w === match.p1 ? match.p2.roundWins : match.p1.roundWins}`, VIEW.width / 2, 490);
  }
}
