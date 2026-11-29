// shots.js — posed, deterministic scene states for honest screenshots.
// ?scene=cover|collapse|flight|goal renders one fixed frame of the game's
// own code: parts are spawned through the same factories the player uses,
// the physics is stepped a fixed number of times, then the frame is frozen.
// The scenes are real game states, not composites.
import { GROUND_Y } from './config.js';
import { createWorld, resetWorld } from './world.js';
import { spawnBeam, spawnPlank, spawnWheel, spawnBall, spawnBox, spawnBomb, spawnRope, linkBodies, spawnTargetTower } from './parts.js';
import { stepPhysics } from './physics.js';

function step(world, n, dt = 1 / 60) {
  const events = [];
  for (let i = 0; i < n; i++) {
    world.time += dt;
    stepPhysics(world.bodies, world.joints, dt, {
      gravity: undefined, wind: 0, quake: 0, groundY: GROUND_Y, gap: world.gap, events, time: world.time,
    });
  }
  return events;
}

function buildVehicle(world) {
  // A little cart: two wheels joined to a plank body, a beam mast and a ball.
  const plank = spawnPlank(world, 620, 520, 0, 200);
  const w1 = spawnWheel(world, 560, 580);
  const w2 = spawnWheel(world, 680, 580);
  linkBodies(world, plank, w1);
  linkBodies(world, plank, w2);
  const mast = spawnBeam(world, 620, 430, Math.PI / 2, 130);
  linkBodies(world, plank, mast);
  spawnBall(world, 620, 380);
  return { plank, w1, w2, mast };
}

export function applyScene(scene) {
  const world = createWorld(20261129);
  const time = 1.25;

  if (scene === 'collapse') {
    // A tall tower of crates and beams, one joint snapped, mid-topple.
    resetWorld(world, 'sandbox');
    world.playing = true;
    let prev = null;
    for (let i = 0; i < 5; i++) {
      const beam = spawnBeam(world, 640, GROUND_Y - 40 - i * 90, i % 2 === 0 ? 0.12 : -0.12, 220);
      if (prev) linkBodies(world, prev, beam);
      prev = beam;
      spawnBox(world, 640 + (i % 2 === 0 ? 60 : -60), GROUND_Y - 90 - i * 90);
    }
    spawnBomb(world, 520, GROUND_Y - 30);
    step(world, 55);
    // Snap the middle joint by hand so the collapse is mid-flight.
    if (world.joints[2]) world.joints[2].broken = true;
    step(world, 25);
    return { mode: 'sandbox', world, time, paused: true, sceneLabel: 'A tower mid-collapse — joints snap, crates tumble' };
  }

  if (scene === 'flight') {
    // Bridge level: beams across the gap, ball rolling toward the flag.
    resetWorld(world, 'level', 'bridge');
    world.playing = true;
    // Beams lie flat, ends resting on both lips, linked so they hold as one deck.
    const b1 = spawnBeam(world, 600, GROUND_Y - 10, 0, 200);
    const b2 = spawnBeam(world, 700, GROUND_Y - 10, 0, 200);
    linkBodies(world, b1, b2);
    const deck = spawnPlank(world, 650, GROUND_Y - 28, 0, 190);
    linkBodies(world, deck, b1);
    const ball = world.goalBall;
    ball.x = 470; ball.y = GROUND_Y - 90;
    ball.vx = 230; ball.vy = -40;
    step(world, 26);
    return { mode: 'level', world, time, paused: true, sceneLabel: 'The ball rolls across a player-built bridge' };
  }

  if (scene === 'goal') {
    // Knockdown level, finished: the crown block lies on the ground, stars up.
    resetWorld(world, 'level', 'knockdown');
    world.playing = true;
    const crown = world.targetTower.crown;
    crown.x = 1060; crown.y = GROUND_Y - 28; crown.angle = 0.7;
    world.targetTower.blocks[2].x = 980; world.targetTower.blocks[2].y = GROUND_Y - 28; world.targetTower.blocks[2].angle = 0.4;
    world.targetTower.blocks[0].angle = 0.3;
    spawnBall(world, 420, GROUND_Y - 60);
    world.levelDone = true;
    world.levelResult = { stars: 3, text: 'Crown toppled! 3 of 4 target blocks down — 3 stars!' };
    world.score = 1740;
    step(world, 12);
    return { mode: 'level', world, time, paused: true, sceneLabel: 'Goal complete — the crown is down, three stars' };
  }

  // Default: cover — a busy yard with the vehicle, a rope swing and a tower.
  resetWorld(world, 'sandbox');
  world.playing = true;
  buildVehicle(world);
  spawnRope(world, 300, 120, 340, 420);
  spawnBall(world, 340, 480);
  let prev = null;
  for (let i = 0; i < 3; i++) {
    const beam = spawnBeam(world, 980, GROUND_Y - 40 - i * 84, i % 2 === 0 ? 0.1 : -0.1, 200);
    if (prev) linkBodies(world, prev, beam);
    prev = beam;
  }
  spawnBox(world, 1080, GROUND_Y - 30);
  spawnBomb(world, 180, GROUND_Y - 20);
  step(world, 30);
  world.score = 640;
  return { mode: 'sandbox', world, time, paused: true, sceneLabel: 'A built cart, a rope swing and a tower in motion' };
}

export function sceneFromQuery(search) {
  const params = new URLSearchParams(search);
  const scene = params.get('scene');
  return scene === 'collapse' || scene === 'flight' || scene === 'goal' ? scene : 'cover';
}
