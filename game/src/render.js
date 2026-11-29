// render.js — everything the player sees: sky, ground, parts, joints,
// particles, the build toolbar, the HUD and the title / result panels.
import { CANVAS_W, CANVAS_H, GROUND_Y, PALETTE, TOOLS, LEVELS } from './config.js';
import { boxCorners } from './physics.js';
import { levelProgress } from './levels.js';

export function drawBackground(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);
  // Distant hills.
  ctx.fillStyle = '#a8c98a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(240, 520, 520, GROUND_Y);
  ctx.quadraticCurveTo(820, 540, 1080, GROUND_Y);
  ctx.quadraticCurveTo(1200, 560, CANVAS_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[180, 90, 1], [560, 60, 0.8], [980, 110, 1.1], [1220, 70, 0.7]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 6 * s, 36 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grid on the build plane.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= CANVAS_W; x += 40) { ctx.moveTo(x, 96); ctx.lineTo(x, GROUND_Y); }
  for (let y = 96; y <= GROUND_Y; y += 40) { ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); }
  ctx.stroke();
  // Ground slabs (gap aware).
  const gap = world.gap;
  ctx.fillStyle = PALETTE.ground;
  if (!gap) {
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  } else {
    ctx.fillRect(0, GROUND_Y, gap.x0, CANVAS_H - GROUND_Y);
    ctx.fillRect(gap.x1, GROUND_Y, CANVAS_W - gap.x1, CANVAS_H - GROUND_Y);
  }
  ctx.fillStyle = PALETTE.groundTop;
  if (!gap) ctx.fillRect(0, GROUND_Y, CANVAS_W, 10);
  else {
    ctx.fillRect(0, GROUND_Y, gap.x0, 10);
    ctx.fillRect(gap.x1, GROUND_Y, CANVAS_W - gap.x1, 10);
  }
  // Goal flag.
  if (world.goal) {
    const g = world.goal;
    ctx.strokeStyle = '#5d4a2a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(g.x, GROUND_Y); ctx.lineTo(g.x, g.y - 34); ctx.stroke();
    ctx.fillStyle = g.reached ? PALETTE.good : '#e05252';
    ctx.beginPath();
    ctx.moveTo(g.x, g.y - 34);
    ctx.lineTo(g.x + 44, g.y - 22);
    ctx.lineTo(g.x, g.y - 10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawBody(ctx, body, time) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = body.color;
  ctx.strokeStyle = body.edge;
  ctx.lineWidth = 3;
  if (body.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, body.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (body.kind === 'wheel') {
      ctx.fillStyle = body.edge;
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (body.r - 6), Math.sin(a) * (body.r - 6)); ctx.stroke();
      }
    } else if (body.kind === 'bomb') {
      ctx.strokeStyle = '#c8a24a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -body.r); ctx.quadraticCurveTo(10, -body.r - 12, 16, -body.r - 8); ctx.stroke();
      const flick = 3 + Math.sin(time * 9) * 2;
      ctx.fillStyle = '#ffb02e';
      ctx.beginPath(); ctx.arc(16, -body.r - 8, flick, 0, Math.PI * 2); ctx.fill();
    } else if (body.kind === 'ball' || body.kind === 'goalball') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(-body.r * 0.35, -body.r * 0.4, body.r * 0.28, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.rect(-body.w / 2, -body.h / 2, body.w, body.h);
    ctx.fill();
    ctx.stroke();
    // Wood grain / crate lines so materials read at a glance.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-body.w / 2 + 4, 0);
    ctx.lineTo(body.w / 2 - 4, 0);
    ctx.stroke();
    if (body.kind === 'target' || body.kind === 'crown') {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.strokeRect(-body.w / 2 + 5, -body.h / 2 + 5, body.w - 10, body.h - 10);
    }
  }
  ctx.restore();
  // Selection ring for the crown target.
  if (body.kind === 'crown') {
    ctx.strokeStyle = 'rgba(255,176,46,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(body.x, body.y, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawJoints(ctx, joints) {
  ctx.save();
  ctx.strokeStyle = '#3a2c18';
  ctx.lineWidth = 3;
  for (const j of joints) {
    if (j.broken) continue;
    const a = jointPoint(j.a, j.ax, j.ay);
    const b = jointPoint(j.b, j.bx, j.by);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function jointPoint(body, lx, ly) {
  const c = Math.cos(body.angle); const s = Math.sin(body.angle);
  return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFlashes(ctx, flashes) {
  for (const f of flashes) {
    ctx.globalAlpha = Math.max(0, f.t / 0.25) * 0.55;
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (1 - f.t / 0.25) + 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function toolbarRects() {
  // Layout shared by draw and input hit-testing.
  const rects = [];
  let x = 12;
  for (const tool of TOOLS) {
    rects.push({ id: tool.id, name: tool.name, key: tool.key, x, y: 8, w: 96, h: 52 });
    x += 104;
  }
  return rects;
}

export function drawToolbar(ctx, world, selectedTool, ghostAngle) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, CANVAS_W, 72);
  for (const r of toolbarRects()) {
    const selected = r.id === selectedTool;
    ctx.fillStyle = selected ? PALETTE.accent : 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = selected ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = selected ? '#1c1c1c' : PALETTE.hudText;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.name, r.x + r.w / 2, r.y + 24);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = selected ? '#1c1c1c' : 'rgba(255,255,255,0.65)';
    ctx.fillText(`[${r.key}]`, r.x + r.w / 2, r.y + 42);
  }
  // Mode + budget readout on the right of the bar.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  const modeText = world.mode === 'level' ? (world.level ? world.level.name : 'Level') : 'FREE PLAY';
  ctx.fillText(modeText, CANVAS_W - 16, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  if (world.mode === 'level') {
    ctx.fillText(`Parts ${world.partsUsed} / ${world.budget}`, CANVAS_W - 16, 50);
  } else {
    ctx.fillText(`Parts placed: ${world.partsUsed}`, CANVAS_W - 16, 50);
  }
  ctx.textAlign = 'left';
}

export function drawHud(ctx, world) {
  // Bottom status strip: goal, progress, score, controls.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, CANVAS_H - 40, CANVAS_W, 40);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  const goalText = world.mode === 'level' && world.level ? world.level.goal : 'Build anything — drag parts, press Space to run it.';
  ctx.fillText(goalText, 14, CANVAS_H - 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(levelProgress(world) || '', CANVAS_W / 2, CANVAS_H - 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  const state = world.playing ? 'RUNNING' : 'PAUSED — build!';
  ctx.fillText(`${state} · Score ${world.score} · ${world.gravityOn ? 'Gravity ON' : 'Gravity OFF'} · Wind ${world.wind > 0 ? '+' : ''}${world.wind}`, CANVAS_W - 14, CANVAS_H - 22);
  ctx.textAlign = 'left';
  if (world.message) {
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = 'rgba(20,28,38,0.85)';
    const w = ctx.measureText(world.message).width + 32;
    roundRect(ctx, (CANVAS_W - w) / 2, 84, w, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, CANVAS_W / 2, 111);
    ctx.textAlign = 'left';
  }
  if (world.levelDone && world.levelResult) {
    const stars = '★'.repeat(world.levelResult.stars) + '☆'.repeat(Math.max(0, 3 - world.levelResult.stars));
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = 'rgba(20,28,38,0.88)';
    roundRect(ctx, CANVAS_W / 2 - 320, 200, 640, 150, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.fillText(stars, CANVAS_W / 2, 250);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(world.levelResult.text, CANVAS_W / 2, 288);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Press N for the next level · R to rebuild · T for free play', CANVAS_W / 2, 322);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(16,24,34,0.55)';
  ctx.fillRect(0, 72, CANVAS_W, CANVAS_H - 112);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('TOPPLE YARD', CANVAS_W / 2, 220);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('a physics sandbox — build it, break it, beat it', CANVAS_W / 2, 262);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Drag beams, wheels, balls, ropes and bombs onto the yard, then press Space to run the physics.', CANVAS_W / 2, 320);
  ctx.fillText('Three challenges wait: bridge the gap, survive the quake, topple the tower.', CANVAS_W / 2, 348);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Click a level below, or press 1 for free play', CANVAS_W / 2, 400);
  // Level cards.
  let x = CANVAS_W / 2 - 330;
  for (const level of LEVELS) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, 430, 210, 110, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(level.name, x + 105, 470);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    wrapText(ctx, level.goal, x + 105, 496, 190, 18);
    x += 225;
  }
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('Space run/pause · G gravity · W wind · C clear · R rotate · Esc title', CANVAS_W / 2, 590);
  ctx.textAlign = 'left';
}

export function levelCardRects() {
  const rects = [];
  let x = CANVAS_W / 2 - 330;
  for (const level of LEVELS) {
    rects.push({ id: level.id, x, y: 430, w: 210, h: 110 });
    x += 225;
  }
  return rects;
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGhost(ctx, tool, x, y, angle, ok) {
  if (!tool || x < 0 || y < 96 || y > GROUND_Y) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = ok ? '#4fc94f' : '#e05252';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  if (tool === 'wheel') {
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (tool === 'ball' || tool === 'bomb') {
    ctx.beginPath(); ctx.arc(0, 0, tool === 'bomb' ? 18 : 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (tool === 'box') {
    ctx.fillRect(-28, -28, 56, 56);
    ctx.strokeRect(-28, -28, 56, 56);
  } else if (tool === 'beam' || tool === 'plank') {
    const len = tool === 'beam' ? 140 : 110;
    ctx.fillRect(-len / 2, -8, len, 16);
    ctx.strokeRect(-len / 2, -8, len, 16);
  } else if (tool === 'rope') {
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export function drawDragLine(ctx, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${Math.round(Math.hypot(x1 - x0, y1 - y0))} px`, (x0 + x1) / 2 + 10, (y0 + y1) / 2);
  ctx.restore();
}

export function drawQuakeBanner(ctx, world) {
  if (world.quake <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = '#e05252';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ QUAKE ⚠', CANVAS_W / 2, 150);
  ctx.restore();
  ctx.textAlign = 'left';
}
