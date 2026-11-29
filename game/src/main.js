// main.js — boot and the game loop for Topple Yard.
// States: title → sandbox / level, with pause, gravity, wind and restart.
// A ?scene= query poses one fixed frame for screenshots; otherwise the
// game runs live. ?level=bridge|quake|knockdown jumps straight into a level.
import { CANVAS_W, CANVAS_H } from './config.js';
import { createInput } from './input.js';
import { SoundEngine } from './audio.js';
import { createWorld, resetWorld, updateWorld, setMessage } from './world.js';
import { drawBackground, drawBody, drawJoints, drawParticles, drawFlashes, drawToolbar, drawHud, drawTitle, drawGhost, drawDragLine, drawQuakeBanner } from './render.js';
import { applyScene, sceneFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundEngine();

let world = createWorld();
let mode = 'title';
let time = 0;
let last = performance.now();
let paused = false;
let sceneLabel = '';

const input = createInput(canvas, world, {
  sound,
  togglePlay: () => {
    if (world.mode === 'title') return;
    world.playing = !world.playing;
    sound.ensure();
    sound.click();
  },
  toggleGravity: () => {
    world.gravityOn = !world.gravityOn;
    setMessage(world, world.gravityOn ? 'Gravity ON' : 'Gravity OFF — float away!', 2);
    sound.click();
  },
  cycleWind: () => {
    world.wind = world.wind === 0 ? 220 : world.wind === 220 ? -220 : 0;
    setMessage(world, world.wind === 0 ? 'Wind calm' : `Wind ${world.wind > 0 ? '→' : '←'} ${Math.abs(world.wind)}`, 2);
    sound.click();
  },
  clearParts: () => {
    const keep = world.mode;
    const level = world.levelId;
    resetWorld(world, keep, level);
    world.playing = false;
    setMessage(world, 'Yard cleared', 2);
    sound.erase();
  },
  nextLevel: () => {
    const order = ['bridge', 'quake', 'knockdown'];
    const idx = order.indexOf(world.levelId);
    if (idx >= 0 && idx < order.length - 1) startLevel(order[idx + 1]);
    else if (world.mode === 'level') startLevel('bridge');
  },
  freePlay: () => {
    resetWorld(world, 'sandbox');
    mode = 'sandbox';
    world.playing = false;
    sound.ensure();
  },
  toTitle: () => {
    resetWorld(world, 'title');
    mode = 'title';
    world.playing = false;
  },
  toggleMute: () => {
    sound.ensure();
    setMessage(world, sound.toggleMute() ? 'Muted' : 'Sound on', 1);
  },
  startLevel: (id) => startLevel(id),
});

function startLevel(id) {
  resetWorld(world, 'level', id);
  mode = 'level';
  world.playing = false;
  sound.ensure();
  sound.click();
}

function playEventSounds(events) {
  for (const event of events) {
    if (event.type === 'thud') sound.thud(event.power);
    else if (event.type === 'snap') sound.snap();
    else if (event.type === 'boom') sound.boom();
  }
}

let announcedWin = false;
function render() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx, world);
  drawJoints(ctx, world.joints);
  for (const body of world.bodies) {
    if (body.kind === 'ground') continue;
    drawBody(ctx, body, time);
  }
  drawParticles(ctx, world.particles);
  drawFlashes(ctx, world.flashes);
  drawToolbar(ctx, world, input.selectedTool, input.ghostAngle);
  if (mode === 'title') {
    drawTitle(ctx, time);
  } else {
    drawHud(ctx, world);
    drawQuakeBanner(ctx, world);
    // Ghost preview + drag line while building.
    if (!world.playing && input.mouse.y >= 96) {
      const ok = world.mode !== 'level' || world.partsUsed < world.budget;
      if (input.dragStart) {
        drawDragLine(ctx, input.dragStart.x, input.dragStart.y, input.mouse.x, input.mouse.y);
      } else {
        drawGhost(ctx, input.selectedTool, input.mouse.x, input.mouse.y, input.ghostAngle, ok);
      }
    }
    if (world.playing) input.applyGrab();
  }
  if (sceneLabel) {
    ctx.fillStyle = 'rgba(20,28,38,0.8)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sceneLabel, CANVAS_W / 2, 92);
    ctx.textAlign = 'left';
  }
}

function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000 || 0.016);
  last = now;
  time += dt;
  const events = [];
  if (mode !== 'title') updateWorld(world, dt, events);
  playEventSounds(events);
  if (world.levelDone && !announcedWin) {
    announcedWin = true;
    if (world.levelResult && world.levelResult.stars > 0) sound.win();
  }
  if (!world.levelDone) announcedWin = false;
  render();
  requestAnimationFrame(frame);
}

// Posed screenshot scene, or a direct level jump.
const params = new URLSearchParams(location.search);
if (params.get('scene')) {
  const posed = applyScene(sceneFromQuery(location.search));
  world = posed.world;
  mode = posed.mode;
  sceneLabel = posed.sceneLabel || '';
  // The level's intro banner would cover the scene caption; posed shots
  // carry their own label instead.
  world.message = '';
  world.messageTimer = 0;
  // Rebind the input hooks to the posed world.
  input.selectedTool = 'beam';
  render();
} else {
  const level = params.get('level');
  if (level === 'bridge' || level === 'quake' || level === 'knockdown') {
    startLevel(level);
  } else {
    resetWorld(world, 'title');
  }
  requestAnimationFrame(frame);
}
