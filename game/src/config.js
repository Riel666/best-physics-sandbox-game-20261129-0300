// config.js — every tuning number for Topple Yard in one place.
// Canvas, gravity, materials, toolbar tools, levels and the palette.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 640;
export const GRAVITY = 1500;
export const MAX_BODIES = 140;
export const MAX_PARTICLES = 240;

// Materials: density (mass per area-ish), friction, restitution, colour.
export const MATERIALS = {
  wood: { density: 0.0016, friction: 0.55, rest: 0.08, color: '#b07a3e', edge: '#7d5426', label: 'Wood' },
  metal: { density: 0.0042, friction: 0.35, rest: 0.12, color: '#8d99a8', edge: '#5d6878', label: 'Metal' },
  rubber: { density: 0.0012, friction: 0.95, rest: 0.55, color: '#3e5c8a', edge: '#27405f', label: 'Rubber' },
  stone: { density: 0.0034, friction: 0.7, rest: 0.02, color: '#9a938a', edge: '#6d675f', label: 'Stone' },
  bomb: { density: 0.002, friction: 0.4, rest: 0.2, color: '#2e2e34', edge: '#15151a', label: 'Bomb' },
  goal: { density: 0.001, friction: 0.5, rest: 0.1, color: '#e8b93c', edge: '#a67c14', label: 'Goal' },
};

export const PALETTE = {
  skyTop: '#8ec9ee',
  skyBottom: '#dceffb',
  ground: '#8a6a45',
  groundTop: '#5d8a3c',
  grid: 'rgba(255,255,255,0.10)',
  hudBg: 'rgba(20,28,38,0.88)',
  hudText: '#f2f6fa',
  accent: '#ffb02e',
  good: '#4fc94f',
  bad: '#e05252',
};

// Toolbar tools, in the order they appear on the build bar.
export const TOOLS = [
  { id: 'beam', name: 'Beam', key: '1', hint: 'Drag to set length & angle' },
  { id: 'plank', name: 'Plank', key: '2', hint: 'Drag to set length & angle' },
  { id: 'wheel', name: 'Wheel', key: '3', hint: 'Click to drop a wheel' },
  { id: 'ball', name: 'Ball', key: '4', hint: 'Click to drop a bouncy ball' },
  { id: 'box', name: 'Box', key: '5', hint: 'Click to drop a crate' },
  { id: 'rope', name: 'Rope', key: '6', hint: 'Drag from an anchor point' },
  { id: 'bomb', name: 'Bomb', key: '7', hint: 'Click to plant, click again to blast' },
  { id: 'eraser', name: 'Eraser', key: '8', hint: 'Click a part to remove it' },
];

export const PART_COST = { beam: 2, plank: 1, wheel: 3, ball: 1, box: 2, rope: 2, bomb: 4 };

export const LEVELS = [
  {
    id: 'bridge',
    name: '1 · Bridge the Gap',
    goal: 'Bridge the gap and roll the ball to the flag.',
    budget: 14,
    par: 8,
  },
  {
    id: 'quake',
    name: '2 · Quake Tower',
    goal: 'Build a tower 300 px tall that survives the quake.',
    budget: 16,
    par: 10,
  },
  {
    id: 'knockdown',
    name: '3 · Knockdown',
    goal: 'Topple the target tower — knock its crown block off its perch.',
    budget: 10,
    par: 6,
  },
];
