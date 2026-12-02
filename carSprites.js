// carSprites.js
// High-detail, model-accurate side-profile car renderer for Street Racing: Drag.
// Renders 25 distinct, immediately recognizable automotive silhouettes (facing RIGHT)
// on a crisp 96x36 base coordinate grid scaled cleanly by pixelScale / 2.

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function shadeHex(hex, factor) {
  const r = clampByte(((hex >> 16) & 0xff) * factor);
  const g = clampByte(((hex >> 8) & 0xff) * factor);
  const b = clampByte((hex & 0xff) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function blendHex(hex, targetHex, amount) {
  const r1 = (hex >> 16) & 0xff;
  const g1 = (hex >> 8) & 0xff;
  const b1 = hex & 0xff;
  const r2 = (targetHex >> 16) & 0xff;
  const g2 = (targetHex >> 8) & 0xff;
  const b2 = targetHex & 0xff;
  const r = clampByte(r1 + (r2 - r1) * amount);
  const g = clampByte(g1 + (g2 - g1) * amount);
  const b = clampByte(b1 + (b2 - b1) * amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const CAR_STYLE_KEYS = [
  'coupe',
  'hatch',
  'roadster',
  'muscle',
  'drag_muscle',
  'jdm',
  'drift',
  'wagon',
  'truck',
  'supercar',
  'hypercar',
  'promod',
  'ek9',
  's13',
  'rx7',
  'e46',
  'rs6',
  'gtr',
  'hellcat',
  'c8z06',
  'porsche911',
  'huracan',
  'valkyrie',
  'topfuel',
  'armored_van',
];

function makePalette(hex, wheelColor) {
  return {
    outline: '#070b14',
    hi: blendHex(hex, 0xffffff, 0.34),
    body: shadeHex(hex, 1.0),
    mid: shadeHex(hex, 0.82),
    dark: shadeHex(hex, 0.58),
    deep: shadeHex(hex, 0.36),
    glassTop: '#0f172a',
    glassBot: '#1e3a5f',
    glassSheen: '#7dd3fc',
    trim: '#111827',
    carbon: '#1f2937',
    chrome: '#e2e8f0',
    steel: '#94a3b8',
    headlight: '#fef9c3',
    led: '#e0f2fe',
    amber: '#f59e0b',
    tail: '#ef4444',
    tailBright: '#fca5a5',
    wheel: wheelColor || '#94a3b8',
    tire: '#111318',
    tireSide: '#27272a',
  };
}

function tracePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

function drawBodyShell(ctx, pts, p, topY = 9, botY = 29, beltY = 18.5) {
  // Multi-tone automotive paint gradient
  const grad = ctx.createLinearGradient(0, topY, 0, botY);
  grad.addColorStop(0.0, p.hi);
  grad.addColorStop(0.32, p.body);
  grad.addColorStop(0.68, p.mid);
  grad.addColorStop(1.0, p.dark);

  tracePoly(ctx, pts);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle horizontal metallic shoulder highlight + lower rocker shade clipped to body
  ctx.save();
  tracePoly(ctx, pts);
  ctx.clip();

  ctx.fillStyle = p.hi;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, beltY - 1.5, 96, 1.6);

  ctx.fillStyle = p.deep;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, botY - 3.0, 96, 4.5);

  ctx.globalAlpha = 1;
  ctx.restore();

  // Crisp pixel-art dark outline
  tracePoly(ctx, pts);
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawGlass(ctx, pts, p, pillars = []) {
  const ys = pts.map((pt) => pt[1]);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const g = ctx.createLinearGradient(0, minY, 0, maxY);
  g.addColorStop(0, p.glassTop);
  g.addColorStop(0.55, p.glassBot);
  g.addColorStop(1, '#0b192c');

  tracePoly(ctx, pts);
  ctx.fillStyle = g;
  ctx.fill();

  // Diagonal glass reflection streaks clipped inside greenhouse
  ctx.save();
  tracePoly(ctx, pts);
  ctx.clip();
  ctx.fillStyle = p.glassSheen;
  ctx.globalAlpha = 0.28;
  const xs = pts.map((pt) => pt[0]);
  const midX = (Math.min(...xs) + Math.max(...xs)) * 0.5;
  ctx.beginPath();
  ctx.moveTo(midX - 5, minY - 1);
  ctx.lineTo(midX + 1, minY - 1);
  ctx.lineTo(midX - 7, maxY + 1);
  ctx.lineTo(midX - 11, maxY + 1);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(midX + 6, minY - 1);
  ctx.lineTo(midX + 9, minY - 1);
  ctx.lineTo(midX + 2, maxY + 1);
  ctx.lineTo(midX - 1, maxY + 1);
  ctx.closePath();
  ctx.fill();

  // Pillars (B-pillar, C-pillar dividers)
  ctx.globalAlpha = 1;
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 1.6;
  pillars.forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  tracePoly(ctx, pts);
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

function drawWheel(ctx, cx, cy, r, p, opts = {}) {
  const {
    caliper = '#ef4444',
    rimRatio = 0.62,
    spokes = 5,
    dragSlick = false,
    wideArch = false,
  } = opts;

  // Dark wheel arch recess
  ctx.beginPath();
  ctx.arc(cx, cy, r + (wideArch ? 2.1 : 1.5), Math.PI * 0.95, Math.PI * 2.05);
  ctx.fillStyle = p.outline;
  ctx.fill();

  if (wideArch) {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.3, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Outer tire
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = p.tire;
  ctx.fill();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Tire sidewall ring (thicker on drag slicks)
  const rimR = Math.max(2.1, r * (dragSlick ? 0.44 : rimRatio));
  ctx.beginPath();
  ctx.arc(cx, cy, (r + rimR) * 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = dragSlick ? '#3f3f46' : p.tireSide;
  ctx.lineWidth = dragSlick ? 1.4 : 0.9;
  ctx.stroke();

  // Inner brake barrel & rotor
  ctx.beginPath();
  ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  if (rimR >= 3.2 && caliper) {
    // Disc rotor
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();
    // Brake caliper accent
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.72, -0.55, 0.55);
    ctx.strokeStyle = caliper;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Rim outer lip
  ctx.beginPath();
  ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
  ctx.strokeStyle = p.wheel;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Wheel spokes
  ctx.strokeStyle = p.wheel;
  ctx.lineWidth = dragSlick ? 1.0 : 1.1;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (rimR - 0.5), cy + Math.sin(a) * (rimR - 0.5));
    ctx.stroke();
  }

  // Center hubcap
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1.0, rimR * 0.28), 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
}

function drawFactoryWing(ctx, x1, y1, x2, y2, struts, color, outline) {
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  struts.forEach(([sx, sy1, sy2]) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy1);
    ctx.lineTo(sx, sy2);
    ctx.stroke();
  });
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.9;
  struts.forEach(([sx, sy1, sy2]) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy1);
    ctx.lineTo(sx, sy2);
    ctx.stroke();
  });
  ctx.fillStyle = color;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2, y2 + 2.4);
  ctx.lineTo(x1 - 1, y1 + 2.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crisp top specular edge so carbon wings stay razor-visible on dark night tracks & garage cards
  ctx.strokeStyle = color === '#1f2937' ? '#94a3b8' : '#f8fafc';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(x1 + 0.5, y1 + 0.5);
  ctx.lineTo(x2 - 0.5, y2 + 0.5);
  ctx.stroke();
}

function drawDoorSeam(ctx, x1, yTop, x2, yBot, p, handleX = null, handleY = null) {
  ctx.strokeStyle = p.deep;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(x1, yTop);
  ctx.lineTo(x1 - 1, yBot);
  ctx.moveTo(x2, yTop);
  ctx.lineTo(x2, yBot);
  ctx.stroke();
  if (handleX !== null && handleY !== null) {
    ctx.fillStyle = p.outline;
    ctx.fillRect(handleX, handleY, 3.2, 1.2);
  }
}

function drawAftermarketSpoiler(ctx, spoilerId, anchor, p) {
  if (!spoilerId || spoilerId === 'none' || !anchor) return;
  const { x, y } = anchor;

  if (spoilerId === 'lip') {
    ctx.fillStyle = p.hi;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 2.5);
    ctx.lineTo(x + 4, y + 0.5);
    ctx.lineTo(x + 2, y + 2.0);
    ctx.lineTo(x - 4.5, y - 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spoilerId === 'gt') {
    drawFactoryWing(ctx, x - 6, y - 6.5, x + 5, y - 5.5, [[x - 1, y - 5.5, y + 1], [x + 2, y - 5.2, y + 1]], '#cbd5e1', p.outline);
  } else if (spoilerId === 'bigwang') {
    // Tall chassis-mounted Time Attack Big Wang with side endplates
    drawFactoryWing(ctx, x - 9, y - 10.5, x + 5, y - 9.2, [[x - 2, y - 9.5, y + 1.5], [x + 2, y - 9.0, y + 1.5]], '#f97316', p.outline);
    ctx.fillStyle = p.outline;
    ctx.fillRect(x - 10, y - 12.2, 2.2, 4.8);
    ctx.fillRect(x + 4.2, y - 10.8, 2.0, 4.0);
  } else if (spoilerId === 'drag') {
    // Extended Pro-Mod flat drag wing + spill plates
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 3.5);
    ctx.lineTo(x + 4, y - 1.2);
    ctx.lineTo(x + 4, y + 0.8);
    ctx.lineTo(x - 11, y - 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side spill plate
    ctx.fillStyle = p.carbon;
    ctx.fillRect(x - 11.5, y - 4.5, 4.5, 4.5);
    ctx.strokeRect(x - 11.5, y - 4.5, 4.5, 4.5);
  }
}

// ==================== 25 MODEL-ACCURATE CAR RENDERERS ====================

const CAR_RENDERERS = {
  // 1. DODGE CHALLENGER HELLCAT WIDEBODY (ID 21)
  hellcat(ctx, p) {
    // Authentic modern Dodge Challenger SRT Hellcat Widebody:
    // Thick tall slab-sided muscle body, slight rear hip kick-up, thick C-pillar,
    // long flat power-bulge hood with snorkel scoop, forward-canted menacing brow nose & chin splitter
    drawBodyShell(ctx, [
      [7.5, 27.2], [7.0, 19.2], [8.5, 15.6], [22, 15.2], [31, 9.6], [54, 9.5],
      [64.5, 15.4], [69.5, 14.3], [79.5, 14.6], [90.5, 16.5], [89.0, 21.6],
      [90.8, 24.0], [90.2, 27.6], [84, 29.0], [11.5, 29.0],
    ], p, 9.5, 29.0, 16.8);

    // Classic Challenger narrow side greenhouse with thick iconic C-pillar
    drawGlass(ctx, [
      [27.5, 15.0], [32.8, 10.8], [53.0, 10.7], [61.8, 15.4],
    ], p, [[45.5, 10.7, 45.0, 15.3]]);

    // Functional Hellcat hood snorkel scoop + widebody black rocker skirt & front splitter
    ctx.fillStyle = p.trim;
    ctx.fillRect(72.0, 14.8, 6.8, 1.5);
    ctx.fillStyle = p.outline;
    ctx.fillRect(30, 27.8, 36, 1.5); // black widebody side skirt
    ctx.fillRect(83.5, 27.6, 8.8, 1.8); // front Hellcat chin splitter

    // Forward-canted recessed dark Challenger grille brow + glowing quad-headlight eyes
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(86.2, 17.0);
    ctx.lineTo(90.2, 17.0);
    ctx.lineTo(89.0, 21.8);
    ctx.lineTo(85.8, 21.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.headlight;
    ctx.beginPath();
    ctx.arc(88.2, 19.3, 1.45, 0, Math.PI * 2);
    ctx.fill();
    // Yellow front splitter guard accent (iconic Dodge street detail!)
    ctx.fillStyle = '#facc15';
    ctx.fillRect(88.2, 27.6, 3.8, 1.3);

    // Flush matte-black Hellcat rear decklid lip spoiler + Dodge racetrack rear taillight
    ctx.fillStyle = p.trim;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    ctx.fillRect(6.8, 14.3, 8.2, 2.0);
    ctx.strokeRect(6.8, 14.3, 8.2, 2.0);

    ctx.fillStyle = p.trim;
    ctx.fillRect(7.4, 17.5, 4.2, 3.4);
    ctx.fillStyle = p.tail;
    ctx.fillRect(7.8, 18.0, 3.2, 2.4);

    // Subtle Dodge side body crease, door seam & silver Hellcat fender badge
    ctx.strokeStyle = p.hi;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(11, 19.6);
    ctx.lineTo(29, 19.6);
    ctx.lineTo(35, 21.0);
    ctx.lineTo(85, 21.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawDoorSeam(ctx, 36.5, 15.8, 60.5, 27.2, p, 39.5, 17.6);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(64.5, 18.6, 2.6, 1.6);

    // Chunky Hellcat SRT widebody wheels + Red Brembo calipers
    drawWheel(ctx, 22.5, 26.2, 6.8, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    drawWheel(ctx, 73.5, 26.2, 6.8, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    return { x: 10.5, y: 14.8 };
  },

  // 2. PORSCHE 911 GT2 RS CLUB (ID 23)
  porsche911(ctx, p) {
    // Unmistakable Porsche 911 GT2 RS silhouette drawn with true smooth curves:
    // Rounded teardrop roof peaking over the driver and sweeping continuously down to the tail,
    // low dipping front hood, raised rounded frog-eye front fenders & wide rear haunches!
    const trace911Body = () => {
      ctx.beginPath();
      ctx.moveTo(9.0, 27.2);
      ctx.quadraticCurveTo(7.0, 22.0, 10.0, 17.4); // rounded rear bumper & tail
      ctx.quadraticCurveTo(22.0, 13.8, 34.5, 10.2); // iconic continuous 911 fastback slope!
      ctx.quadraticCurveTo(44.5, 8.2, 54.0, 10.2); // rounded teardrop roof arch
      ctx.lineTo(64.5, 15.8); // windshield base
      ctx.quadraticCurveTo(74.5, 16.4, 83.5, 18.6); // sloping 911 hood & front fender brow
      ctx.quadraticCurveTo(90.5, 20.6, 91.0, 24.4); // rounded Porsche front nose
      ctx.lineTo(90.2, 27.8);
      ctx.lineTo(84.0, 29.0);
      ctx.lineTo(12.5, 29.0);
      ctx.closePath();
    };

    const grad = ctx.createLinearGradient(0, 8.5, 0, 29.0);
    grad.addColorStop(0.0, p.hi);
    grad.addColorStop(0.32, p.body);
    grad.addColorStop(0.68, p.mid);
    grad.addColorStop(1.0, p.dark);
    trace911Body();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    trace911Body();
    ctx.clip();
    ctx.fillStyle = p.hi;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 17.2, 96, 1.5);
    ctx.fillStyle = p.deep;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 26.2, 96, 4.0);
    ctx.globalAlpha = 1;
    ctx.restore();

    trace911Body();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Iconic curved teardrop 911 side window (smooth rounded rear quarter taper!)
    const trace911Glass = () => {
      ctx.beginPath();
      ctx.moveTo(27.0, 15.2);
      ctx.quadraticCurveTo(36.0, 10.2, 46.5, 9.9);
      ctx.quadraticCurveTo(53.5, 10.1, 61.5, 15.8);
      ctx.lineTo(27.0, 15.6);
      ctx.closePath();
    };
    const gg = ctx.createLinearGradient(0, 9.8, 0, 16.0);
    gg.addColorStop(0, p.glassTop);
    gg.addColorStop(0.6, p.glassBot);
    gg.addColorStop(1, '#0b192c');
    trace911Glass();
    ctx.fillStyle = gg;
    ctx.fill();
    ctx.save();
    trace911Glass();
    ctx.clip();
    ctx.fillStyle = p.glassSheen;
    ctx.globalAlpha = 0.30;
    ctx.beginPath();
    ctx.moveTo(41, 9); ctx.lineTo(47, 9); ctx.lineTo(39, 17); ctx.lineTo(35, 17);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(41.5, 9.8);
    ctx.lineTo(41.0, 15.8);
    ctx.stroke();
    ctx.restore();
    trace911Glass();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // GT2 RS rear-quarter NACA side air intake ahead of rear wheel
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(27.5, 20.0);
    ctx.lineTo(35.0, 19.6);
    ctx.lineTo(33.5, 25.4);
    ctx.lineTo(28.0, 25.0);
    ctx.closePath();
    ctx.fill();

    // Front fender Weissach carbon louvers + unmistakable oval frog-eye Porsche headlight!
    ctx.fillStyle = p.trim;
    ctx.fillRect(72.5, 17.2, 4.8, 1.4);
    ctx.fillStyle = p.headlight;
    ctx.beginPath();
    ctx.ellipse(83.8, 19.8, 3.6, 2.0, 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Front GT2 carbon splitter + slim continuous red Porsche LED taillight strip + rear diffuser
    ctx.fillStyle = p.outline;
    ctx.fillRect(83.5, 27.6, 8.6, 1.6);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.4, 18.8, 5.2, 1.8);
    ctx.fillStyle = p.trim;
    ctx.fillRect(8.0, 25.5, 6.5, 3.2);

    // Tall swan-neck GT2 RS carbon rear wing with crisp endplates
    drawFactoryWing(ctx, 4.0, 9.0, 17.5, 10.2, [[10.0, 10.0, 17.2], [14.2, 10.4, 16.5]], p.carbon, p.outline);
    ctx.fillStyle = p.carbon;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    ctx.fillRect(3.6, 8.0, 2.4, 4.6);
    ctx.strokeRect(3.6, 8.0, 2.4, 4.6);

    drawDoorSeam(ctx, 37.5, 16.2, 60.5, 27.0, p, 40.5, 18.0);

    // Center-lock GT2 RS race wheels + iconic Porsche yellow PCCB brake calipers
    drawWheel(ctx, 22.0, 26.2, 6.9, p, { caliper: '#facc15', spokes: 6, wideArch: true });
    drawWheel(ctx, 74.0, 26.4, 6.7, p, { caliper: '#facc15', spokes: 6, wideArch: true });
    return { x: 11, y: 16.0 };
  },

  // 3. LAMBORGHINI HURACAN TWIN-TURBO (ID 24)
  huracan(ctx, p) {
    // Razor-sharp Lamborghini wedge: front splitter -> hood -> windshield in one crisp straight line
    drawBodyShell(ctx, [
      [7, 27.2], [6.5, 20.5], [9, 17.0], [26, 15.2], [38, 11.2], [53, 11.2],
      [70, 16.5], [84, 19.8], [91.5, 23.8], [91, 28.0], [84, 29.2], [11, 29.2],
    ], p, 11, 29.2, 19.2);

    // Sharp angular Lamborghini side glass
    drawGlass(ctx, [
      [33, 15.8], [40, 12.2], [53, 12.2], [66.5, 16.6],
    ], p, [[49, 12.2, 48, 16.2]]);

    // Signature hexagonal side air intake scoop behind door
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(31, 18.5);
    ctx.lineTo(39, 18.5);
    ctx.lineTo(41, 22.5);
    ctx.lineTo(37, 26.5);
    ctx.lineTo(30, 26.5);
    ctx.closePath();
    ctx.fill();

    // Rear engine louvers + exposed Twin-Turbo snails & glowing titanium rear pipes!
    ctx.fillStyle = p.carbon;
    ctx.fillRect(11, 16.0, 16, 2.2);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(6.5, 21.5, 5.5, 2.2); // exposed twin-turbo exhaust exit
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(6.8, 22.0, 2.0, 1.2); // titanium blue heat tip
    ctx.fillStyle = p.trim;
    ctx.fillRect(7, 25.0, 7.5, 3.8); // deep rear diffuser

    // Angular Y-beam headlight & razor red taillight
    ctx.fillStyle = p.led;
    ctx.beginPath();
    ctx.moveTo(81, 20.5);
    ctx.lineTo(88, 22.2);
    ctx.lineTo(85, 23.2);
    ctx.lineTo(79.5, 21.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.tail;
    ctx.fillRect(7.5, 18.2, 4.5, 1.6);

    // Low carbon splitter
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 28.0, 9.2, 1.5);

    drawWheel(ctx, 21.5, 26.5, 6.7, p, { caliper: '#facc15', spokes: 5, wideArch: true });
    drawWheel(ctx, 74, 26.6, 6.5, p, { caliper: '#facc15', spokes: 5, wideArch: true });
    return { x: 11, y: 16.5 };
  },

  // 4. CORVETTE C8 Z06 (ID 22)
  c8z06(ctx, p) {
    // Mid-engine C8 Corvette Z06: sharp pointed nose, sculpted boomerang side intake,
    // flying-buttress mid-engine rear deck & Z06 wing
    drawBodyShell(ctx, [
      [8, 27.2], [7, 20.5], [9.5, 16.8], [28, 16.0], [39, 11.2], [53, 11.2],
      [65, 16.2], [79, 17.8], [91.5, 22.8], [90.5, 27.8], [84, 29], [12, 29],
    ], p, 11, 29, 18.5);

    // Mid-engine cab-forward Corvette windshield & buttress window
    drawGlass(ctx, [
      [35, 15.8], [41, 12.2], [53, 12.2], [63.5, 16.2],
    ], p, [[49.5, 12.2, 48.5, 16.0]]);

    // Iconic C8 black boomerang wishbone side air intake blade!
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(31, 17.8);
    ctx.lineTo(41, 18.2);
    ctx.lineTo(44.5, 21.8);
    ctx.lineTo(41, 26.2);
    ctx.lineTo(34, 25.5);
    ctx.lineTo(38, 21.5);
    ctx.closePath();
    ctx.fill();

    // Swept C8 LED headlight & angular Z06 tail
    ctx.fillStyle = p.headlight;
    ctx.fillRect(82, 20.0, 6.5, 1.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.0, 18.2, 4.5, 2.2);
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 27.8, 8.8, 1.5);

    // Factory Z06 pedestal rear wing
    drawFactoryWing(ctx, 6.5, 12.2, 16.5, 12.8, [[11, 13.0, 17.0], [13.5, 13.2, 16.8]], p.carbon, p.outline);

    drawWheel(ctx, 22, 26.4, 6.7, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    drawWheel(ctx, 74, 26.5, 6.5, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    return { x: 11, y: 16.5 };
  },

  // 5. HONDA CIVIC EK9 TYPE R (ID 16)
  ek9(ctx, p) {
    // Authentic 1998 Honda Civic EK9 3-door hatchback: short nose, tall crisp greenhouse,
    // nearly vertical hatch rear with signature angled Type-R roof wing & red side trim
    drawBodyShell(ctx, [
      [14, 27.2], [13.5, 20.5], [16, 15.8], [21, 9.0], [49, 8.8], [62, 15.8],
      [75, 16.8], [83, 19.2], [84.5, 23.5], [84, 27.8], [78, 28.8], [18, 28.8],
    ], p, 8.8, 28.8, 17.5);

    // Iconic tall Civic EK9 3-door side glass (long rear quarter glass + upright hatch)
    drawGlass(ctx, [
      [18.5, 15.5], [22.8, 10.2], [48.2, 10.1], [59.5, 15.8],
    ], p, [[39.5, 10.1, 39.0, 15.8]]);

    // Signature tilted EK9 Type-R rear roof wing!
    drawFactoryWing(ctx, 13.5, 7.2, 22.5, 9.2, [[19, 8.8, 10.2]], p.body, p.outline);

    // Red Type-R side molding stripe & Honda bumper lip
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(28, 23.2, 34, 1.3);
    ctx.fillStyle = p.outline;
    ctx.fillRect(77, 27.6, 8.0, 1.5);

    // Wraparound EK9 headlights (amber corner + clear lens) & boxy Civic taillights
    ctx.fillStyle = p.amber;
    ctx.fillRect(77.5, 19.2, 2.5, 2.5);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(80.0, 19.2, 3.8, 2.5);
    ctx.fillStyle = p.tail;
    ctx.fillRect(14.2, 18.0, 4.0, 3.2);

    drawDoorSeam(ctx, 37, 16.2, 59, 27, p, 40, 17.8);

    // Compact wheelbase JDM 5-spoke wheels
    drawWheel(ctx, 27, 26.6, 6.2, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 70, 26.6, 6.2, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 18, y: 9.0 };
  },

  // 6. NISSAN 240SX S13 ROCKET (ID 17)
  s13(ctx, p) {
    // Low pointed S13 180SX/240SX fastback with pop-up nose, Rocket Bunny overfenders & FMIC
    drawBodyShell(ctx, [
      [8, 27.2], [8.5, 19.5], [12, 16.5], [27, 11.0], [50, 10.8], [63, 16.4],
      [78, 17.5], [89, 20.5], [90, 25.0], [89, 28.0], [82, 29], [12, 29],
    ], p, 10.8, 29, 18.5);

    // Sleek S13 fastback greenhouse
    drawGlass(ctx, [
      [18.5, 16.0], [28.5, 12.0], [49.2, 11.9], [60.5, 16.4],
    ], p, [[40, 12.0, 39.5, 16.3]]);

    // Pop-up headlight cutline + exposed front-mount intercooler (FMIC) in bumper
    ctx.strokeStyle = p.deep;
    ctx.lineWidth = 1;
    ctx.strokeRect(79.5, 18.0, 5.5, 2.2);
    ctx.fillStyle = p.amber;
    ctx.fillRect(85.5, 21.5, 3.8, 1.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(84.5, 24.4, 5.0, 3.0); // silver intercooler core
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 27.8, 8.2, 1.4);

    // Rocket Bunny ducktail & Kouki taillights
    ctx.fillStyle = p.hi;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(6.5, 15.0);
    ctx.lineTo(14.5, 16.4);
    ctx.lineTo(13.5, 18.2);
    ctx.lineTo(7.5, 17.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.tail;
    ctx.fillRect(8.8, 19.0, 4.5, 2.5);

    drawDoorSeam(ctx, 35, 16.8, 60, 27, p, 38, 18.2);

    // Deep-dish Rocket Bunny widebody drift wheels
    drawWheel(ctx, 23, 26.5, 6.5, p, { caliper: '#f59e0b', spokes: 6, wideArch: true });
    drawWheel(ctx, 73, 26.5, 6.5, p, { caliper: '#f59e0b', spokes: 6, wideArch: true });
    return { x: 11, y: 16.0 };
  },

  // 7. MAZDA RX-7 FD3S SPIRIT (ID 18)
  rx7(ctx, p) {
    // Iconic curvy FD3S RX-7: low sweeping rounded nose, curved double-bubble fastback,
    // front-fender side vent, rounded tail & signature curved Spirit-R rear wing
    drawBodyShell(ctx, [
      [8.5, 27], [7.5, 21.5], [10, 17.5], [22, 16.0], [33, 10.8], [49, 10.6],
      [62, 16.0], [77, 17.2], [87.5, 19.8], [90.5, 23.5], [89.5, 27.6],
      [83, 28.8], [13, 28.8],
    ], p, 10.6, 28.8, 18.2);

    // Smooth curved FD3S greenhouse
    drawGlass(ctx, [
      [25.5, 15.8], [34.5, 11.8], [48.5, 11.7], [59.8, 16.1],
    ], p, [[42, 11.8, 41.5, 16.0]]);

    // Signature FD3S side fender vent behind front wheel
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(61.5, 20.5);
    ctx.lineTo(65.5, 19.5);
    ctx.lineTo(64.5, 25.0);
    ctx.lineTo(61.0, 25.0);
    ctx.closePath();
    ctx.fill();

    // Pop-up headlight line + sleek front turn-signal light + Spirit-R curved rear wing
    ctx.strokeStyle = p.deep;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(79, 18.2, 5.5, 2.0);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(85.5, 22.0, 4.2, 1.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.5, 19.2, 5.0, 2.2);

    drawFactoryWing(ctx, 7.5, 13.5, 17.0, 14.0, [[10, 14.2, 17.5], [15.5, 14.2, 16.8]], p.body, p.outline);

    drawDoorSeam(ctx, 36, 16.5, 59, 27, p, 39, 18.0);
    drawWheel(ctx, 23, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 73.5, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 12, y: 16.5 };
  },

  // 8. BMW M3 E46 GTR (ID 19)
  e46(ctx, p) {
    // Crisp 3-box BMW M3 E46 GTR coupe: flat distinct trunk, upright cabin with Hofmeister kink,
    // long vented power-bulge hood, M-fender gills, side-exit exhaust & ALMS GTR wing
    drawBodyShell(ctx, [
      [8.5, 27.2], [8.5, 19.5], [10.0, 16.4], [24, 16.2], [31, 9.8], [54, 9.8],
      [64, 15.8], [84, 16.8], [89, 19.2], [89.5, 26.8], [84, 28.8], [13, 28.8],
    ], p, 9.8, 28.8, 17.5);

    // Classic BMW coupe greenhouse with signature Hofmeister kink at rear lower C-pillar
    drawGlass(ctx, [
      [27.5, 15.8], [32.5, 11.0], [53.2, 11.0], [61.5, 15.8],
    ], p, [[44.5, 11.0, 44.0, 15.8]]);

    // M3 front fender side gill vent + GTR hood vents
    ctx.fillStyle = p.trim;
    ctx.fillRect(62, 18.8, 5.2, 2.0);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(63, 19.4, 3.2, 0.8);
    ctx.fillStyle = p.trim;
    ctx.fillRect(70, 16.0, 7.5, 1.2); // GTR hood louver

    // Side-exit GTR exhaust tip & deep race chin splitter
    ctx.fillStyle = p.chrome;
    ctx.fillRect(42, 27.2, 4.5, 1.8);
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 27.4, 7.8, 1.6);

    // BMW E46 headlights & squared L-shape taillights
    ctx.fillStyle = p.headlight;
    ctx.fillRect(84.5, 18.8, 4.5, 2.6);
    ctx.fillStyle = p.tail;
    ctx.fillRect(9.0, 17.8, 4.8, 2.8);

    // Iconic tall M3 E46 GTR wing
    drawFactoryWing(ctx, 5.5, 10.8, 16.5, 11.2, [[9.5, 11.6, 16.6], [13.5, 11.6, 16.6]], p.carbon, p.outline);

    drawDoorSeam(ctx, 36, 16.4, 60, 27, p, 39, 17.8);
    drawWheel(ctx, 23, 26.4, 6.6, p, { caliper: '#ef4444', spokes: 6, wideArch: true });
    drawWheel(ctx, 73.5, 26.4, 6.6, p, { caliper: '#ef4444', spokes: 6, wideArch: true });
    return { x: 11, y: 16.2 };
  },

  // 9. AUDI RS6 AVANT DRAG (ID 20)
  rs6(ctx, p) {
    // Sleek modern Audi RS6 Avant performance wagon: long gently sloping Avant roof,
    // silver roof rails, 3 full side windows, aggressive black Audi grille & sharp LED DRL
    drawBodyShell(ctx, [
      [8.5, 27.2], [7.5, 21.0], [10.5, 15.8], [16.5, 9.6], [53, 9.4], [66, 15.8],
      [84, 17.2], [89.5, 20.0], [90.5, 25.5], [89, 28.0], [83, 28.8], [13, 28.8],
    ], p, 9.4, 28.8, 17.6);

    // Brushed aluminum Audi Avant roof rail
    ctx.strokeStyle = p.chrome;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(19, 8.9);
    ctx.lineTo(52, 8.7);
    ctx.stroke();

    // Sleek 3-window Avant greenhouse (front door, rear door, angled cargo D-pillar)
    drawGlass(ctx, [
      [13.5, 15.5], [18.2, 10.6], [52.2, 10.5], [63.5, 15.8],
    ], p, [[30.5, 10.6, 29.0, 15.6], [46.5, 10.5, 45.8, 15.8]]);

    // Tailgate roof lip spoiler
    ctx.fillStyle = p.trim;
    ctx.fillRect(12.5, 9.2, 4.5, 1.8);

    // Sharp Audi LED blade headlight + black Singleframe front grille + slim rear LED tail
    ctx.fillStyle = p.led;
    ctx.fillRect(83.5, 19.6, 5.5, 1.8);
    ctx.fillStyle = p.trim;
    ctx.fillRect(86.5, 22.0, 4.0, 4.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.5, 18.2, 5.2, 2.2);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(8.2, 26.2, 4.2, 1.8); // oval RS exhaust

    drawDoorSeam(ctx, 31, 16.0, 62, 27, p, 34, 17.6);
    drawWheel(ctx, 22, 26.3, 6.7, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    drawWheel(ctx, 74.5, 26.3, 6.7, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    return { x: 14, y: 9.6 };
  },

  // 10. NISSAN GT-R (APEX GTR, ID 12)
  gtr(ctx, p) {
    // Muscular Nissan GT-R R35/R34 hero: high-shoulder boxy coupe, blacked-out A-pillar,
    // squared rear deck with iconic twin-round red GT-R taillights, front fender vent & FMIC
    drawBodyShell(ctx, [
      [8.5, 27.2], [8, 19.8], [9.5, 16.0], [22, 15.8], [30, 10.0], [52, 10.0],
      [64, 16.0], [82, 17.2], [89.5, 20.5], [90, 26.5], [84, 28.8], [13, 28.8],
    ], p, 10.0, 28.8, 17.6);

    // Signature GT-R angular greenhouse with crisp rear quarter kink
    drawGlass(ctx, [
      [25.5, 15.6], [31.5, 11.2], [51.5, 11.1], [61.5, 16.0],
    ], p, [[43.5, 11.2, 42.5, 15.9]]);

    // Front fender GT-R vent blade + exposed front-mount intercooler
    ctx.fillStyle = p.trim;
    ctx.fillRect(62.5, 18.8, 3.8, 3.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(84.8, 24.0, 4.8, 3.2);
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 27.6, 8.0, 1.5);

    // Swept GT-R headlights + unmistakable twin-round red taillights
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 19.4, 5.2, 2.2);
    ctx.fillStyle = p.tail;
    ctx.beginPath();
    ctx.arc(10.0, 18.8, 1.5, 0, Math.PI * 2);
    ctx.arc(13.2, 18.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Factory GT-R rear wing
    drawFactoryWing(ctx, 7.5, 13.0, 16.5, 13.4, [[10, 13.6, 16.2], [14.5, 13.6, 16.2]], p.body, p.outline);

    drawDoorSeam(ctx, 36, 16.2, 60, 27, p, 40, 17.8);
    drawWheel(ctx, 22.5, 26.3, 6.7, p, { caliper: '#f59e0b', spokes: 6, wideArch: true });
    drawWheel(ctx, 74, 26.3, 6.7, p, { caliper: '#f59e0b', spokes: 6, wideArch: true });
    return { x: 11, y: 15.8 };
  },

  // 11. ASTON MARTIN VALKYRIE CARBON (ID 14)
  valkyrie(ctx, p) {
    // Ultra-low LMP/Valkyrie hypercar: teardrop cockpit canopy with roof air snorkel,
    // dramatic undercut Venturi underbody airflow tunnel & razor-thin wheel fenders
    drawBodyShell(ctx, [
      [7, 26.8], [6, 20.5], [10, 17.2], [28, 15.8], [39, 9.8], [52, 10.2],
      [64, 16.2], [79, 17.5], [91.5, 22.5], [91.5, 27.8], [84, 28.8], [11, 28.8],
    ], p, 9.8, 28.8, 18.5);

    // Dramatic dark Venturi underbody airflow tunnel cut under the cockpit floor!
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.moveTo(31, 28.8);
    ctx.lineTo(35, 23.0);
    ctx.lineTo(59, 23.0);
    ctx.lineTo(63, 28.8);
    ctx.closePath();
    ctx.fill();

    // Fighter-jet teardrop canopy + roof intake snorkel
    drawGlass(ctx, [
      [33, 15.8], [41, 11.4], [52.5, 11.6], [62, 16.2],
    ], p);
    ctx.fillStyle = p.carbon;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    ctx.fillRect(36, 8.6, 8.5, 2.4);
    ctx.strokeRect(36, 8.6, 8.5, 2.4);

    // Shark-fin spine & LMP low rear diffuser + LED lights
    ctx.fillStyle = p.carbon;
    ctx.beginPath();
    ctx.moveTo(14, 16.5);
    ctx.lineTo(35, 12.2);
    ctx.lineTo(35, 16.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.led;
    ctx.fillRect(83, 20.5, 6.5, 1.5);
    ctx.fillStyle = p.tail;
    ctx.fillRect(7.0, 18.8, 5.0, 1.5);

    drawWheel(ctx, 20.5, 26.6, 6.5, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    drawWheel(ctx, 75, 26.6, 6.4, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    return { x: 11, y: 16.8 };
  },

  // 12. NHRA TOP-FUEL DRAGSTER RAIL (ID 25)
  topfuel(ctx, p) {
    // True 11,000 HP NHRA Top-Fuel Dragster Rail!!
    // Massive towering rear wing, giant rear drag slicks, exposed mid-mounted chrome blown HEMI
    // with angled zoomie exhaust headers, slender roll-cage cockpit, ultra-long needle nosecone,
    // front canard wing & tiny front wire-spoke drag runner wheels!

    // Wheelie bar extending behind rear slick
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16, 26);
    ctx.lineTo(3, 31.2);
    ctx.lineTo(14, 29.5);
    ctx.stroke();
    ctx.fillStyle = p.chrome;
    ctx.beginPath();
    ctx.arc(3, 31.4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Towering Top-Fuel dual-element rear wing on tall carbon struts!
    drawFactoryWing(ctx, 5.5, 4.2, 18.5, 5.8, [[11.5, 6.0, 19.0], [15.5, 6.2, 19.0]], p.carbon, p.outline);
    ctx.fillStyle = p.hi;
    ctx.fillRect(5.2, 3.0, 2.2, 4.8);
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    ctx.strokeRect(5.2, 3.0, 2.2, 4.8);

    // Long slender Top-Fuel needle chassis body stretching all the way to x=93
    drawBodyShell(ctx, [
      [14, 27.0], [16, 19.0], [32, 19.0], [38, 16.5], [48, 17.2],
      [56, 21.8], [93.5, 25.6], [93.5, 27.6], [86, 28.4], [18, 28.4],
    ], p, 16.5, 28.4, 22.8);

    // Driver canopy & chromoly roll-cage hoops
    drawGlass(ctx, [
      [37.5, 21.5], [40.5, 17.5], [47.5, 18.0], [53.5, 21.8],
    ], p);

    // Exposed massive chrome supercharged 500ci HEMI blower + bug-catcher scoop behind cockpit!
    ctx.fillStyle = p.chrome;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.1;
    ctx.fillRect(25, 13.0, 11.5, 6.2);
    ctx.strokeRect(25, 13.0, 11.5, 6.2);
    // Red butterfly intake mouth facing right
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(35.0, 13.8, 2.4, 3.4);
    // 4 angled chrome Zoomie exhaust headers
    ctx.strokeStyle = p.chrome;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const hx = 25.5 + i * 2.4;
      ctx.beginPath();
      ctx.moveTo(hx, 20.5);
      ctx.lineTo(hx - 2.5, 16.5);
      ctx.stroke();
    }

    // Dual parachute pack behind rear axle
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    ctx.fillRect(10.5, 18.8, 4.2, 4.0);
    ctx.strokeRect(10.5, 18.8, 4.2, 4.0);

    // Front nose downforce canard wing
    ctx.fillStyle = p.carbon;
    ctx.fillRect(85, 21.6, 6.5, 2.0);
    ctx.strokeRect(85, 21.6, 6.5, 2.0);

    // GIGANTIC wrinkled-sidewall Rear Drag Slick + TINY Front Bicycle Drag Wheel!
    drawWheel(ctx, 19.5, 24.4, 8.6, p, { caliper: null, dragSlick: true, spokes: 5 });
    drawWheel(ctx, 84.5, 28.8, 4.2, p, { caliper: null, rimRatio: 0.72, spokes: 6 });
    return null; // Top-Fuel rail already has its iconic giant wing — skip aftermarket spoiler overlap
  },

  // 13. PRO-MOD DRAGSTER COUPE (NOVA TOP-FUEL, ID 15)
  promod(ctx, p) {
    // Stretched ultra-low NHRA Pro-Mod drag doorslammer with huge hood blower scoop,
    // massive rear slicks, skinny front runners, wheelie bar, chute & extended Pro-Mod wing!
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(11, 26.5);
    ctx.lineTo(2.5, 31.2);
    ctx.stroke();
    ctx.fillStyle = p.chrome;
    ctx.beginPath();
    ctx.arc(2.5, 31.2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    drawBodyShell(ctx, [
      [10, 27.5], [9.5, 20.0], [11.5, 16.8], [24, 16.0], [34, 10.6], [51, 10.6],
      [63, 16.2], [86, 18.2], [93, 22.8], [92.5, 28.2], [85, 29.2], [12, 29.2],
    ], p, 10.6, 29.2, 18.5);

    drawGlass(ctx, [
      [27, 15.8], [35, 11.7], [50.2, 11.7], [60.8, 16.2],
    ], p, [[43, 11.7, 42.5, 16.0]]);

    // Towering chrome supercharger blower scoop out of the hood
    ctx.fillStyle = p.chrome;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(67, 16.8);
    ctx.lineTo(68.5, 12.2);
    ctx.lineTo(78, 12.6);
    ctx.lineTo(77, 17.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(76.2, 13.2, 2.0, 2.8);

    // Drag chute pack + long flat Pro-Mod aluminum rear wing
    ctx.fillStyle = '#f97316';
    ctx.fillRect(5.5, 20.5, 4.5, 4.5);
    ctx.strokeRect(5.5, 20.5, 4.5, 4.5);
    drawFactoryWing(ctx, 2.5, 13.8, 16.0, 15.6, [[10, 15.2, 17.2]], p.chrome, p.outline);

    // Extreme Pro-Mod drag stagger: huge 8.2px rear slick + skinny 5.5px front runner
    drawWheel(ctx, 22, 24.8, 8.2, p, { caliper: null, dragSlick: true, spokes: 5, wideArch: true });
    drawWheel(ctx, 76.5, 27.4, 5.6, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 11, y: 15.8 };
  },

  // 14. HELLHOUND DRAGSTER (OUTLAW DRAG MUSCLE, ID 13)
  drag_muscle(ctx, p) {
    // Stretched Street-Outlaw Muscle Dragster with tall cowl blower, rear wheelie bar & fat drag radials
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10, 27);
    ctx.lineTo(3, 31.2);
    ctx.stroke();

    drawBodyShell(ctx, [
      [8.5, 27.4], [8, 20.0], [10.5, 16.2], [23, 15.8], [32, 10.2], [53, 10.2],
      [63, 15.8], [84, 16.6], [90.5, 19.5], [90.5, 27.2], [84, 28.8], [12, 28.8],
    ], p, 10.2, 28.8, 17.5);

    drawGlass(ctx, [
      [25.5, 15.6], [33.5, 11.4], [52, 11.4], [60.8, 15.8],
    ], p, [[44, 11.4, 43.5, 15.7]]);

    // Tall hood cowl blower scoop
    ctx.fillStyle = p.chrome;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.1;
    ctx.fillRect(67, 12.6, 10.5, 3.8);
    ctx.strokeRect(67, 12.6, 10.5, 3.8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(76.0, 13.2, 2.0, 2.5);

    // Drag lip spoiler + side exhaust + dual round headlights
    ctx.fillStyle = p.chrome;
    ctx.fillRect(5.5, 14.8, 8.5, 2.0);
    ctx.strokeRect(5.5, 14.8, 8.5, 2.0);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(86.5, 19.8, 3.5, 2.4);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.8, 18.8, 3.5, 2.8);

    // Big-and-little drag radial stagger
    drawWheel(ctx, 22.5, 25.2, 7.8, p, { caliper: '#ef4444', dragSlick: true, spokes: 5, wideArch: true });
    drawWheel(ctx, 74.5, 27.0, 5.9, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 11, y: 15.6 };
  },

  // 15. CLASSIC '69/'70 FASTBACK MUSCLE (MUSCLE ID 3, THUNDER ID 8)
  muscle(ctx, p) {
    // Classic American fastback muscle car: long hood with shaker scoop, sloped fastback,
    // muscular rear haunch, chrome bumpers & classic 5-spoke mag wheels
    drawBodyShell(ctx, [
      [8.5, 27.2], [8.0, 20.5], [10.0, 16.5], [22, 15.5], [32, 10.4], [53, 10.2],
      [63.5, 16.0], [84, 16.8], [89.5, 19.2], [89.5, 26.8], [84, 28.6], [13, 28.6],
    ], p, 10.2, 28.6, 17.5);

    // Classic fastback greenhouse + quarter-window louvers
    drawGlass(ctx, [
      [24.5, 15.5], [33.5, 11.4], [52.2, 11.3], [61.2, 16.0],
    ], p, [[44.5, 11.4, 44.0, 15.9]]);

    // Classic hood shaker scoop
    ctx.fillStyle = p.trim;
    ctx.fillRect(68, 14.6, 8.5, 1.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(74.8, 14.9, 1.8, 1.2);

    // Chrome front & rear bumpers + classic headlights/taillights
    ctx.fillStyle = p.chrome;
    ctx.fillRect(87.5, 24.4, 3.5, 2.5);
    ctx.fillRect(7.2, 24.4, 3.5, 2.5);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(86.5, 19.5, 3.0, 2.4);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.8, 18.8, 3.2, 2.6);

    drawDoorSeam(ctx, 37, 16.2, 60, 26.8, p, 40, 17.8);
    drawWheel(ctx, 23, 26.2, 6.7, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 73.5, 26.3, 6.6, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 11, y: 16.0 };
  },

  // 16. SVT LIGHTNING SPORT DRAG PICKUP (LIGHTNING ID 9)
  truck(ctx, p) {
    // Lowered street-sport single-cab drag pickup (Ford SVT Lightning / GMC Syclone style)
    drawBodyShell(ctx, [
      [8.5, 27.2], [8.5, 17.8], [39.5, 17.6], [41.5, 9.2], [61, 9.2],
      [69, 16.0], [85, 16.8], [89.5, 19.5], [89.5, 27.2], [84, 28.8], [13, 28.8],
    ], p, 9.2, 28.8, 17.8);

    // Flush black bed tonneau cover
    ctx.fillStyle = p.trim;
    ctx.fillRect(9.5, 16.6, 29.5, 1.6);

    // Single-cab pickup window
    drawGlass(ctx, [
      [42.5, 15.8], [43.5, 10.4], [60, 10.4], [67, 16.0],
    ], p);

    // Sport pickup front chin bumper + side-exit dual Lightning exhaust + chrome grille
    ctx.fillStyle = p.chrome;
    ctx.fillRect(36, 26.6, 4.5, 1.8);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(85.5, 19.4, 3.8, 2.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(9.0, 19.2, 3.2, 3.5);

    drawDoorSeam(ctx, 43, 16.4, 66, 27, p, 46, 18.2);
    drawWheel(ctx, 22, 26.0, 7.0, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 74, 26.0, 7.0, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 11, y: 16.6 };
  },

  // 17. MODERN HOT HATCH (SPEEDSTER ID 1)
  hatch(ctx, p) {
    drawBodyShell(ctx, [
      [14, 27.2], [13.5, 20.5], [17.5, 15.6], [23, 9.4], [50, 9.4], [63, 16.0],
      [77, 17.4], [84, 20.2], [84.5, 26.5], [78, 28.8], [18, 28.8],
    ], p, 9.4, 28.8, 17.8);

    drawGlass(ctx, [
      [19.5, 15.5], [24.5, 10.6], [49.2, 10.6], [60.5, 16.0],
    ], p, [[40.5, 10.6, 40.0, 15.9]]);

    // Sporty roof lip & diffuser
    ctx.fillStyle = p.trim;
    ctx.fillRect(17.5, 9.0, 5.5, 1.8);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(79.0, 19.8, 4.5, 2.2);
    ctx.fillStyle = p.tail;
    ctx.fillRect(14.5, 18.0, 4.2, 2.6);

    drawDoorSeam(ctx, 38, 16.2, 59, 27, p, 41, 17.8);
    drawWheel(ctx, 27.5, 26.5, 6.3, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 70.5, 26.5, 6.3, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 20, y: 9.2 };
  },

  // 18. OPEN-TOP SPORTS ROADSTER (ROADSTER ID 2)
  roadster(ctx, p) {
    // Visible racing bucket seat headrest & twin chrome roll hoops in open cabin!
    ctx.strokeStyle = p.chrome;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(36, 15.5, 3.2, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = p.trim;
    ctx.fillRect(38.5, 12.5, 4.2, 5.5); // racing bucket seat back

    // Sharply raked frameless roadster windshield
    ctx.strokeStyle = p.glassSheen;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(61, 16.6);
    ctx.lineTo(54, 10.6);
    ctx.stroke();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(61.5, 16.6);
    ctx.lineTo(54.2, 10.3);
    ctx.stroke();

    // Sleek open-top roadster body
    drawBodyShell(ctx, [
      [10, 27.2], [9.5, 20.5], [12, 16.8], [34, 16.8], [41, 18.2], [58, 18.2],
      [62, 16.8], [80, 17.6], [88.5, 20.6], [89, 26.8], [83, 28.8], [14, 28.8],
    ], p, 16.5, 28.8, 18.5);

    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 20.2, 4.5, 2.2);
    ctx.fillStyle = p.tail;
    ctx.fillRect(10.2, 18.6, 4.2, 2.2);

    drawDoorSeam(ctx, 37, 17.8, 59, 27, p, 40, 19.2);
    drawWheel(ctx, 24, 26.5, 6.4, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 73, 26.5, 6.4, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 13, y: 16.8 };
  },

  // 19. SPORT GT COUPE (SLICK STREET ID 4, MAKO ID 6)
  coupe(ctx, p) {
    drawBodyShell(ctx, [
      [9, 27.2], [8.5, 20.5], [11.5, 16.5], [24, 15.8], [34, 10.4], [53, 10.4],
      [64, 16.2], [81, 17.5], [89, 20.5], [89.5, 26.8], [83, 28.8], [14, 28.8],
    ], p, 10.4, 28.8, 18.0);

    drawGlass(ctx, [
      [26.5, 15.7], [35, 11.5], [52.2, 11.5], [61.8, 16.2],
    ], p, [[44.5, 11.5, 44.0, 16.0]]);

    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 20.0, 5.0, 2.2);
    ctx.fillStyle = p.tail;
    ctx.fillRect(9.2, 18.5, 4.5, 2.4);

    drawDoorSeam(ctx, 37, 16.4, 60, 27, p, 40, 18.0);
    drawWheel(ctx, 23.5, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 73.5, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 12, y: 16.5 };
  },

  // 20. 90S JDM STREET COUPE (NINJA ID 5)
  jdm(ctx, p) {
    // Classic Supra MK4 / 90s JDM coupe silhouette with curved rear glass, FMIC & hoop wing
    drawBodyShell(ctx, [
      [8.5, 27.2], [8, 20.5], [11, 16.5], [23, 15.8], [34, 10.6], [51, 10.6],
      [63, 16.2], [80, 17.4], [89.5, 20.5], [90, 26.8], [83.5, 28.8], [13, 28.8],
    ], p, 10.6, 28.8, 18.0);

    drawGlass(ctx, [
      [25, 15.7], [35, 11.7], [50.2, 11.7], [60.8, 16.2],
    ], p, [[43, 11.7, 42.5, 16.0]]);

    // Front intercooler + classic Supra hoop wing
    ctx.fillStyle = p.chrome;
    ctx.fillRect(84.5, 24.4, 4.8, 2.8);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 19.8, 5.2, 2.2);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.8, 18.6, 4.8, 2.4);
    drawFactoryWing(ctx, 8.0, 12.6, 17.5, 13.4, [[10.2, 13.4, 16.8], [16.0, 13.6, 16.4]], p.body, p.outline);

    drawDoorSeam(ctx, 36, 16.4, 59.5, 27, p, 39, 18.0);
    drawWheel(ctx, 23, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 6 });
    drawWheel(ctx, 73.5, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 6 });
    return { x: 12, y: 16.2 };
  },

  // 21. WIDEBODY DRIFT / TIME-ATTACK (SPEED DEMON ID 7)
  drift(ctx, p) {
    drawBodyShell(ctx, [
      [8, 27.4], [7.5, 20.0], [10.5, 16.4], [24, 15.8], [33, 10.4], [52, 10.4],
      [64, 16.2], [81, 17.4], [89.5, 20.4], [90, 27.4], [84, 29.0], [12, 29.0],
    ], p, 10.4, 29.0, 18.0);

    drawGlass(ctx, [
      [26, 15.7], [34, 11.5], [51.2, 11.5], [61.5, 16.2],
    ], p, [[43.5, 11.5, 43.0, 16.0]]);

    // Aggressive time-attack splitter, hood vent, FMIC & tall GT drift wing
    ctx.fillStyle = p.outline;
    ctx.fillRect(82.5, 27.6, 9.5, 1.6);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(84.5, 24.4, 4.8, 2.8);
    ctx.fillStyle = p.trim;
    ctx.fillRect(68, 16.2, 7, 1.3);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 19.8, 5.2, 2.0);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.5, 18.5, 4.8, 2.4);
    drawFactoryWing(ctx, 4.5, 9.8, 15.5, 10.4, [[8.5, 10.6, 16.4], [12.5, 10.6, 16.4]], p.carbon, p.outline);

    drawDoorSeam(ctx, 36, 16.4, 60, 27, p, 39, 18.0);
    drawWheel(ctx, 22.5, 26.4, 6.6, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    drawWheel(ctx, 74, 26.4, 6.6, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    return { x: 11, y: 16.2 };
  },

  // 22. MID-ENGINE EXOTIC SUPERCAR (PHANTOM ID 10)
  supercar(ctx, p) {
    // Sleek Ferrari 488 / McLaren 720S mid-engine exotic silhouette
    drawBodyShell(ctx, [
      [8, 27.2], [7, 20.5], [10, 16.8], [26, 15.8], [38, 10.8], [54, 11.0],
      [66, 16.4], [81, 18.4], [91, 22.8], [90.5, 27.8], [84, 29.0], [12, 29.0],
    ], p, 10.8, 29.0, 18.6);

    drawGlass(ctx, [
      [32, 15.8], [39.5, 11.9], [53.2, 12.0], [64, 16.4],
    ], p, [[48, 12.0, 47.2, 16.1]]);

    // Sculpted exotic side air scoop channel
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(31, 19.2);
    ctx.lineTo(44, 18.8);
    ctx.lineTo(41, 25.5);
    ctx.lineTo(31, 25.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.led;
    ctx.fillRect(82.5, 20.4, 6.2, 1.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.0, 18.4, 4.8, 2.0);
    ctx.fillStyle = p.outline;
    ctx.fillRect(83, 27.8, 8.8, 1.5);

    drawWheel(ctx, 21.5, 26.5, 6.6, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    drawWheel(ctx, 74.5, 26.5, 6.5, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    return { x: 11, y: 16.6 };
  },

  // 23. HYPER-GT COUPE (ECLIPSE ID 11)
  hypercar(ctx, p) {
    // Bugatti Chiron / Koenigsegg curved Hyper-GT silhouette with iconic contrasting C-line side arch!
    drawBodyShell(ctx, [
      [8, 27.2], [7, 20.2], [10.5, 16.5], [27, 15.2], [40, 10.2], [56, 10.6],
      [68, 16.4], [83, 18.4], [91.5, 22.8], [90.5, 27.8], [84, 29.0], [12, 29.0],
    ], p, 10.2, 29.0, 18.4);

    // Contrasting darker rear engine section + iconic Bugatti/Hypercar silver C-curve arch!
    ctx.fillStyle = p.carbon;
    ctx.beginPath();
    ctx.moveTo(37, 16.0);
    ctx.lineTo(42, 28.0);
    ctx.lineTo(28, 28.0);
    ctx.lineTo(28, 16.0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.chrome;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(43, 19.5, 8.5, Math.PI * 0.65, Math.PI * 1.48);
    ctx.stroke();

    drawGlass(ctx, [
      [35, 15.6], [41.5, 11.4], [55.2, 11.6], [65.5, 16.4],
    ], p);

    ctx.fillStyle = p.led;
    ctx.fillRect(83, 20.5, 6.0, 1.8);
    ctx.fillStyle = p.tail;
    ctx.fillRect(7.5, 18.8, 5.5, 1.6);

    drawWheel(ctx, 21.5, 26.4, 6.7, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    drawWheel(ctx, 74.5, 26.5, 6.5, p, { caliper: '#38bdf8', spokes: 6, wideArch: true });
    return { x: 11, y: 16.2 };
  },

  // 24. SLEEPER WAGON (ESTATE BODY KIT)
  wagon(ctx, p) {
    drawBodyShell(ctx, [
      [9, 27.2], [8.5, 19.8], [10.5, 15.8], [13.5, 9.6], [53, 9.6], [65, 16.0],
      [84, 17.2], [89, 19.8], [89.5, 26.8], [83, 28.8], [13, 28.8],
    ], p, 9.6, 28.8, 17.6);

    drawGlass(ctx, [
      [13.0, 15.5], [15.5, 10.8], [52.2, 10.8], [62.5, 16.0],
    ], p, [[30, 10.8, 29.5, 15.7], [46, 10.8, 45.5, 15.9]]);

    ctx.fillStyle = p.chrome;
    ctx.fillRect(84.5, 24.4, 4.5, 2.8); // sleeper front intercooler
    ctx.fillStyle = p.headlight;
    ctx.fillRect(84.5, 19.5, 4.5, 2.4);
    ctx.fillStyle = p.tail;
    ctx.fillRect(9.0, 18.2, 3.8, 3.4);

    drawDoorSeam(ctx, 31, 16.2, 61, 27, p, 34, 17.8);
    drawWheel(ctx, 22.5, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    drawWheel(ctx, 74, 26.4, 6.5, p, { caliper: '#ef4444', spokes: 5 });
    return { x: 13, y: 9.6 };
  },

  // 25. ARMORED GOLD VAULT VAN (SECRET VAULT RACE OPPONENT!)
  armored_van(ctx, p) {
    // Heavy boxy armored bank truck with steel push-bar, small armored slit windows & vault stripe
    drawBodyShell(ctx, [
      [10, 27.5], [10, 9.5], [64, 9.5], [73, 15.5], [86, 16.5],
      [88, 20.5], [88, 27.5], [83, 28.8], [14, 28.8],
    ], p, 9.5, 28.8, 18.0);

    // Armored windshield + small gun-port side slit windows
    drawGlass(ctx, [
      [55, 15.2], [55.5, 11.2], [63.5, 11.2], [70.5, 15.5],
    ], p);
    ctx.fillStyle = p.glassTop;
    ctx.fillRect(20, 12.2, 8, 3.2);
    ctx.fillRect(35, 12.2, 8, 3.2);

    // Vault metallic armor band + heavy front steel bull-bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10.5, 20.0, 76.5, 2.2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(10.5, 20.6, 76.5, 1.0);
    ctx.fillStyle = p.steel;
    ctx.fillRect(88, 19.5, 3.0, 8.2); // steel bull-bar
    ctx.fillStyle = p.headlight;
    ctx.fillRect(84.5, 19.8, 3.2, 2.5);
    ctx.fillStyle = p.tail;
    ctx.fillRect(10.5, 21.5, 3.0, 3.5);

    drawWheel(ctx, 24, 26.2, 6.8, p, { caliper: null, spokes: 4 });
    drawWheel(ctx, 73, 26.2, 6.8, p, { caliper: null, spokes: 4 });
    return null;
  },
};

/**
 * Render a high-detail model-accurate car sprite onto a Phaser CanvasTexture.
 * Exact dimensions: 48 * pixelScale by 18 * pixelScale (96x36 @ scale=2, 144x54 @ scale=3).
 */
export function renderCarSpriteCanvas(scene, key, style, hexColor, pixelScale = 2, wheelColor = '#94a3b8', spoilerId = 'none') {
  if (!scene?.textures) return null;
  if (scene.textures.exists(key)) return key;

  const w = Math.round(48 * pixelScale);
  const h = Math.round(18 * pixelScale);
  const canvasTex = scene.textures.createCanvas(key, w, h);
  const ctx = canvasTex.getContext();

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.scale(w / 96, h / 36);

  const palette = makePalette(hexColor, wheelColor);
  const renderer = CAR_RENDERERS[style] || CAR_RENDERERS.coupe;
  const wingAnchor = renderer(ctx, palette);
  if (spoilerId && spoilerId !== 'none') {
    drawAftermarketSpoiler(ctx, spoilerId, wingAnchor, palette);
  }

  ctx.restore();
  canvasTex.refresh();
  return key;
}

export function hasCarStyle(style) {
  return Boolean(CAR_RENDERERS[style]);
}
