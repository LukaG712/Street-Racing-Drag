// pixelArt.js
// Authentic Pixel Car Racer-style procedural pixel-art sprite generator.
// Renders crisp pixel-grid bitmaps onto Phaser canvas textures with NEAREST filtering,
// including unique per-engine pixel art & shipping crate sprites for all 52 engines.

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

// 16x16 Closed Mystery Crate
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

// 13 Distinct 20x16 Engine Architecture Pixel Grids
export const ENGINE_GRIDS = {
  // Compact 3-cylinder turbo (GR Yaris G16E-GTS)
  i3: [
    '....................',
    '.....bbbbbbbbbb.....',
    '....bVVVVVVVVVVb....',
    '....bVhVVVVVVhVb....',
    '....bVVVVVVVVVVb....',
    '...bMMMMMMMMMMMMb...',
    '..bTTbMsMsMsMMMb....',
    '..bThbMBBBBBBBMb....',
    '..bTTbMBbbbbbBMb....',
    '...bbbMBbGGGbBMb....',
    '....bMMBBBBBBMMb....',
    '.....bDDDDDDDDb.....',
    '......bDDDDDDb......',
    '.......bbbbbb.......',
    '....................',
    '....................',
  ],
  // Naturally Aspirated DOHC Inline-4 (K20A, B16B, F20C)
  i4: [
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
  ],
  // Turbocharged Inline-4 with side snail turbo (4G63T, 3S-GTE, SR20DET)
  i4_turbo: [
    '....................',
    '....bbbbbbbbbbbb....',
    '...bVVVVVVVVVVVVb...',
    '...bVhhVVVVVVhhVb...',
    '..bbVVVVVVVVVVVVb...',
    '.bTTbMMMMMMMMMMMMb..',
    '.bThTbMssMsMsMssMb..',
    '.bTTbMMBBBBBBBBMMb..',
    '..bbMMMBbbbbbbBMMb..',
    '...bMMMBbGGGGbBMMb..',
    '...bMMMBbGGGGbBMMb..',
    '....bMMBBBBBBBBMb...',
    '.....bDDDDDDDDDb....',
    '......bDDDDDDDb.....',
    '.......bbbbbbb......',
    '....................',
  ],
  // Inline-5 Turbo rally block (Audi 20V Turbo, DAZA)
  i5: [
    '....................',
    '...bbbbbbbbbbbbbb...',
    '..bVVVVVVVVVVVVVVb..',
    '..bVhVVVhVVVhVVhVb..',
    '..bVVVVVVVVVVVVVVb..',
    '.bTTbMMMMMMMMMMMMb..',
    '.bThbMsMsMsMsMsMMb..',
    '.bTTbMBBBBBBBBBBMMb.',
    '..bbMMBbbbbbbbbBMMb.',
    '...bMMBbGGGGGGbBMMb.',
    '...bMMBBBBBBBBBBMMb.',
    '....bDDDDDDDDDDDDb..',
    '.....bDDDDDDDDDDb...',
    '......bbbbbbbbbb....',
    '....................',
    '....................',
  ],
  // Long Twin-Cam Inline-6 (2JZ-GTE, RB26DETT, S54, S58, Barra)
  i6: [
    '....................',
    '..bbbbbbbbbbbbbbbb..',
    '.bVVVVVVVVVVVVVVVVb.',
    '.bVhVVVhVVVhVVVVhVb.',
    '.bVVVVVVVVVVVVVVVVb.',
    '.bMMMMMMMMMMMMMMMMb.',
    'bTTbMsMsMsMsMsMsMMb.',
    'bThbMBBBBBBBBBBBMMb.',
    'bTTbMBbbbbbbbbbBMMb.',
    '.bbMMBbGGGGGGGbBMMb.',
    '..bMMBBBBBBBBBBBMMb.',
    '...bDDDDDDDDDDDDDb..',
    '....bDDDDDDDDDDDb...',
    '.....bbbbbbbbbbb....',
    '....................',
    '....................',
  ],
  // Flat Boxer-4 with top-mount intercooler (Subaru EJ207)
  boxer4: [
    '....................',
    '.....bbbbbbbbbb.....',
    '....bSSSSSSSSSSb....',
    '....bShShShShShb....',
    '....bSSSSSSSSSSb....',
    '.bbbbMMMMMMMMMMbbbb.',
    'bVVVbMBBBBBBBBMbVVVb',
    'bVhVbMBbbbbbbBMbVhVb',
    'bVVVbMBbGGGGbBMbVVVb',
    'bMMMbMBBBBBBBBMbMMMb',
    '.bbbbMMDDDDDDMMbbbb.',
    '....bDDDDDDDDDDb....',
    '.....bbbbbbbbbb.....',
    '....................',
    '....................',
    '....................',
  ],
  // Wide Porsche Flat-6 with central cooling fan (Mezger, M97)
  flat6: [
    '....................',
    '.......bbbbbb.......',
    '......bSSSSSSb......',
    '.....bSShSShSSb.....',
    '.bbbb.bSSSSSSb.bbbb.',
    'bVVVVbMMMMMMMMbVVVVb',
    'bVhhVbMBBBBBBMbVhhVb',
    'bVVVVbMBbGGbBMbVVVVb',
    'bMMMMbMBbGGbBMbMMMMb',
    '.bbbbMMBBBBBBMMbbbb.',
    '...bMMMDDDDDDMMMb...',
    '....bDDDDDDDDDDb....',
    '.....bbbbbbbbbb.....',
    '....................',
    '....................',
    '....................',
  ],
  // Iconic Wankel Rotary 2-Rotor (13B-REW)
  rotary: [
    '....................',
    '......bbbbbbbb......',
    '....bbMMMMMMMMbb....',
    '...bMMVVVVVVVVMMb...',
    '..bMMVVhbbbbhVVMMb..',
    '..bMVVhbGGGGbhVVMb..',
    '.bTTbVbGhhhhGbVbMMb.',
    '.bThbVbGhhhhGbVbMMb.',
    '.bTTbVbGhhhhGbVbMMb.',
    '..bMVVhbGGGGbhVVMb..',
    '..bMMVVhbbbbhVVMMb..',
    '...bMMVVVVVVVVMMb...',
    '....bbDDDDDDDDbb....',
    '......bbbbbbbb......',
    '....................',
    '....................',
  ],
  // Quad-Stack Le Mans 4-Rotor (Mazda 787B R26B)
  rotary4: [
    '....................',
    '...bbbbbbbbbbbbbb...',
    '..bSSSSSSSSSSSSSSb..',
    '..bSbbSbbSbbSbbSSb..',
    '.bVVVVVVVVVVVVVVVVb.',
    '.bVhVbVhVbVhVbVhVVb.',
    '.bMMMbMMMbMMMbMMMMb.',
    '.bGhhbGhhbGhhbGhhhB.',
    '.bGGGbGGGbGGGbGGGGB.',
    '.bVVVbVVVbVVVbVVVVb.',
    '..bMMBBBBBBBBBBMMb..',
    '...bDDDDDDDDDDDDb...',
    '....bDDDDDDDDDDb....',
    '.....bbbbbbbbbb.....',
    '....................',
    '....................',
  ],
  // V6 & V6 Twin-Turbo (VR38DETT, 690T, Stock V6)
  v6: [
    '....................',
    '..bbbbb......bbbbb..',
    '.bVVVVVb....bVVVVVb.',
    '.bVhhVVb.bb.bVVhhVb.',
    '..bVVVVbGGGGbVVVVb..',
    '.bTTbMMbGhhGbMMbTTb.',
    '.bThbMMbGGGGbMMbThb.',
    '..bbMMMBBBBBBMMMBb..',
    '...bMMMBbbbbBMMMb...',
    '...bMMMBbGGbBMMMb...',
    '...bMMMBBBBBBBBBb...',
    '....bMMDDDDDDMMb....',
    '.....bDDDDDDDDb.....',
    '......bbbbbbbb......',
    '....................',
    '....................',
  ],
  // V8 NA / Flat-Plane / Twin-Turbo (LS3, LS7, F136, F120A, S65, Coyote, Voodoo)
  v8: [
    '....................',
    '.bbbbbb......bbbbbb.',
    'bVVVVVVb.bb.bVVVVVVb',
    'bVhhVVVbGGGGbVVVhhVb',
    '.bVVVVVbGhhGbVVVVVb.',
    '.bMMMMMbGGGGbMMMMMb.',
    '..bTTbMBBBBBBMbTTb..',
    '..bThbMBbbbbBMbThb..',
    '...bbMMBbGGbBMMbb...',
    '...bMMMBBBBBBBMMb...',
    '....bMMDDDDDDMMb....',
    '.....bDDDDDDDDb.....',
    '......bbbbbbbb......',
    '....................',
    '....................',
    '....................',
  ],
  // Supercharged V8 with towering blower scoop (Hellcat HEMI, LT4, Stock V8 SC)
  v8_sc: [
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
  ],
  // Exotic V10 with 10 velocity stacks/plenum (LFA, Carrera GT, R8, S85)
  v10: [
    '....................',
    '..bbbbbbbbbbbbbbbb..',
    '.bVVVVbSSSSSSbVVVVb.',
    '.bVhhVbShShShbVhhVb.',
    '.bVVVVbSSSSSSbVVVVb.',
    '..bMMMbGGGGGGbMMMb..',
    '..bMMMbGhhhhGbMMMb..',
    '..bMMMBBBBBBBBMMMb..',
    '...bMMBbbbbbbBMMb...',
    '...bMMBbGGGGbBMMb...',
    '...bMMBBBBBBBBMMb...',
    '....bDDDDDDDDDDb....',
    '.....bDDDDDDDDb.....',
    '......bbbbbbbb......',
    '....................',
    '....................',
  ],
  // Exotic V12 (Ferrari F140, McLaren S70/2, Lambo L539, Pagani M120)
  v12: [
    '.bbbbbbbbbbbbbbbbbb.',
    'bVVVVVbSSSSSSbVVVVVb',
    'bVhhVVbShhhShbVVhhVb',
    'bVVVVVbSSSSSSbVVVVVb',
    '.bMMMMbGGGGGGbMMMMb.',
    '.bMMMMbGhhhhGbMMMMb.',
    '..bMMMBBBBBBBBMMMb..',
    '..bMMMBbbbbbbBMMMb..',
    '...bMMBbGGGGbBMMb...',
    '...bMMBBBBBBBBMMb...',
    '....bDDDDDDDDDDb....',
    '.....bDDDDDDDDb.....',
    '......bbbbbbbb......',
    '....................',
    '....................',
    '....................',
  ],
  // Hypercar Quad-Turbo W16 (Bugatti Chiron)
  w16: [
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
  ],
};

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
  hatch: [
    '................................................',
    '................................................',
    '........bbbbbbbbbbbbbbbb........................',
    '.......bggggggggggggggggbb......................',
    '......bgggGGGGGGGGGGGGggggbb....................',
    '......bgggGGGGGGGGGGGGggggggbbbbbb..............',
    '.....bHHHHHHHHHHHHHHHHHHHHHHHHHHHHbb............',
    '....bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb..........',
    '....bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb........',
    '....bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb........',
    '....bDDDDDbbbbbbDDDDDDDDDDDDDDbbbbbbDIIb........',
    '....bbDDDbwwwwwwbDDDDDDDDDDDDbwwwwwwbIIb........',
    '......bbbbwwAAwwbbbbbbbbbbbbbbwwAAwwbbbb........',
    '.........bwwAAwwb............bwwAAwwb...........',
    '..........bwwwwb..............bwwwwb............',
    '...........bbbb................bbbb.............',
    '................................................',
    '................................................',
  ],
  roadster: [
    '................................................',
    '................................................',
    '................................................',
    '................................................',
    '.............bbb.........bb.....................',
    '............bSSb........bGGb....................',
    '....bbbb....bSSb.......bGGb.....................',
    '..bbHHHHHHHHbbbbbbbbbbbbGGbbbbbbbbbbbbb.........',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb.......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb.....',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDbbbbbbDDDDIIb.....',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDbwwwwwwbDDDIIb.....',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbwwAAwwbbbbbb......',
    '.......bwwAAwwb..............bwwAAwwb...........',
    '........bwwwwb................bwwwwb............',
    '.........bbbb..................bbbb.............',
    '................................................',
    '................................................',
  ],
  drift: [
    '................................................',
    '..bbbbbbb.......................................',
    '...bb..bb.......................................',
    '...bb.........bbbbbbbbbbbbb.....................',
    '...bb.......bbgggggggggggggbb...................',
    '...bb.....bbggGGGGGGGGGGGGgggbb.................',
    '..bbbbbbbbbbggGGGGGGGGGGGGgggggbbbbbbbb.........',
    '.bHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbb.......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDDDbbbbbbDDDDIIb...',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDDDbwwwwwwbDDDIIb...',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbbbwwAAwwbbbbbbb...',
    '.......bwwAAwwb................bwwAAwwb.........',
    '........bwwwwb..................bwwwwb..........',
    '.........bbbb....................bbbb...........',
    '................................................',
    '................................................',
  ],
  wagon: [
    '................................................',
    '................................................',
    '....bbbbbbbbbbbbbbbbbbbbbbbb....................',
    '...bggggggggggggggggggggggggbb..................',
    '...bggGGGGGGggGGGGGGggGGGGggggbb................',
    '...bggGGGGGGggGGGGGGggGGGGggggggbbbbbbb.........',
    '..bHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHbb.......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDDDbbbbbbDDDDIIb...',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDDDbwwwwwwbDDDIIb...',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbbbwwAAwwbbbbbb....',
    '.......bwwAAwwb................bwwAAwwb.........',
    '........bwwwwb..................bwwwwb..........',
    '.........bbbb....................bbbb...........',
    '................................................',
    '................................................',
  ],
  truck: [
    '................................................',
    '................................................',
    '..................bbbbbbbbbbb...................',
    '.................bgggggggggggbb.................',
    '................bggGGGGGGGGggggbb...............',
    '................bggGGGGGGGGggggggbbbbbb.........',
    '..bbbbbbbbbbbbbbbHHHHHHHHHHHHHHHHHHHHHHbb.......',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbb.....',
    '.bRRBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWb...',
    '.bDDDDDDbbbbbbDDDDDDDDDDDDDDDDDDbbbbbbDDDDIIb...',
    '.bbDDDDbwwwwwwbDDDDDDDDDDDDDDDDbwwwwwwbDDDIIb...',
    '...bbbbbwwAAwwbbbbbbbbbbbbbbbbbbwwAAwwbbbbbb....',
    '.......bwwAAwwb................bwwAAwwb.........',
    '........bwwwwb..................bwwwwb..........',
    '.........bbbb....................bbbb...........',
    '................................................',
    '................................................',
  ],
};

// ==================== ENGINE ARCHITECTURE & SIGNATURE PALETTE ====================

/**
 * Determine the exact pixel-art grid layout and manufacturer signature palette
 * for any of the 52 engines in data/parts.json.
 */
export function getEngineVisualProfile(engineDef) {
  const name = (engineDef?.name || '').toLowerCase();
  const type = (engineDef?.type || '').toLowerCase();
  const cyl = Number(engineDef?.cylinders) || 4;

  // 1. Pick exact architecture grid
  let layout = 'i4';
  if (type.includes('w16') || cyl >= 16) layout = 'w16';
  else if (type.includes('4-rotor') || name.includes('787b') || name.includes('r26b')) layout = 'rotary4';
  else if (type.includes('rotary') || name.includes('13b')) layout = 'rotary';
  else if (type.includes('v12') || cyl === 12) layout = 'v12';
  else if (type.includes('v10') || cyl === 10) layout = 'v10';
  else if (type.includes('supercharged') || name.includes('supercharged') || name.includes('hellcat') || name.includes('lt4')) layout = 'v8_sc';
  else if (type.includes('v8') || cyl === 8) layout = 'v8';
  else if (type.includes('flat-6')) layout = 'flat6';
  else if (type.includes('boxer')) layout = 'boxer4';
  else if (type.includes('v6')) layout = 'v6';
  else if (type.includes('i6')) layout = 'i6';
  else if (type.includes('i5')) layout = 'i5';
  else if (type.includes('i3')) layout = 'i3';
  else if (type.includes('turbo') || name.includes('turbo') || name.includes('4g63') || name.includes('3s-gte') || name.includes('sr20')) layout = 'i4_turbo';

  // 2. Pick signature manufacturer color scheme
  let valve = '#dc2626';    // V: valve cover / main accent
  let highlight = '#f87171'; // h: specular highlight
  let turbo = '#94a3b8';    // T: turbo / blower housing
  let plenum = '#cbd5e1';   // G / S: intake manifold / supercharger
  let block = '#475569';    // B: engine block

  if (name.includes('ferrari')) {
    valve = '#dc2626'; highlight = '#fca5a5'; plenum = '#e2e8f0'; turbo = '#ef4444';
  } else if (name.includes('lamborghini') || name.includes('mclaren') || name.includes('pagani')) {
    valve = '#facc15'; highlight = '#fef08a'; plenum = '#eab308'; block = '#334155'; turbo = '#f59e0b';
  } else if (name.includes('bugatti')) {
    valve = '#06b6d4'; highlight = '#67e8f9'; plenum = '#38bdf8'; turbo = '#facc15'; block = '#1e293b';
  } else if (name.includes('dodge') || name.includes('hellcat') || name.includes('hemi')) {
    valve = '#f97316'; highlight = '#fdba74'; block = '#ea580c'; plenum = '#e2e8f0';
  } else if (name.includes('ford') && name.includes('barra')) {
    valve = '#10b981'; highlight = '#6ee7b7'; turbo = '#38bdf8';
  } else if (name.includes('ford') || name.includes('mustang') || name.includes('coyote') || name.includes('voodoo')) {
    valve = '#2563eb'; highlight = '#60a5fa'; plenum = '#cbd5e1';
  } else if (name.includes('chevrolet') || name.includes('corvette') || name.includes('ls3') || name.includes('ls7') || name.includes('lt4')) {
    valve = '#ef4444'; highlight = '#fca5a5'; plenum = '#94a3b8';
  } else if (name.includes('honda') || name.includes('k20') || name.includes('b16') || name.includes('f20')) {
    valve = '#dc2626'; highlight = '#fecaca'; plenum = '#e2e8f0';
  } else if (name.includes('nissan') || name.includes('skyline') || name.includes('gt-r') || name.includes('rb2') || name.includes('sr20')) {
    valve = '#b91c1c'; highlight = '#f87171'; plenum = '#64748b'; turbo = '#38bdf8';
  } else if (name.includes('toyota') || name.includes('2jz') || name.includes('supra')) {
    valve = '#94a3b8'; highlight = '#f8fafc'; plenum = '#cbd5e1'; turbo = '#ef4444';
  } else if (name.includes('subaru') || name.includes('ej207')) {
    valve = '#dc2626'; highlight = '#f87171'; plenum = '#e2e8f0'; block = '#1d4ed8';
  } else if (name.includes('porsche')) {
    valve = '#eab308'; highlight = '#fef08a'; plenum = '#cbd5e1';
  } else if (name.includes('bmw')) {
    valve = '#0284c7'; highlight = '#38bdf8'; plenum = '#cbd5e1'; turbo = '#60a5fa';
  } else if (name.includes('mercedes') || name.includes('amg')) {
    valve = '#64748b'; highlight = '#e2e8f0'; plenum = '#f59e0b';
  } else if (name.includes('audi')) {
    valve = '#dc2626'; highlight = '#f87171'; plenum = '#94a3b8'; turbo = '#f59e0b';
  } else if (name.includes('lexus') || name.includes('lfa')) {
    valve = '#f59e0b'; highlight = '#fde68a'; plenum = '#e2e8f0';
  } else if (name.includes('mazda') || name.includes('787b') || name.includes('13b')) {
    valve = '#f97316'; highlight = '#fdba74'; plenum = '#22c55e'; turbo = '#ef4444';
  } else if (name.includes('mitsubishi') || name.includes('4g63')) {
    valve = '#dc2626'; highlight = '#f87171'; turbo = '#f59e0b';
  } else if (name.includes('alfa')) {
    valve = '#b91c1c'; highlight = '#fca5a5'; turbo = '#e2e8f0';
  }

  return {
    layout,
    palette: {
      b: '#090d16',
      V: valve,
      h: highlight,
      M: '#94a3b8',
      s: '#cbd5e1',
      S: '#e2e8f0',
      R: '#ef4444',
      P: '#334155',
      B: block,
      G: plenum,
      C: '#334155',
      T: turbo,
      D: '#1e293b',
    },
  };
}

// ==================== CLASSIFICATION HELPERS ====================

export function getCarStyleForId(carId) {
  const id = Number(carId) || 1;
  const map = {
    1: 'hatch',     // Speedster
    2: 'roadster',  // Roadster
    3: 'muscle',    // Muscle
    4: 'drift',     // Slick Street
    5: 'jdm',       // Ninja
    6: 'coupe',     // Mako
    7: 'drift',     // Speed Demon
    8: 'truck',     // Thunder
    9: 'wagon',     // Lightning
    10: 'supercar', // Phantom
    11: 'supercar', // Eclipse
    12: 'jdm',      // Apex GTR
    13: 'muscle',   // Hellhound Dragster
    14: 'supercar', // Valkyrie Carbon
    15: 'promod',   // Nova Top-Fuel
    16: 'hatch',    // Civic EK9 Type R
    17: 'drift',    // 240SX S13 Rocket
    18: 'jdm',      // RX-7 FD3S Spirit
    19: 'coupe',    // M3 E46 GTR
    20: 'wagon',    // RS6 Avant Drag
    21: 'muscle',   // Challenger Hellcat
    22: 'supercar', // Corvette C8 Z06
    23: 'supercar', // 911 GT2 RS Club
    24: 'supercar', // Huracan Twin-Turbo
    25: 'promod',   // NHRA Top-Fuel Rail
  };
  return map[id] || 'coupe';
}

export function getEngineSpriteKey(engineDef) {
  if (engineDef && engineDef.id !== undefined) {
    return `px_eng_${engineDef.id}`;
  }
  const cyl = Number(engineDef?.cylinders) || 4;
  if (cyl >= 12) return 'px_engine_w16';
  if (cyl >= 8) return 'px_engine_v8';
  if (cyl >= 6) return 'px_engine_v6';
  return 'px_engine_i4';
}

export function getCrateEngineSpriteKey(engineDef) {
  return engineDef && engineDef.id !== undefined ? `px_crate_eng_${engineDef.id}` : 'px_crate_street';
}

export function getTurboSpriteKey(turboDef) {
  const tier = Math.max(1, Math.min(6, Number(turboDef?.tier || turboDef?.id) || 1));
  return `px_turbo_${tier}`;
}

/**
 * Create (or retrieve cached) crisp pixel-art sprite for any specific engine from parts.json.
 */
export function createPixelEngineTexture(scene, engineDef, pixelScale = 3) {
  if (!scene?.textures || !engineDef) return 'px_engine_i4';
  const key = getEngineSpriteKey(engineDef);
  if (scene.textures.exists(key)) return key;

  const { layout, palette } = getEngineVisualProfile(engineDef);
  const grid = ENGINE_GRIDS[layout] || ENGINE_GRIDS.i4;
  return renderPixelGrid(scene, key, grid, palette, pixelScale);
}

/**
 * Create (or retrieve cached) crisp pixel-art CRATE ENGINE sprite:
 * the specific engine sitting inside an open wooden/metal shipping pallet with rarity trim!
 */
export function createPixelCrateEngineTexture(scene, engineDef, rarityColor = '#f59e0b', pixelScale = 3) {
  if (!scene?.textures || !engineDef) return 'px_crate_street';
  const key = getCrateEngineSpriteKey(engineDef);
  if (scene.textures.exists(key)) return key;

  const { layout, palette } = getEngineVisualProfile(engineDef);
  const grid = ENGINE_GRIDS[layout] || ENGINE_GRIDS.i4;
  const rows = grid.length; // 16
  const cols = grid[0].length; // 20
  const padX = 2;
  const padTop = 1;
  const palletH = 5;
  const totalW = (cols + padX * 2) * pixelScale;
  const totalH = (rows + padTop + palletH) * pixelScale;

  const canvasTex = scene.textures.createCanvas(key, totalW, totalH);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  // Back wooden crate frame rails
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, totalH - (palletH + 6) * pixelScale, totalW, (palletH + 6) * pixelScale);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(pixelScale, totalH - (palletH + 5) * pixelScale, totalW - pixelScale * 2, 4 * pixelScale);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(pixelScale, totalH - (palletH + 4) * pixelScale, totalW - pixelScale * 2, 2 * pixelScale);

  // Draw the engine pixels centered on the crate pallet
  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const fill = palette[ch];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect((x + padX) * pixelScale, (y + padTop) * pixelScale, pixelScale, pixelScale);
    }
  }

  // Front wooden shipping pallet base + iron brackets + rarity stencil stripe
  const baseY = (rows + padTop - 1) * pixelScale;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, baseY, totalW, (palletH + 1) * pixelScale);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(pixelScale, baseY + pixelScale, totalW - pixelScale * 2, 4 * pixelScale);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(pixelScale, baseY + pixelScale, totalW - pixelScale * 2, pixelScale);
  // Forklift cutouts on bottom pallet
  ctx.fillStyle = '#090d16';
  ctx.fillRect(5 * pixelScale, baseY + 3 * pixelScale, 5 * pixelScale, 2 * pixelScale);
  ctx.fillRect(totalW - 10 * pixelScale, baseY + 3 * pixelScale, 5 * pixelScale, 2 * pixelScale);
  // Rarity-colored metal corner brackets & shipping strap
  ctx.fillStyle = rarityColor;
  ctx.fillRect(pixelScale, baseY + pixelScale, 2 * pixelScale, 3 * pixelScale);
  ctx.fillRect(totalW - 3 * pixelScale, baseY + pixelScale, 2 * pixelScale, 3 * pixelScale);
  ctx.fillRect(Math.floor(totalW / 2) - 2 * pixelScale, baseY + 2 * pixelScale, 4 * pixelScale, pixelScale);

  canvasTex.refresh();
  if (canvasTex.setFilter && typeof Phaser !== 'undefined' && Phaser.Textures?.FilterMode) {
    canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return key;
}

/**
 * Register all shared pixel-art sprites + every engine in partsData (standalone & crate engine).
 */
export function registerCorePixelArt(scene, partsData = null) {
  if (!scene?.textures) return;

  // 1. Closed Mystery Crates (16x16 @ 4x = 64x64)
  renderPixelGrid(scene, 'px_crate_street', CRATE_GRID, {
    b: '#1e1b18', C: '#64748b', c: '#475569', w: '#b45309', D: '#78350f', l: '#d97706', S: '#f59e0b', d: '#0f172a'
  }, 4);
  renderPixelGrid(scene, 'px_crate_pro', CRATE_GRID, {
    b: '#0f172a', C: '#facc15', c: '#ca8a04', w: '#334155', D: '#1e293b', l: '#475569', S: '#facc15', d: '#020617'
  }, 4);
  renderPixelGrid(scene, 'px_crate_hyper', CRATE_GRID, {
    b: '#020617', C: '#38bdf8', c: '#0284c7', w: '#1e1b4b', D: '#0f172a', l: '#312e81', S: '#38bdf8', d: '#000000'
  }, 4);

  // 2. Fallback generic engine sprites
  renderPixelGrid(scene, 'px_engine_i4', ENGINE_GRIDS.i4, getEngineVisualProfile({ name: 'Honda K20A', type: 'I4', cylinders: 4 }).palette, 3);
  renderPixelGrid(scene, 'px_engine_v6', ENGINE_GRIDS.v6, getEngineVisualProfile({ name: 'Nissan V6', type: 'V6', cylinders: 6 }).palette, 3);
  renderPixelGrid(scene, 'px_engine_v8', ENGINE_GRIDS.v8_sc, getEngineVisualProfile({ name: 'Dodge Hellcat', type: 'V8-Supercharged', cylinders: 8 }).palette, 3);
  renderPixelGrid(scene, 'px_engine_w16', ENGINE_GRIDS.w16, getEngineVisualProfile({ name: 'Bugatti W16', type: 'W16', cylinders: 16 }).palette, 3);

  // 3. Register EVERY engine in parts.json as both standalone pixel art and Crate Engine!
  const engines = partsData?.engines || scene.registry?.get('parts')?.engines || [];
  for (const eng of engines) {
    createPixelEngineTexture(scene, eng, 3);
    const rarityColor = eng.power >= 650 || eng.price >= 48000
      ? '#facc15'
      : eng.power >= 450 || eng.price >= 26000
        ? '#a855f7'
        : eng.power >= 300 || eng.price >= 12000
          ? '#38bdf8'
          : '#94a3b8';
    createPixelCrateEngineTexture(scene, eng, rarityColor, 3);
  }

  // 4. Turbos T1-T6 (16x16 @ 3x = 48x48)
  const turboThemes = [
    { H: '#94a3b8', h: '#e2e8f0', C: '#475569' },
    { H: '#38bdf8', h: '#bae6fd', C: '#0369a1' },
    { H: '#f59e0b', h: '#fde68a', C: '#b45309' },
    { H: '#ef4444', h: '#fecaca', C: '#991b1b' },
    { H: '#a855f7', h: '#e9d5ff', C: '#6b21a8' },
    { H: '#06b6d4', h: '#cffafe', C: '#155e75' },
  ];
  turboThemes.forEach((th, idx) => {
    renderPixelGrid(scene, `px_turbo_${idx + 1}`, TURBO_GRID, {
      b: '#0f172a', H: th.H, h: th.h, C: th.C, w: '#f8fafc'
    }, 3);
  });

  // 5. Part & Reward Icons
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

function applySpoilerOverlay(baseGrid, spoilerId) {
  if (!spoilerId || spoilerId === 'none') return baseGrid;
  const rows = baseGrid.map((r) => r.split(''));
  const put = (x, y, ch) => {
    if (y >= 0 && y < rows.length && x >= 0 && x < rows[y].length) {
      rows[y][x] = ch;
    }
  };

  if (spoilerId === 'lip') {
    // Low street ducktail lip at rear decklid
    for (let x = 2; x <= 6; x++) put(x, 6, 'b');
    for (let x = 3; x <= 6; x++) put(x, 7, 'H');
  } else if (spoilerId === 'gt') {
    // Mid-height Carbon GT Wing with uprights
    for (let x = 1; x <= 8; x++) put(x, 3, 'b');
    for (let x = 2; x <= 7; x++) put(x, 4, 'S');
    put(4, 5, 'b'); put(4, 6, 'b');
    put(6, 5, 'b'); put(6, 6, 'b');
  } else if (spoilerId === 'bigwang') {
    // Tall Time-Attack Chassis-Mount Big Wang
    for (let x = 0; x <= 9; x++) put(x, 1, 'b');
    for (let x = 1; x <= 8; x++) put(x, 2, 'P');
    put(0, 2, 'b'); put(9, 2, 'b');
    for (let y = 3; y <= 6; y++) { put(3, y, 'b'); put(6, y, 'b'); }
  } else if (spoilerId === 'drag') {
    // Extended Pro-Mod Drag Wing + spill plates
    for (let x = 0; x <= 10; x++) put(x, 4, 'b');
    for (let x = 1; x <= 9; x++) put(x, 5, 'I');
    put(0, 5, 'b'); put(0, 6, 'b');
    put(1, 6, 'b'); put(5, 6, 'b'); put(8, 6, 'b');
  }
  return rows.map((r) => r.join(''));
}

/**
 * Create (or retrieve cached) crisp pixel-art car sprite texture for a given silhouette, paint, wheels, and spoiler.
 */
export function createPixelCarTexture(scene, style, bodyColor, pixelScale = 2, wheelColor = '#94a3b8', spoilerId = 'none') {
  const safeStyle = CAR_GRIDS[style] ? style : 'coupe';
  const hex = parseColorToHex(bodyColor, 0xd97706);
  const wheelTag = String(wheelColor || '#94a3b8').replace('#', '');
  const spTag = spoilerId || 'none';
  const key = `px_car_${safeStyle}_${hex.toString(16).padStart(6, '0')}_w${wheelTag}_sp${spTag}_s${pixelScale}`;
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
    A: wheelColor || '#94a3b8',
  };

  const grid = applySpoilerOverlay(CAR_GRIDS[safeStyle], spTag);
  return renderPixelGrid(scene, key, grid, palette, pixelScale);
}
