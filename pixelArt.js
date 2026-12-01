// pixelArt.js
// Authentic Pixel Car Racer-style procedural pixel-art sprite generator.
// Renders crisp pixel-grid bitmaps onto Phaser canvas textures with NEAREST filtering.

function shadeHex(hex, factor) {
  const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((hex & 0xff) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function hexToCss(color) {
  if (typeof color === 'string' && color.startsWith('#')) return color;
  const num = Number(color) || 0xd97706;
  return `#${(num & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function parseColorToHex(color, fallback = 0xd97706) {
  if (typeof color === 'number' && Number.isFinite(color)) return color & 0xffffff;
  if (typeof color === 'string' && color.startsWith('#')) {
    const parsed = parseInt(color.slice(1), 16);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Render a pixel-grid string array to a crisp Phaser canvas texture.
 */
export function renderPixelGrid(scene, key, grid, palette, pixelScale = 3, overwrite = false) {
  if (!scene?.textures) return null;
  if (scene.textures.exists(key)) {
    if (!overwrite) return key;
    scene.textures.remove(key);
  }

  const rows = grid.length;
  const cols = grid[0].length;
  const canvasTex = scene.textures.createCanvas(key, cols * pixelScale, rows * pixelScale);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const fill = palette[ch];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(x * pixelScale, y * pixelScale, pixelScale, pixelScale);
    }
  }

  canvasTex.refresh();
  if (canvasTex.setFilter && typeof Phaser !== 'undefined' && Phaser.Textures?.FilterMode) {
    canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return key;
}

// ==================== PIXEL GRID DEFINITIONS ====================

// 16x16 Engine Swap Crate
const CRATE_GRID = [
  '................',
  '.bbbbbbbbbbbbbb.',
  '.bCCccccccccCCb.',
  '.bCwwwwwwwwwwCb.',
  '.bcwDDDDDDDDwcb.',
  '.bcwDllllllDwcb.',
  '.bcwDlSSSSlDwcb.',
  '.bcwDlSSSSlDwcb.',
  '.bcwDlSSSSlDwcb.',
  '.bcwDllllllDwcb.',
  '.bcwDDDDDDDDwcb.',
  '.bCwwwwwwwwwwCb.',
  '.bCCccccccccCCb.',
  '.bbbbbbbbbbbbbb.',
  '..dddddddddddd..',
  '................',
];

// 20x16 Inline-4 DOHC Engine
const ENGINE_I4_GRID = [
  '....................',
  '....bbbbbbbbbbbb....',
  '...bVVVVVVVVVVVVb...',
  '...bVhhVVVVVVhhVb...',
  '...bVVVVVVVVVVVVb...',
  '..bMMMMMMMMMMMMMMb..',
  '..bMssMsMsMsMssMMb..',
  '.bPbMMBBBBBBBBMMbPb.',
  '.bPbMMBbbbbbbBMMbPb.',
  '..bMMMBbGGGGbBMMMb..',
  '..bMMMBbGGGGbBMMMb..',
  '...bMMBBBBBBBBMMb...',
  '....bDDDDDDDDDDb....',
  '.....bDDDDDDDDb.....',
  '......bbbbbbbb......',
  '....................',
];

// 20x16 V6 Twin-Bank Engine
const ENGINE_V6_GRID = [
  '....................',
  '..bbbbb......bbbbb..',
  '.bVVVVVb....bVVVVVb.',
  '.bVhhVVb.bb.bVVhhVb.',
  '..bVVVVbGGGGbVVVVb..',
  '..bMMMMbGhhGbMMMMb..',
  '...bMMMbGGGGbMMMb...',
  '..bPbMMBBBBBBMMbPb..',
  '..bPbMMBbbbbBMMbPb..',
  '...bMMMBbGGbBMMMb...',
  '...bMMMBBBBBBBBBb...',
  '....bMMDDDDDDMMb....',
  '.....bDDDDDDDDb.....',
  '......bbbbbbbb......',
  '....................',
  '....................',
];

// 20x16 Supercharged V8 Engine (with towering chrome blower scoop!)
const ENGINE_V8_GRID = [
  '......bbbbbbbb......',
  '.....bSSSSSSSSb.....',
  '....bSSRRSSRRSSb....',
  '....bSSSSSSSSSSb....',
  '.bbb.bMMMMMMMMb.bbb.',
  'bVVVbMMMMMMMMMMbVVVb',
  'bVhVbMGGGGGGGGMbVhVb',
  '.bVVbMBBBBBBBBMbVVb.',
  '.bMMbMBbbbbbbBMbMMb.',
  '..bMMMBbGGGGbBMMMb..',
  '..bMMMBbGGGGbBMMMb..',
  '...bMMBBBBBBBBMMb...',
  '....bDDDDDDDDDDb....',
  '.....bDDDDDDDDb.....',
  '......bbbbbbbb......',
  '....................',
];

// 20x16 Hypercar W16 Quad-Turbo Engine
const ENGINE_W16_GRID = [
  '..bbbb........bbbb..',
  '.bTTTTb.bbbb.bTTTTb.',
  '.bThTTbCCCCCCbTThTb.',
  '..bTTTbChhhChbTTTb..',
  '.bVVVVbCCCCCCbVVVVb.',
  '.bVhhVbMGGGGMbVhhVb.',
  '..bVVVbMBBBBMbVVVb..',
  '.bTTTTbMBbbBMbTTTTb.',
  '.bThTTbMbGGbMbTThTb.',
  '..bMMMbMBBBBMbMMMb..',
  '...bMMBBBBBBBBMMb...',
  '....bDDDDDDDDDDb....',
  '.....bDDDDDDDDb.....',
  '......bbbbbbbb......',
  '....................',
  '....................',
];

// 16x16 Snail-Shell Turbocharger
const TURBO_GRID = [
  '................',
  '.....bbbbbb.....',
  '...bbHHHHHHbb...',
  '..bHHhhhhhhHHb..',
  '.bHHhbbbbbbhHHb.',
  '.bHhbCCCCCCbhHb.',
  '.bHbCCwwwwCCbHb.',
  '.bHbCwbbbbwCbHb.',
  '.bHbCwbbbbwCbHbb',
  '.bHbCCwwwwCCbHHb',
  '.bHhbCCCCCCbhHHb',
  '..bHHhbbbbhHHHHb',
  '...bbHHHHHHHHbb.',
  '.....bbbbbbbb...',
  '................',
  '................',
];

// 16x16 NOS Bottle
const NOS_GRID = [
  '......bbbb......',
  '.....bGGGGb.....',
  '......bGGb......',
  '.....bbbbbb.....',
  '....bBBBBBBb....',
  '....bBhBBBBb....',
  '....bBhBBBBb....',
  '....bBwwwwBb....',
  '....bBwNNwBb....',
  '....bBwwwwBb....',
  '....bBhBBBBb....',
  '....bBhBBBBb....',
  '....bBBBBBBb....',
  '....bDDDDDDb....',
  '.....bbbbbb.....',
  '................',
];

// 16x16 Cash Stack
const CASH_GRID = [
  '................',
  '................',
  '...bbbbbbbbbb...',
  '..bGGGGGGGGGGb..',
  '.bGggYYYYYYggGb.',
  '.bGggYggggYggGb.',
  '.bGggYYYYYYggGb.',
  '.bGGGGGGGGGGGGb.',
  '.bddddYYYYddddb.',
  '.bGGGGGGGGGGGGb.',
  '.bddddYYYYddddb.',
  '..bbbbbbbbbbbb..',
  '................',
  '................',
  '................',
  '................',
];

// 16x16 Spray Paint Can
const PAINT_GRID = [
  '......bbbb......',
  '......bwwb......',
  '.....bbbbbb.....',
  '....bSSSSSSb....',
  '....bShSSSSb....',
  '....bPPPPPPb....',
  '....bPhPPPPb....',
  '....bPhPPPPb....',
  '....bPwwwwPb....',
  '....bPhPPPPb....',
  '....bPhPPPPb....',
  '....bPPPPPPb....',
  '....bDDDDDDb....',
  '.....bbbbbb.....',
  '................',
  '................',
];

// 48x18 Side-Profile Pixel Cars (facing RIGHT)
const CAR_GRIDS = {
  coupe: [
    '................................................',
    '................................................',
    '....bbbb........................................',
    '.....bb.........bbbbbbbbbbbb....................',
    '.....bb.......bbggggggggggggbb..................',
    '.....bb.....bbggGGGGGGGGGGggggbb................',
    '....bbbbbbbbbbggGGGGGGGGGGggggggbbbbbb..........',
    '..bbHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbb........',
    '.bBbbbbBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDbbbbbbDDDDIIb.....',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDbwwwwwwbDDDIIb.....',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbwwAAwwbbbbbb......',
    '.......bwwAAwwb..............bwwAAwwb...........',
    '........bwwwwb................bwwwwb............',
    '.........bbbb..................bbbb.............',
    '................................................',
  ],
  muscle: [
    '................................................',
    '................................................',
    '................................................',
    '..............bbbbbbbbbbbbbb....................',
    '....bbbb.....bggggggggggggggb...................',
    '.....bb.....bgggGGGGGGGGGGgggb.....bbb..........',
    '...bbbbbbbbbbgggGGGGGGGGGGggggbbbbbbSSbbb.......',
    '.bbHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHb......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDbbbbbbDDDDIIb.....',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDbwwwwwwbDDDIIb.....',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbwwAAwwbbbbbb......',
    '.......bwwAAwwb..............bwwAAwwb...........',
    '........bwwwwb................bwwwwb............',
    '.........bbbb..................bbbb.............',
    '................................................',
  ],
  jdm: [
    '................................................',
    '...bbbbbb.......................................',
    '....bb.bb.......................................',
    '....bb........bbbbbbbbbbbbbb....................',
    '....bb......bbggggggggggggggbb..................',
    '....bb....bbggGGGGGGGGGGGGggggbb................',
    '...bbbbbbbbbggGGGGGGGGGGGGggggggbbbbbbb.........',
    '..bHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbb.......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDbbbbbbDDDDIIb.....',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDbwwwwwwbDDDIIb.....',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbwwAAwwbbbbbb......',
    '.......bwwAAwwb..............bwwAAwwb...........',
    '........bwwwwb................bwwwwb............',
    '.........bbbb..................bbbb.............',
    '................................................',
  ],
  supercar: [
    '................................................',
    '................................................',
    '..bbbbbb........................................',
    '...bb...........................................',
    '...bb..........bbbbbbbbbbbbbb...................',
    '...bb.......bbbggggggggggggggbbb................',
    '..bbbbbbbbbbgggGGGGGGGGGGGGgggggbbbbbbbb........',
    '.bHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbbb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDDDbbbbbbDDDDIIb...',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDDDbwwwwwwbDDDIIb...',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbbbwwAAwwbbbbbb....',
    '.......bwwAAwwb................bwwAAwwb.........',
    '........bwwwwb..................bwwwwb..........',
    '.........bbbb....................bbbb...........',
    '................................................',
    '................................................',
  ],
  promod: [
    '..bbbbbb........................................',
    '...bb.bb........................................',
    '...bb..........bbbbbbbbbbbbb....................',
    '...bb........bbgggggggggggggbb..................',
    '...bb......bbggGGGGGGGGGGGGgggbb....bbbb........',
    '..bbbbbbbbbbbggGGGGGGGGGGGGgggggbbbbSSSSbb......',
    '.bHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbbb...',
    'bPPbRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.',
    'bPPbRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.',
    '.bbbDDDDbbbbbbbDDDDDDDDDDDDDDDDDDbbbbbDDDDDDIIb.',
    '...bDDDbwwwwwwwbDDDDDDDDDDDDDDDDbwwwwwbDDDDDIIb.',
    '...bbbbbwwwAAwwbbbbbbbbbbbbbbbbbbwwAAwbbbbbbbb..',
    '.......bwwwAAwwb................bwwAAwb.........',
    '.......bwwwwwwwb.................bwwwb..........',
    '........bbbbbbb...................bbb...........',
    '................................................',
    '................................................',
    '................................................',
  ],
};

// ==================== CLASSIFICATION HELPERS ====================

export function getCarStyleForId(carId) {
  const id = Number(carId) || 1;
  if (id === 15) return 'promod';
  if (id === 10 || id === 11 || id === 14) return 'supercar';
  if (id === 3 || id === 8 || id === 13) return 'muscle';
  if (id === 4 || id === 5 || id === 6 || id === 12) return 'jdm';
  return 'coupe';
}

export function getEngineSpriteKey(engineDef) {
  if (!engineDef) return 'px_engine_i4';
  const cyl = Number(engineDef.cylinders) || 4;
  if (cyl >= 12) return 'px_engine_w16';
  if (cyl >= 8) return 'px_engine_v8';
  if (cyl >= 6) return 'px_engine_v6';
  return 'px_engine_i4';
}

export function getTurboSpriteKey(turboDef) {
  const tier = Math.max(1, Math.min(6, Number(turboDef?.tier || turboDef?.id) || 1));
  return `px_turbo_${tier}`;
}

/**
 * Register all shared pixel-art sprites (crates, engines, turbos, parts) once per Phaser game.
 */
export function registerCorePixelArt(scene) {
  if (!scene?.textures) return;

  // 1. Crates (16x16 @ 4x = 64x64)
  renderPixelGrid(scene, 'px_crate_street', CRATE_GRID, {
    b: '#1e1b18', C: '#64748b', c: '#475569', w: '#b45309', D: '#78350f', l: '#d97706', S: '#f59e0b', d: '#0f172a'
  }, 4);
  renderPixelGrid(scene, 'px_crate_pro', CRATE_GRID, {
    b: '#0f172a', C: '#facc15', c: '#ca8a04', w: '#334155', D: '#1e293b', l: '#475569', S: '#facc15', d: '#020617'
  }, 4);
  renderPixelGrid(scene, 'px_crate_hyper', CRATE_GRID, {
    b: '#020617', C: '#38bdf8', c: '#0284c7', w: '#1e1b4b', D: '#0f172a', l: '#312e81', S: '#38bdf8', d: '#000000'
  }, 4);

  // 2. Engines (20x16 @ 3x = 60x48)
  renderPixelGrid(scene, 'px_engine_i4', ENGINE_I4_GRID, {
    b: '#0f172a', V: '#dc2626', h: '#f87171', M: '#94a3b8', s: '#cbd5e1', P: '#334155', B: '#475569', G: '#64748b', D: '#1e293b'
  }, 3);
  renderPixelGrid(scene, 'px_engine_v6', ENGINE_V6_GRID, {
    b: '#0f172a', V: '#0284c7', h: '#38bdf8', M: '#94a3b8', P: '#334155', B: '#475569', G: '#cbd5e1', D: '#1e293b'
  }, 3);
  renderPixelGrid(scene, 'px_engine_v8', ENGINE_V8_GRID, {
    b: '#0f172a', S: '#e2e8f0', R: '#ef4444', V: '#f59e0b', h: '#fde047', M: '#64748b', B: '#475569', G: '#94a3b8', D: '#1e293b'
  }, 3);
  renderPixelGrid(scene, 'px_engine_w16', ENGINE_W16_GRID, {
    b: '#020617', T: '#facc15', h: '#fef08a', C: '#334155', V: '#38bdf8', M: '#64748b', B: '#475569', G: '#cbd5e1', D: '#1e293b'
  }, 3);

  // 3. Turbos T1-T6 (16x16 @ 3x = 48x48)
  const turboThemes = [
    { H: '#94a3b8', h: '#e2e8f0', C: '#475569' }, // T1 Mini (Silver)
    { H: '#38bdf8', h: '#bae6fd', C: '#0369a1' }, // T2 Mid (Sky Blue)
    { H: '#f59e0b', h: '#fde68a', C: '#b45309' }, // T3 Large (Gold)
    { H: '#ef4444', h: '#fecaca', C: '#991b1b' }, // T4 Super (Crimson)
    { H: '#a855f7', h: '#e9d5ff', C: '#6b21a8' }, // T5 Twin-Scroll Pro (Violet)
    { H: '#06b6d4', h: '#cffafe', C: '#155e75' }, // T6 Quad-Turbo Hypercharger (Cyan)
  ];
  turboThemes.forEach((th, idx) => {
    renderPixelGrid(scene, `px_turbo_${idx + 1}`, TURBO_GRID, {
      b: '#0f172a', H: th.H, h: th.h, C: th.C, w: '#f8fafc'
    }, 3);
  });

  // 4. Part & Reward Icons (16x16 @ 3x = 48x48)
  renderPixelGrid(scene, 'px_part_nitrous', NOS_GRID, {
    b: '#0f172a', G: '#facc15', B: '#0284c7', h: '#38bdf8', w: '#ffffff', N: '#ef4444', D: '#0369a1'
  }, 3);
  renderPixelGrid(scene, 'px_part_cash', CASH_GRID, {
    b: '#0f172a', G: '#22c55e', g: '#86efac', Y: '#facc15', d: '#15803d'
  }, 3);
  renderPixelGrid(scene, 'px_part_paint', PAINT_GRID, {
    b: '#0f172a', w: '#ffffff', S: '#94a3b8', h: '#f8fafc', P: '#ec4899', D: '#9d174d'
  }, 3);
}

/**
 * Create (or retrieve cached) crisp pixel-art car sprite texture for a given silhouette & paint color.
 */
export function createPixelCarTexture(scene, style, bodyColor, pixelScale = 2) {
  const safeStyle = CAR_GRIDS[style] ? style : 'coupe';
  const hex = parseColorToHex(bodyColor, 0xd97706);
  const key = `px_car_${safeStyle}_${hex.toString(16).padStart(6, '0')}_s${pixelScale}`;
  if (scene?.textures?.exists(key)) return key;

  const palette = {
    b: '#090d16',
    B: shadeHex(hex, 1.0),
    H: shadeHex(hex, 1.28),
    D: shadeHex(hex, 0.65),
    g: '#1e293b',
    G: '#38bdf8',
    R: '#ef4444',
    W: '#fef08a',
    I: '#cbd5e1',
    S: '#e2e8f0',
    P: '#f97316',
    w: '#18181b',
    A: '#94a3b8',
  };

  return renderPixelGrid(scene, key, CAR_GRIDS[safeStyle], palette, pixelScale);
}
