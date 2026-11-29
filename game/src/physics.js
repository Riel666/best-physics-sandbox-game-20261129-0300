// physics.js — a small custom rigid-body engine, written for this game.
// Circles and oriented boxes, gravity + wind, circle/circle, circle/box and
// box/box impulses, breakable distance joints, ground and walls. Pure logic:
// no canvas, no DOM, so Node can step it in tests.
import { GRAVITY, GROUND_Y, CANVAS_W, CANVAS_H } from './config.js';

let nextBodyId = 1;
let nextJointId = 1;

export function createBody(opts) {
  const mat = opts.material || {};
  const body = {
    id: nextBodyId++,
    shape: opts.shape, // 'circle' | 'box'
    x: opts.x, y: opts.y,
    vx: opts.vx || 0, vy: opts.vy || 0,
    angle: opts.angle || 0, av: opts.av || 0,
    w: opts.w || 0, h: opts.h || 0, r: opts.r || 0,
    mass: 0, invMass: 0, inertia: 0, invInertia: 0,
    friction: mat.friction ?? 0.5,
    rest: mat.rest ?? 0.1,
    color: opts.color || '#888888',
    edge: opts.edge || '#555555',
    kind: opts.kind || 'part', // part | ball | wheel | bomb | target | goal | anchor
    material: opts.materialName || 'wood',
    static: !!opts.static,
    dead: false,
    label: opts.label || '',
  };
  if (body.static) {
    body.invMass = 0;
    body.invInertia = 0;
  } else if (body.shape === 'circle') {
    body.mass = Math.PI * body.r * body.r * (mat.density ?? 0.0016);
    body.inertia = 0.5 * body.mass * body.r * body.r;
    body.invMass = 1 / body.mass;
    body.invInertia = 1 / body.inertia;
  } else {
    body.mass = body.w * body.h * (mat.density ?? 0.0016);
    body.inertia = (body.mass * (body.w * body.w + body.h * body.h)) / 12;
    body.invMass = 1 / body.mass;
    body.invInertia = 1 / body.inertia;
  }
  return body;
}

export function createJoint(a, b, ax, ay, bx, by, opts = {}) {
  const pA = localToWorld(a, ax, ay);
  const pB = localToWorld(b, bx, by);
  const rest = opts.rest ?? Math.hypot(pB.x - pA.x, pB.y - pA.y);
  return {
    id: nextJointId++,
    a, b, ax, ay, bx, by,
    rest,
    breakStretch: opts.breakStretch ?? 1.6,
    broken: false,
    kind: opts.kind || 'link',
  };
}

export function localToWorld(body, lx, ly) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
}

function worldToLocal(body, wx, wy) {
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  const dx = wx - body.x;
  const dy = wy - body.y;
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function applyImpulse(body, ix, iy, px, py) {
  if (body.static) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x;
  const ry = py - body.y;
  body.av += body.invInertia * (rx * iy - ry * ix);
}

function velocityAt(body, px, py) {
  const rx = px - body.x;
  const ry = py - body.y;
  return { x: body.vx - body.av * ry, y: body.vy + body.av * rx };
}

function resolveContact(a, b, nx, ny, px, py, pen) {
  // Positional correction, split by inverse mass.
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const corr = Math.max(pen - 0.5, 0) * 0.8;
  const ax = (nx * corr * a.invMass) / totalInv;
  const ay = (ny * corr * a.invMass) / totalInv;
  const bx = (nx * corr * b.invMass) / totalInv;
  const by = (ny * corr * b.invMass) / totalInv;
  a.x -= ax; a.y -= ay;
  b.x += bx; b.y += by;

  const va = velocityAt(a, px, py);
  const vb = velocityAt(b, px, py);
  const rvx = vb.x - va.x;
  const rvy = vb.y - va.y;
  const vn = rvx * nx + rvy * ny;
  if (vn > 0) return;
  const rest = Math.min(a.rest, b.rest);
  const rxA = px - a.x; const ryA = py - a.y;
  const rxB = px - b.x; const ryB = py - b.y;
  const rnA = rxA * ny - ryA * nx;
  const rnB = rxB * ny - ryB * nx;
  const denom = totalInv + rnA * rnA * a.invInertia + rnB * rnB * b.invInertia;
  const jn = (-(1 + rest) * vn) / denom;
  applyImpulse(a, -jn * nx, -jn * ny, px, py);
  applyImpulse(b, jn * nx, jn * ny, px, py);
  // Friction, tangent impulse clamped by Coulomb limit.
  const tx = -ny; const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / denom;
  jt = Math.max(-Math.abs(jn) * mu, Math.min(Math.abs(jn) * mu, jt));
  applyImpulse(a, -jt * tx, -jt * ty, px, py);
  applyImpulse(b, jt * tx, jt * ty, px, py);
}

function circleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const pen = a.r + b.r - dist;
  if (pen <= 0) return false;
  const nx = dist > 0.001 ? dx / dist : 1;
  const ny = dist > 0.001 ? dy / dist : 0;
  resolveContact(a, b, nx, ny, a.x + nx * a.r, a.y + ny * a.r, pen);
  return true;
}

function circleBox(circle, box) {
  const local = worldToLocal(box, circle.x, circle.y);
  const cx = Math.max(-box.w / 2, Math.min(box.w / 2, local.x));
  const cy = Math.max(-box.h / 2, Math.min(box.h / 2, local.y));
  const world = localToWorld(box, cx, cy);
  let dx = circle.x - world.x;
  let dy = circle.y - world.y;
  let dist = Math.hypot(dx, dy);
  if (dist > circle.r) return false;
  if (dist < 0.001) {
    // Centre inside the box: push out along the smallest local axis.
    const ox = box.w / 2 - Math.abs(local.x);
    const oy = box.h / 2 - Math.abs(local.y);
    if (ox < oy) {
      dx = local.x >= 0 ? 1 : -1; dy = 0;
    } else {
      dx = 0; dy = local.y >= 0 ? 1 : -1;
    }
    const c = Math.cos(box.angle); const s = Math.sin(box.angle);
    const wx = dx * c - dy * s; const wy = dx * s + dy * c;
    resolveContact(box, circle, wx, wy, world.x, world.y, circle.r + Math.min(ox, oy));
    return true;
  }
  const nx = dx / dist; const ny = dy / dist;
  resolveContact(box, circle, nx, ny, world.x, world.y, circle.r - dist);
  return true;
}

function boxBox(a, b) {
  // Separating-axis test on the four face axes; resolve on the least-penetration axis.
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle); const s = Math.sin(body.angle);
    axes.push({ x: c, y: s });
    axes.push({ x: -s, y: c });
  }
  let minPen = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const ra = boxRadiusOnAxis(a, axis);
    const rb = boxRadiusOnAxis(b, axis);
    const d = Math.abs((b.x - a.x) * axis.x + (b.y - a.y) * axis.y);
    const pen = ra + rb - d;
    if (pen <= 0) return false;
    if (pen < minPen) {
      minPen = pen;
      bestAxis = axis;
    }
  }
  let nx = bestAxis.x; let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  const px = (a.x + b.x) / 2;
  const py = (a.y + b.y) / 2;
  resolveContact(a, b, nx, ny, px, py, minPen);
  return true;
}

function boxRadiusOnAxis(body, axis) {
  const c = Math.cos(body.angle); const s = Math.sin(body.angle);
  const ux = Math.abs(axis.x * c + axis.y * s);
  const uy = Math.abs(axis.x * -s + axis.y * c);
  return (body.w / 2) * ux + (body.h / 2) * uy;
}

function collidePair(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return circleCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'box') return circleBox(a, b);
  if (a.shape === 'box' && b.shape === 'circle') return circleBox(b, a);
  return boxBox(a, b);
}

function collideWorld(body, groundY, events) {
  // Ground and side walls as infinite static planes.
  if (body.shape === 'circle') {
    if (body.y + body.r > groundY) {
      const impact = body.vy;
      body.y = groundY - body.r;
      if (body.vy > 0) {
        body.vy = -body.vy * body.rest;
        body.vx *= 1 - body.friction * 0.2;
        body.av *= 0.9;
        if (impact > 500 && events) events.push({ type: 'thud', x: body.x, y: groundY, power: impact });
      }
    }
    if (body.x - body.r < 0) { body.x = body.r; body.vx = Math.abs(body.vx) * body.rest; }
    if (body.x + body.r > CANVAS_W) { body.x = CANVAS_W - body.r; body.vx = -Math.abs(body.vx) * body.rest; }
  } else {
    const corners = boxCorners(body);
    let lowest = -Infinity;
    for (const corner of corners) lowest = Math.max(lowest, corner.y);
    if (lowest > groundY) {
      const impact = body.vy;
      body.y -= lowest - groundY;
      if (body.vy > 0) {
        body.vy = -body.vy * body.rest;
        body.vx *= 1 - body.friction * 0.2;
        body.av *= 0.85;
        if (impact > 500 && events) events.push({ type: 'thud', x: body.x, y: groundY, power: impact });
      }
    }
    const left = Math.min(...corners.map((c) => c.x));
    const right = Math.max(...corners.map((c) => c.x));
    if (left < 0) body.x -= left;
    if (right > CANVAS_W) body.x -= right - CANVAS_W;
  }
}

export function boxCorners(body) {
  const c = Math.cos(body.angle); const s = Math.sin(body.angle);
  const hw = body.w / 2; const hh = body.h / 2;
  return [
    { x: body.x + (-hw * c - -hh * s), y: body.y + (-hw * s + -hh * c) },
    { x: body.x + (hw * c - -hh * s), y: body.y + (hw * s + -hh * c) },
    { x: body.x + (hw * c - hh * s), y: body.y + (hw * s + hh * c) },
    { x: body.x + (-hw * c - hh * s), y: body.y + (-hw * s + hh * c) },
  ];
}

function solveJoints(joints, events) {
  for (const joint of joints) {
    if (joint.broken) continue;
    const pA = localToWorld(joint.a, joint.ax, joint.ay);
    const pB = localToWorld(joint.b, joint.bx, joint.by);
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) continue;
    if (dist > joint.rest * joint.breakStretch) {
      joint.broken = true;
      if (events) events.push({ type: 'snap', x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 });
      continue;
    }
    const diff = (dist - joint.rest) / dist;
    const totalInv = joint.a.invMass + joint.b.invMass;
    if (totalInv === 0) continue;
    const ka = joint.a.invMass / totalInv;
    const kb = joint.b.invMass / totalInv;
    const ox = dx * diff * 0.5;
    const oy = dy * diff * 0.5;
    joint.a.x += ox * 2 * ka; joint.a.y += oy * 2 * ka;
    joint.b.x -= ox * 2 * kb; joint.b.y -= oy * 2 * kb;
  }
}

// Step the world one fixed timestep. bodies: array, joints: array.
// opts: { gravity, wind, quake, groundY, gap: {x0,x1} | null, events }
export function stepPhysics(bodies, joints, dt, opts = {}) {
  const gravity = opts.gravity ?? GRAVITY;
  const wind = opts.wind ?? 0;
  const quake = opts.quake ?? 0;
  const groundY = opts.groundY ?? GROUND_Y;
  const gap = opts.gap || null;
  const events = opts.events || null;
  const quakeAccel = quake > 0 ? Math.sin((opts.time ?? 0) * 22) * 900 * quake : 0;

  for (const body of bodies) {
    if (body.static || body.dead) continue;
    body.vy += gravity * dt;
    body.vx += (wind + quakeAccel) * dt;
    body.vx *= 1 - 0.02 * dt * 60 * 0.016;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.av * dt;
    body.av *= 1 - 0.05 * dt * 60 * 0.016;
    if (body.vy > 2400) body.vy = 2400;
    if (body.vx > 2400) body.vx = 2400;
    if (body.vx < -2400) body.vx = -2400;
  }

  for (let i = 0; i < 8; i++) solveJoints(joints, i === 7 ? events : null);

  // Three solver passes: stacked boxes sink far too deep on one pass,
  // because gravity re-adds penetration every step.
  for (let iter = 0; iter < 3; iter++) {
    const live = bodies.filter((b) => !b.dead);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i]; const b = live[j];
        if (a.static && b.static) continue;
        // Cheap broadphase: bounding circles.
        const ra = a.shape === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2;
        const rb = b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
        const dx = b.x - a.x; const dy = b.y - a.y;
        if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) continue;
        collidePair(a, b);
      }
    }

    for (const body of live) {
      if (body.static) continue;
      const overGap = gap && body.x > gap.x0 && body.x < gap.x1;
      if (!overGap) collideWorld(body, groundY, iter === 0 ? events : null);
      else if (body.y - (body.r || 0) > CANVAS_H + 80) body.dead = true;
      if (body.y > CANVAS_H + 200) body.dead = true;
    }
  }
}

export function explodeAt(bodies, x, y, radius, power, events) {
  for (const body of bodies) {
    if (body.static || body.dead) continue;
    const dx = body.x - x;
    const dy = body.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius) continue;
    const fall = 1 - dist / radius;
    const nx = dist > 1 ? dx / dist : 0;
    const ny = dist > 1 ? dy / dist : -1;
    body.vx += nx * power * fall;
    body.vy += ny * power * fall - power * fall * 0.35;
    body.av += (Math.random() - 0.5) * 6 * fall;
  }
  if (events) events.push({ type: 'boom', x, y, power });
}
