// parts.js — spawn factories for every buildable part.
// Each factory returns the bodies (and joints) it adds, so the toolbar,
// the levels and the screenshot scenes all build from the same code.
import { MATERIALS } from './config.js';
import { createBody, createJoint } from './physics.js';
import { addBody, addJoint, countPart } from './world.js';

function mat(name) {
  return MATERIALS[name];
}

export function spawnBeam(world, x, y, angle, len = 140) {
  const m = mat('wood');
  const body = createBody({
    shape: 'box', x, y, w: len, h: 16, angle,
    material: m, materialName: 'wood', color: m.color, edge: m.edge, kind: 'part',
  });
  addBody(world, body);
  countPart(world, 'beam');
  return body;
}

export function spawnPlank(world, x, y, angle, len = 110) {
  const m = mat('wood');
  const body = createBody({
    shape: 'box', x, y, w: len, h: 12, angle,
    material: m, materialName: 'wood', color: '#c99a55', edge: '#8a6a2e', kind: 'part',
  });
  addBody(world, body);
  countPart(world, 'plank');
  return body;
}

export function spawnWheel(world, x, y) {
  const m = mat('rubber');
  const body = createBody({
    shape: 'circle', x, y, r: 30,
    material: m, materialName: 'rubber', color: m.color, edge: m.edge, kind: 'wheel',
  });
  addBody(world, body);
  countPart(world, 'wheel');
  return body;
}

export function spawnBall(world, x, y) {
  const m = mat('rubber');
  const body = createBody({
    shape: 'circle', x, y, r: 20,
    material: { ...m, rest: 0.62 }, materialName: 'rubber', color: '#d94f3d', edge: '#8f2f22', kind: 'ball',
  });
  addBody(world, body);
  countPart(world, 'ball');
  return body;
}

export function spawnBox(world, x, y) {
  const m = mat('stone');
  const body = createBody({
    shape: 'box', x, y, w: 56, h: 56,
    material: m, materialName: 'stone', color: m.color, edge: m.edge, kind: 'part',
  });
  addBody(world, body);
  countPart(world, 'box');
  return body;
}

export function spawnBomb(world, x, y) {
  const m = mat('bomb');
  const body = createBody({
    shape: 'circle', x, y, r: 18,
    material: m, materialName: 'bomb', color: m.color, edge: m.edge, kind: 'bomb',
  });
  addBody(world, body);
  countPart(world, 'bomb');
  return body;
}

export function spawnRope(world, x0, y0, x1, y1) {
  // A chain of small linked beads from the anchor point to the end point.
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const links = Math.max(3, Math.min(12, Math.round(dist / 26)));
  const anchor = createBody({ shape: 'circle', x: x0, y: y0, r: 6, static: true, kind: 'anchor', color: '#444', edge: '#222' });
  addBody(world, anchor);
  let prev = anchor;
  let prevLocal = { x: 0, y: 0 };
  const beads = [anchor];
  for (let i = 1; i <= links; i++) {
    const t = i / links;
    const bead = createBody({
      shape: 'circle', x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, r: 7,
      material: mat('metal'), materialName: 'metal', color: '#6d7686', edge: '#3c4450', kind: 'rope',
    });
    addBody(world, bead);
    addJoint(world, createJoint(prev, bead, prevLocal.x, prevLocal.y, 0, 0, { breakStretch: 1.9, kind: 'rope' }));
    prev = bead;
    prevLocal = { x: 0, y: 0 };
    beads.push(bead);
  }
  countPart(world, 'rope');
  return beads;
}

export function linkBodies(world, a, b) {
  // Pin two parts together at their centres with a breakable joint.
  const joint = createJoint(a, b, 0, 0, 0, 0, { breakStretch: 1.45, kind: 'link' });
  addJoint(world, joint);
  return joint;
}

export function spawnTargetTower(world, x, baseY) {
  // The knockdown level's target: three crates and a crown block on a perch.
  const m = mat('stone');
  const blocks = [];
  const mk = (bx, by, w, h, kind) => {
    const b = createBody({ shape: 'box', x: bx, y: by, w, h, material: m, materialName: 'stone', color: '#b08d5a', edge: '#7d6238', kind: kind || 'target' });
    addBody(world, b);
    blocks.push(b);
    return b;
  };
  mk(x - 34, baseY - 28, 56, 56);
  mk(x + 34, baseY - 28, 56, 56);
  mk(x, baseY - 84, 124, 56);
  const crown = mk(x, baseY - 140, 56, 56, 'crown');
  crown.color = '#e8b93c';
  crown.edge = '#a67c14';
  return { blocks, crown };
}
