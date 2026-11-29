// levels.js — the three challenge levels: setup and win checks.
// Each level is a goal beyond free play, with a parts budget and stars.
import { GROUND_Y, CANVAS_W } from './config.js';
import { createBody, boxCorners } from './physics.js';
import { addBody, setMessage } from './world.js';
import { spawnBall, spawnTargetTower } from './parts.js';

export function setupLevel(world, levelId) {
  if (levelId === 'bridge') {
    // A gap in the ground; a ball waits on the left, a flag on the right.
    world.gap = { x0: 560, x1: 760 };
    world.goal = { x: 880, y: GROUND_Y - 60, r: 46, reached: false };
    const ball = spawnBall(world, 420, GROUND_Y - 60);
    ball.kind = 'goalball';
    world.goalBall = ball;
    // Low anchor lips on each side of the gap, flush with the ground so
    // the ball can roll over them, for ropes and beams to rest on.
    for (const px of [540, 780]) {
      addBody(world, createBody({ shape: 'box', x: px, y: GROUND_Y - 10, w: 22, h: 20, static: true, kind: 'post', color: '#6d4c2f', edge: '#4a331d' }));
    }
    setMessage(world, 'Bridge the gap — roll the ball to the flag!', 5);
  }

  if (levelId === 'quake') {
    world.quakeTimer = 0;
    world.quakeAt = 12; // seconds of building before the quake hits
    world.quakeDone = false;
    setMessage(world, 'Build a tower 300 px tall — the quake comes at 12 s!', 5);
  }

  if (levelId === 'knockdown') {
    const tower = spawnTargetTower(world, 880, GROUND_Y);
    world.targetTower = tower;
    // A ramp lip on the left and a starter ball the player rolls or drops.
    addBody(world, createBody({ shape: 'box', x: 300, y: GROUND_Y - 40, w: 220, h: 14, angle: -0.28, static: true, kind: 'ramp', color: '#7d8a99', edge: '#55606e' }));
    spawnBall(world, 180, GROUND_Y - 160);
    setMessage(world, 'Knock the golden crown block off its perch!', 5);
  }
}

export function checkLevel(world) {
  if (world.levelId === 'bridge') {
    const ball = world.goalBall;
    if (!ball || ball.dead) return null;
    const g = world.goal;
    if (Math.hypot(ball.x - g.x, ball.y - g.y) < g.r) {
      g.reached = true;
      const stars = world.partsUsed <= world.level.par ? 3 : world.partsUsed <= world.level.par + 4 ? 2 : 1;
      return { stars, text: `Bridge crossed! The ball reached the flag — ${stars} star${stars > 1 ? 's' : ''}!` };
    }
    return null;
  }

  if (world.levelId === 'quake') {
    if (world.time >= (world.quakeAt || 12) && !world.quakeDone && world.quakeTimer <= 0) {
      world.quakeTimer = 5;
      world.quakeDone = true;
      setMessage(world, 'QUAKE! Hold together!', 3);
    }
    if (world.quakeDone && world.quakeTimer <= 0) {
      // Tower height: highest live player part above the ground, using
      // the part's real top edge (a box's top corner, a circle's top).
      let top = GROUND_Y;
      for (const b of world.bodies) {
        if (b.kind === 'ground' || b.static || b.dead) continue;
        const head = b.shape === 'circle'
          ? b.y - b.r
          : Math.min(...boxCorners(b).map((c) => c.y));
        if (head < top) top = head;
      }
      const height = GROUND_Y - top;
      if (height >= 300) {
        const stars = height >= 420 ? 3 : height >= 350 ? 2 : 1;
        return { stars, text: `Tower stood at ${Math.round(height)} px through the quake — ${stars} star${stars > 1 ? 's' : ''}!` };
      }
      return { stars: 0, text: `The tower only reached ${Math.round(height)} px of 300 after the quake. Try again!` };
    }
    return null;
  }

  if (world.levelId === 'knockdown') {
    const crown = world.targetTower && world.targetTower.crown;
    if (!crown) return null;
    // Crown is down when it has fallen off its perch and rests low or far.
    if (crown.y > GROUND_Y - 90 || Math.abs(crown.x - 880) > 130) {
      const fallen = world.targetTower.blocks.filter((b) => b.y > GROUND_Y - 90 || Math.abs(b.x - 880) > 130).length;
      const stars = fallen >= 3 ? 3 : fallen >= 2 ? 2 : 1;
      return { stars, text: `Crown toppled! ${fallen} of 4 target blocks down — ${stars} star${stars > 1 ? 's' : ''}!` };
    }
    return null;
  }
  return null;
}

export function levelProgress(world) {
  if (world.levelId === 'bridge') {
    const ball = world.goalBall;
    if (!ball) return '';
    return `Ball ${Math.max(0, Math.round(ball.x))} / flag ${world.goal.x}`;
  }
  if (world.levelId === 'quake') {
    if (!world.quakeDone) return `Quake in ${Math.max(0, Math.ceil((world.quakeAt || 12) - world.time))} s — build tall!`;
    if (world.quakeTimer > 0) return 'QUAKE — hold together!';
    return 'Quake over — measuring…';
  }
  if (world.levelId === 'knockdown') {
    const crown = world.targetTower && world.targetTower.crown;
    if (!crown) return '';
    return `Crown at ${Math.round(crown.x)}, ${Math.round(crown.y)}`;
  }
  return '';
}
