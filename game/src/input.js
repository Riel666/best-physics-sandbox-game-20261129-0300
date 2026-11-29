// input.js — keyboard and pointer into one small state.
// Toolbar clicks, drag-to-place beams/ropes, click-to-drop parts, drag a
// live body with a spring, eraser, rotate, and the control keys.
import { TOOLS } from './config.js';
import { toolbarRects, levelCardRects } from './render.js';
import { bodyAt, removeBody, detonate, canAfford, setMessage } from './world.js';
import { spawnBeam, spawnPlank, spawnWheel, spawnBall, spawnBox, spawnRope, spawnBomb } from './parts.js';

export function createInput(canvas, world, hooks) {
  const input = {
    mouse: { x: -1, y: -1, down: false },
    selectedTool: 'beam',
    ghostAngle: 0,
    dragStart: null,
    draggingBody: null,
    keys: {},
  };

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  function placeAt(tool, x, y, angle, dragLen) {
    if (!canAfford(world, tool)) {
      setMessage(world, 'Out of parts budget for this level!', 2);
      hooks.sound.deny();
      return;
    }
    if (tool === 'beam') spawnBeam(world, x, y, angle, dragLen || 140);
    else if (tool === 'plank') spawnPlank(world, x, y, angle, dragLen || 110);
    else if (tool === 'wheel') spawnWheel(world, x, y);
    else if (tool === 'ball') spawnBall(world, x, y);
    else if (tool === 'box') spawnBox(world, x, y);
    else if (tool === 'bomb') spawnBomb(world, x, y);
    hooks.sound.place();
  }

  function onPointerDown(e) {
    const p = canvasPos(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.down = true;

    // Toolbar hit.
    for (const r of toolbarRects()) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        input.selectedTool = r.id;
        hooks.sound.click();
        return;
      }
    }

    if (world.mode === 'title') {
      for (const card of levelCardRects()) {
        if (p.x >= card.x && p.x <= card.x + card.w && p.y >= card.y && p.y <= card.y + card.h) {
          hooks.startLevel(card.id);
          return;
        }
      }
      return;
    }

    // Eraser.
    if (input.selectedTool === 'eraser') {
      const hit = bodyAt(world, p.x, p.y);
      if (hit) {
        if (hit.kind === 'bomb') detonate(world, hit);
        else removeBody(world, hit);
        hooks.sound.erase();
      }
      return;
    }

    // Bomb: click an existing bomb to detonate it.
    if (input.selectedTool === 'bomb') {
      const hit = bodyAt(world, p.x, p.y);
      if (hit && hit.kind === 'bomb') {
        detonate(world, hit);
        hooks.sound.boom();
        return;
      }
    }

    // Dragging starts for beams, planks and ropes.
    if (['beam', 'plank', 'rope'].includes(input.selectedTool)) {
      input.dragStart = p;
      return;
    }

    // In play mode, drag a live body around with a spring.
    if (world.playing) {
      const hit = bodyAt(world, p.x, p.y);
      if (hit) {
        input.draggingBody = hit;
        return;
      }
    }

    // Click-to-drop tools.
    if (['wheel', 'ball', 'box', 'bomb'].includes(input.selectedTool)) {
      placeAt(input.selectedTool, p.x, p.y, input.ghostAngle);
    }
  }

  function onPointerMove(e) {
    const p = canvasPos(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
  }

  function onPointerUp(e) {
    const p = canvasPos(e);
    input.mouse.down = false;
    if (input.draggingBody) {
      input.draggingBody = null;
      return;
    }
    if (input.dragStart) {
      const dx = p.x - input.dragStart.x;
      const dy = p.y - input.dragStart.y;
      const len = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      if (input.selectedTool === 'rope') {
        if (len > 30 && canAfford(world, 'rope')) {
          spawnRope(world, input.dragStart.x, input.dragStart.y, p.x, p.y);
          hooks.sound.place();
        }
      } else if (len > 24) {
        placeAt(input.selectedTool, (input.dragStart.x + p.x) / 2, (input.dragStart.y + p.y) / 2, angle, Math.min(320, Math.max(60, len)));
      } else {
        placeAt(input.selectedTool, p.x, p.y, input.ghostAngle);
      }
      input.dragStart = null;
    }
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    input.keys[e.key] = true;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { input.selectedTool = tool.id; hooks.sound.click(); return; }
    if (e.code === 'Space') { e.preventDefault(); hooks.togglePlay(); }
    else if (e.key === 'g' || e.key === 'G') hooks.toggleGravity();
    else if (e.key === 'w' || e.key === 'W') hooks.cycleWind();
    else if (e.key === 'c' || e.key === 'C') hooks.clearParts();
    else if (e.key === 'r' || e.key === 'R') { input.ghostAngle += Math.PI / 8; }
    else if (e.key === 'n' || e.key === 'N') hooks.nextLevel();
    else if (e.key === 't' || e.key === 'T') hooks.freePlay();
    else if (e.key === '1' && world.mode === 'title') hooks.freePlay();
    else if (e.key === 'Escape') hooks.toTitle();
    else if (e.key === 'm' || e.key === 'M') hooks.toggleMute();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.applyGrab = function applyGrab() {
    // Spring-drag the grabbed body toward the pointer while playing.
    const body = input.draggingBody;
    if (!body || body.dead) return;
    const k = 0.02;
    body.vx += (input.mouse.x - body.x) * k * 60 * 0.016 * 10;
    body.vy += (input.mouse.y - body.y) * k * 60 * 0.016 * 10;
    body.vx *= 0.9;
    body.vy *= 0.9;
  };

  return input;
}
