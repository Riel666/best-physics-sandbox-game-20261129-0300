// world.js — the sandbox state: bodies, joints, particles, goals, score.
// Pure state over plain objects, so Node can test it without a canvas.
import { GROUND_Y, CANVAS_W, MATERIALS, PART_COST, LEVELS } from './config.js';
import { createBody, createJoint, stepPhysics, explodeAt } from './physics.js';
import { mulberry32 } from './random.js';
import { setupLevel, checkLevel } from './levels.js';

export function createWorld(seed = 20261129) {
  return {
    seed,
    rng: mulberry32(seed),
    bodies: [],
    joints: [],
    particles: [],
    mode: 'title', // title | sandbox | level
    levelId: null,
    level: null,
    partsUsed: 0,
    budget: 0,
    score: 0,
    stars: 0,
    bestStars: { bridge: 0, quake: 0, knockdown: 0 },
    time: 0,
    playing: false,
    gravityOn: true,
    wind: 0,
    quake: 0,
    quakeTimer: 0,
    gap: null,
    goal: null, // {x, y, r, reached}
    message: '',
    messageTimer: 0,
    levelDone: false,
    levelResult: null,
    flashes: [],
  };
}

export function groundBody(world) {
  // Two static ground slabs, split when a level has a gap.
  const gap = world.gap;
  if (!gap) {
    return [createBody({ shape: 'box', x: CANVAS_W / 2, y: GROUND_Y + 40, w: CANVAS_W + 80, h: 80, static: true, kind: 'ground', color: '#8a6a45', edge: '#6b4f31' })];
  }
  return [
    createBody({ shape: 'box', x: gap.x0 / 2, y: GROUND_Y + 40, w: gap.x0 + 40, h: 80, static: true, kind: 'ground', color: '#8a6a45', edge: '#6b4f31' }),
    createBody({ shape: 'box', x: (gap.x1 + CANVAS_W) / 2, y: GROUND_Y + 40, w: CANVAS_W - gap.x1 + 40, h: 80, static: true, kind: 'ground', color: '#8a6a45', edge: '#6b4f31' }),
  ];
}

export function resetWorld(world, mode, levelId = null) {
  world.bodies = [];
  world.joints = [];
  world.particles = [];
  world.mode = mode;
  world.levelId = levelId;
  world.level = LEVELS.find((l) => l.id === levelId) || null;
  world.partsUsed = 0;
  world.budget = world.level ? world.level.budget : 0;
  world.score = 0;
  world.stars = 0;
  world.time = 0;
  world.playing = false;
  world.quake = 0;
  world.quakeTimer = 0;
  world.gap = null;
  world.goal = null;
  world.message = '';
  world.messageTimer = 0;
  world.levelDone = false;
  world.levelResult = null;
  world.flashes = [];
  world.bodies.push(...groundBody(world));
  if (levelId) setupLevel(world, levelId);
  // Rebuild ground after setupLevel may have set a gap, and do not count
  // the level's own setup parts against the player's budget.
  world.bodies = world.bodies.filter((b) => b.kind !== 'ground');
  world.bodies.unshift(...groundBody(world));
  world.partsUsed = 0;
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function addJoint(world, joint) {
  world.joints.push(joint);
  return joint;
}

export function costOf(toolId) {
  return PART_COST[toolId] ?? 1;
}

export function canAfford(world, toolId) {
  if (world.mode !== 'level') return true;
  return world.partsUsed + costOf(toolId) <= world.budget;
}

export function countPart(world, toolId) {
  world.partsUsed += costOf(toolId);
}

export function removeBody(world, body) {
  body.dead = true;
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
  world.bodies = world.bodies.filter((b) => b !== body);
}

export function detonate(world, bomb) {
  explodeAt(world.bodies, bomb.x, bomb.y, 260, 1150, null);
  world.particles.push(...burst(bomb.x, bomb.y, 26, '#ff9a2e'));
  world.particles.push(...burst(bomb.x, bomb.y, 14, '#5a5a66'));
  world.flashes.push({ x: bomb.x, y: bomb.y, r: 260, t: 0.25 });
  removeBody(world, bomb);
  world.score += 10;
}

export function burst(x, y, n, color) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 320;
    out.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.5 + Math.random() * 0.6, t: 0, color, r: 2 + Math.random() * 4 });
  }
  return out;
}

export function updateWorld(world, dt, events) {
  // The clock only runs while the simulation runs, so a paused build does
  // not burn the quake level's build time.
  if (world.playing) world.time += dt;
  if (world.messageTimer > 0) {
    world.messageTimer -= dt;
    if (world.messageTimer <= 0) world.message = '';
  }
  for (const f of world.flashes) f.t -= dt;
  world.flashes = world.flashes.filter((f) => f.t > 0);
  for (const p of world.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);

  if (world.quakeTimer > 0) {
    world.quakeTimer -= dt;
    world.quake = Math.min(1, world.quake + dt * 3);
    if (world.quakeTimer <= 0) world.quake = 0;
  }

  if (world.playing) {
    stepPhysics(world.bodies, world.joints, dt, {
      gravity: world.gravityOn ? undefined : 0,
      wind: world.wind,
      quake: world.quake,
      groundY: GROUND_Y,
      gap: world.gap,
      events,
      time: world.time,
    });
    world.bodies = world.bodies.filter((b) => !b.dead);
    if (events) {
      for (const e of events) {
        if (e.type === 'thud' && e.power > 900) {
          world.particles.push(...burst(e.x, e.y - 4, 5, '#cbb98f'));
        }
      }
    }
    if (world.mode === 'level' && !world.levelDone) {
      const result = checkLevel(world);
      if (result) {
        world.levelDone = true;
        world.levelResult = result;
        world.stars = result.stars;
        world.bestStars[world.levelId] = Math.max(world.bestStars[world.levelId], result.stars);
        world.score += result.stars * 500 + Math.max(0, (world.budget - world.partsUsed)) * 40;
        world.message = result.text;
        world.messageTimer = 6;
      }
    }
  }
}

export function setMessage(world, text, seconds = 3) {
  world.message = text;
  world.messageTimer = seconds;
}

export function bodyAt(world, x, y) {
  // Topmost live non-ground body containing the point.
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.kind === 'ground' || b.dead) continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
    } else {
      const dx = x - b.x; const dy = y - b.y;
      const c = Math.cos(-b.angle); const s = Math.sin(-b.angle);
      const lx = dx * c - dy * s; const ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

export { MATERIALS };
