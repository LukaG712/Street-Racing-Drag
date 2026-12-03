// engineSprites.js
// High-detail 2x HiDPI mechanical engine & crate-pallet illustrator for Street Racing: Drag.
// Renders all 15 real-world engine architectures (I3, I4, I4-Turbo, I5, I6, Boxer-4, Flat-6,
// Rotary 13B, 4-Rotor 787B, V6, V8, Supercharged V8 / Top-Fuel HEMI, V10, V12, Quad-Turbo W16)
// onto crisp 120x96 (standalone) and 144x132 (crate pallet) canvas textures.

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function hexToRgb(css) {
  const s = String(css || '#94a3b8').replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16) || 0x94a3b8;
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function shadeCss(css, factor) {
  const [r, g, b] = hexToRgb(css);
  return `rgb(${clampByte(r * factor)}, ${clampByte(g * factor)}, ${clampByte(b * factor)})`;
}

function metallicGrad(ctx, x1, y1, x2, y2, baseCss) {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0.0, shadeCss(baseCss, 1.38));
  g.addColorStop(0.35, baseCss);
  g.addColorStop(0.75, shadeCss(baseCss, 0.72));
  g.addColorStop(1.0, shadeCss(baseCss, 0.48));
  return g;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawPulley(ctx, cx, cy, r, accent = '#cbd5e1') {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.0, r * 0.28);
  ctx.stroke();

  // Inner spokes / lightning holes
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
  ctx.fill();

  // Center bolt
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(0.9, r * 0.22), 0, Math.PI * 2);
  ctx.fill();
}

function drawBelt(ctx, pts) {
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.0;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 0.7;
  ctx.stroke();
}

function drawTurboSnail(ctx, cx, cy, r, color = '#94a3b8', accent = '#38bdf8') {
  // Exhaust turbine snail body
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = metallicGrad(ctx, cx - r, cy - r, cx + r, cy + r, color);
  ctx.fill();
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tangential outlet neck
  ctx.fillStyle = metallicGrad(ctx, cx, cy - r, cx + r, cy, color);
  ctx.fillRect(cx - r * 0.2, cy - r * 1.15, r * 1.05, r * 0.65);
  ctx.strokeRect(cx - r * 0.2, cy - r * 1.15, r * 1.05, r * 0.65);

  // Compressor intake inlet + turbine blades
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46);
    ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(0.8, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
}

function drawBlockAndSump(ctx, x, y, w, h, blockCss, outline = '#070b14') {
  // Cast aluminum / iron engine block
  roundRectPath(ctx, x, y, w, h, 3);
  ctx.fillStyle = metallicGrad(ctx, x, y, x + w, y + h, blockCss);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Horizontal block casting ribs
  ctx.strokeStyle = shadeCss(blockCss, 0.55);
  ctx.lineWidth = 0.8;
  for (let ry = y + 3.5; ry < y + h - 2.5; ry += 3.2) {
    ctx.beginPath();
    ctx.moveTo(x + 2, ry);
    ctx.lineTo(x + w - 2, ry);
    ctx.stroke();
  }

  // Deep baffled oil pan sump
  const sumpY = y + h - 1;
  ctx.beginPath();
  ctx.moveTo(x + 2, sumpY);
  ctx.lineTo(x + w - 2, sumpY);
  ctx.lineTo(x + w - 5, sumpY + 6.5);
  ctx.lineTo(x + 5, sumpY + 6.5);
  ctx.closePath();
  ctx.fillStyle = metallicGrad(ctx, x, sumpY, x, sumpY + 7, '#334155');
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Oil pan cooling fins
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.7;
  for (let fx = x + 8; fx <= x + w - 8; fx += 4) {
    ctx.beginPath();
    ctx.moveTo(fx, sumpY + 1.5);
    ctx.lineTo(fx, sumpY + 5.2);
    ctx.stroke();
  }
}

function drawValveCover(ctx, x, y, w, h, valveCss, boltCount = 4, angleRad = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angleRad);
  roundRectPath(ctx, -w / 2, -h / 2, w, h, 2.5);
  ctx.fillStyle = metallicGrad(ctx, 0, -h / 2, 0, h / 2, valveCss);
  ctx.fill();
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Specular top bevel
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 1.1, w - 4, 1.3);

  // Coil-pack / fastener bolts
  ctx.fillStyle = '#e2e8f0';
  for (let i = 0; i < boltCount; i++) {
    const bx = -w / 2 + 3.2 + (i / Math.max(1, boltCount - 1)) * (w - 6.4);
    ctx.beginPath();
    ctx.arc(bx, 0.3, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExhaustRunners(ctx, x, y, count, side = -1, color = '#cbd5e1') {
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < count; i++) {
    const ry = y + i * 2.8;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.quadraticCurveTo(x + side * 6.5, ry + 1.2, x + side * 5.0, y + count * 2.4);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  for (let i = 0; i < count; i++) {
    const ry = y + i * 2.8;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.quadraticCurveTo(x + side * 6.5, ry + 1.2, x + side * 5.0, y + count * 2.4);
    ctx.stroke();
  }
}

// ==================== 15 DETAILED ENGINE ARCHITECTURE RENDERERS (60x48 BASE) ====================

const ENGINE_RENDERERS = {
  // Compact 3-Cylinder Turbo (GR Yaris G16E-GTS)
  i3(ctx, pal) {
    drawBlockAndSump(ctx, 18, 22, 26, 15, pal.B);
    // Cylinder head
    roundRectPath(ctx, 16, 15, 29, 8, 2);
    ctx.fillStyle = metallicGrad(ctx, 16, 15, 45, 23, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Red DOHC 3-cyl valve cover
    drawValveCover(ctx, 17, 8.5, 26, 7.5, pal.V, 3);
    // Side snail turbocharger
    drawExhaustRunners(ctx, 17, 17, 3, -1, '#94a3b8');
    drawTurboSnail(ctx, 12.5, 21.5, 5.4, pal.T, pal.V);
    // Front pulley & belt
    drawBelt(ctx, [[34, 24], [41, 27], [37, 34], [28, 33]]);
    drawPulley(ctx, 35, 31.5, 4.2, pal.G);
    drawPulley(ctx, 41, 26.5, 2.7, '#94a3b8');
    drawPulley(ctx, 33, 24.5, 2.5, pal.V);
  },

  // Naturally Aspirated DOHC Inline-4 (Honda K20A, B16B, F20C, 4A-GE)
  i4(ctx, pal) {
    drawBlockAndSump(ctx, 16, 22, 28, 15.5, pal.B);
    // Aluminum head
    roundRectPath(ctx, 14, 15, 32, 8, 2);
    ctx.fillStyle = metallicGrad(ctx, 14, 15, 46, 23, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 4-runner intake / ITBs peeking over right side
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = metallicGrad(ctx, 43, 12 + i * 2.5, 50, 14 + i * 2.5, '#e2e8f0');
      ctx.fillRect(44, 13 + i * 2.4, 6, 1.9);
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(44, 13 + i * 2.4, 6, 1.9);
    }
    // Tubular 4-1 headers on left
    drawExhaustRunners(ctx, 15, 16.5, 4, -1, '#e2e8f0');
    // Signature DOHC VTEC valve cover
    drawValveCover(ctx, 14.5, 7.5, 31, 8.2, pal.V, 4);
    // Exposed anodized twin cam gears + serpentine belt drive
    drawBelt(ctx, [[22, 12], [29, 12], [39, 25], [30, 33], [21, 27]]);
    drawPulley(ctx, 22.5, 12.2, 3.0, pal.G);
    drawPulley(ctx, 29.0, 12.2, 3.0, pal.G);
    drawPulley(ctx, 30.5, 31.5, 4.4, '#e2e8f0');
    drawPulley(ctx, 38.5, 25.5, 2.8, '#94a3b8');
  },

  // Turbocharged Inline-4 (4G63T Evo, 3S-GTE, SR20DET, K20C1)
  i4_turbo(ctx, pal) {
    drawBlockAndSump(ctx, 19, 22, 27, 15.5, pal.B);
    roundRectPath(ctx, 17, 15, 31, 8, 2);
    ctx.fillStyle = metallicGrad(ctx, 17, 15, 48, 23, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawValveCover(ctx, 17.5, 7.5, 30, 8.2, pal.V, 4);

    // Glowing stainless manifold + big side turbo snail + blue coupler charge pipe
    drawExhaustRunners(ctx, 18, 16.5, 4, -1, '#f59e0b');
    drawTurboSnail(ctx, 12.0, 21.0, 6.2, pal.T, '#38bdf8');
    // Polished intercooler charge pipe arching up
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(12, 14.5);
    ctx.quadraticCurveTo(12, 6.5, 21, 7.2);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Blue silicone coupler
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(15.5, 6.8, 3.5, 2.4);

    drawBelt(ctx, [[31, 24], [42, 26], [34, 33], [26, 30]]);
    drawPulley(ctx, 34, 31.5, 4.2, '#e2e8f0');
    drawPulley(ctx, 41.5, 26.2, 2.8, pal.V);
    drawPulley(ctx, 31, 24.5, 2.6, '#94a3b8');
  },

  // Inline-5 Rally / RS Turbo (Audi 20V Turbo, RS3 DAZA)
  i5(ctx, pal) {
    drawBlockAndSump(ctx, 16, 22, 33, 15.5, pal.B);
    roundRectPath(ctx, 14, 15, 36, 8, 2);
    ctx.fillStyle = metallicGrad(ctx, 14, 15, 50, 23, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Long 5-cylinder cam cover with 5 coil packs
    drawValveCover(ctx, 14.5, 7.2, 35, 8.2, pal.V, 5);
    // 5-runner Audi Quattro intake manifold on right
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(48.5, 11.5 + i * 2.1, 4.5, 1.5);
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(48.5, 11.5 + i * 2.1, 4.5, 1.5);
    }
    drawTurboSnail(ctx, 10.5, 21.0, 5.8, pal.T, '#f59e0b');
    drawBelt(ctx, [[27, 24], [43, 25], [35, 33]]);
    drawPulley(ctx, 35, 31.5, 4.3, '#e2e8f0');
    drawPulley(ctx, 43, 25.5, 2.8, pal.V);
    drawPulley(ctx, 27, 24.5, 2.8, '#94a3b8');
  },

  // Legendary Twin-Cam Inline-6 (2JZ-GTE, RB26DETT, BMW S58, Barra)
  i6(ctx, pal) {
    drawBlockAndSump(ctx, 15, 22, 36, 15.5, pal.B);
    roundRectPath(ctx, 13, 15, 39, 8, 2);
    ctx.fillStyle = metallicGrad(ctx, 13, 15, 52, 23, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Twin long DOHC cam covers (signature 2JZ / RB26 split valley!)
    drawValveCover(ctx, 13.5, 6.2, 38, 4.6, pal.V, 6);
    drawValveCover(ctx, 13.5, 11.2, 38, 4.4, pal.V, 6);

    // Massive Big-Single / Twin-Turbo snail with glowing stainless snail & charge pipe
    drawExhaustRunners(ctx, 14, 16, 4, -1, '#f59e0b');
    drawTurboSnail(ctx, 9.5, 20.5, 6.2, pal.T, '#ef4444');

    // Front anodized adjustable cam gears + harmonic damper
    drawBelt(ctx, [[22, 12], [29, 12], [44, 25], [34, 33], [22, 27]]);
    drawPulley(ctx, 22.5, 11.5, 3.0, '#38bdf8');
    drawPulley(ctx, 29.0, 11.5, 3.0, '#38bdf8');
    drawPulley(ctx, 34.0, 31.5, 4.5, '#e2e8f0');
    drawPulley(ctx, 44.5, 25.5, 2.9, '#94a3b8');
  },

  // Flat Boxer-4 with Top-Mount Intercooler (Subaru EJ207 STI / FA24F)
  boxer4(ctx, pal) {
    // Central crankcase
    drawBlockAndSump(ctx, 20, 20, 20, 17, pal.B);
    // Horizontal opposing cylinder heads & STI red valve covers sticking out LEFT & RIGHT!
    drawValveCover(ctx, 4.5, 19.5, 15.5, 11.5, pal.V, 2);
    drawValveCover(ctx, 40.0, 19.5, 15.5, 11.5, pal.V, 2);

    // Signature massive aluminum Top-Mount Intercooler (TMIC) sitting right on top!
    roundRectPath(ctx, 14, 6.5, 32, 11.5, 2.5);
    ctx.fillStyle = metallicGrad(ctx, 14, 6.5, 46, 18, '#e2e8f0');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Finned intercooler core bars + red STI stencil bar
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.8;
    for (let fy = 9; fy <= 15.5; fy += 2.1) {
      ctx.beginPath();
      ctx.moveTo(17, fy);
      ctx.lineTo(43, fy);
      ctx.stroke();
    }
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(25, 10.8, 10, 2.8);

    // Front timing belt + blue pulleys
    drawBelt(ctx, [[23, 23], [37, 23], [30, 33]]);
    drawPulley(ctx, 30, 31.5, 4.2, '#38bdf8');
    drawPulley(ctx, 23, 23.5, 2.8, '#e2e8f0');
    drawPulley(ctx, 37, 23.5, 2.8, '#e2e8f0');
  },

  // Porsche Mezger / GT2 Flat-6 with Iconic Central Cooling Fan!
  flat6(ctx, pal) {
    // Wide opposing horizontally-mounted Flat-6 crankcase
    drawBlockAndSump(ctx, 19, 21, 22, 16, pal.B);
    // Long wide flat cylinder banks left & right
    drawValveCover(ctx, 3.0, 18.5, 16.5, 12.0, pal.V, 3);
    drawValveCover(ctx, 40.5, 18.5, 16.5, 12.0, pal.V, 3);

    // Twin upper intake plenums feeding left & right banks
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(9, 18.5); ctx.quadraticCurveTo(14, 10, 22, 12);
    ctx.moveTo(51, 18.5); ctx.quadraticCurveTo(46, 10, 38, 12);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Unmistakable central circular Porsche Cooling Fan Shroud & 11-blade fan!
    ctx.beginPath();
    ctx.arc(30, 15.5, 9.2, 0, Math.PI * 2);
    ctx.fillStyle = metallicGrad(ctx, 21, 6.5, 39, 24.5, '#e2e8f0');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(30, 15.5, 7.0, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = pal.V;
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(30, 15.5);
      ctx.lineTo(30 + Math.cos(a) * 6.5, 15.5 + Math.sin(a) * 6.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(30, 15.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Belt connecting fan to lower crank pulley
    drawBelt(ctx, [[27, 17], [33, 17], [34, 31], [26, 31]]);
    drawPulley(ctx, 30, 31.5, 4.2, '#e2e8f0');
  },

  // Mazda 13B-REW Wankel Rotary (RX-7)
  rotary(ctx, pal) {
    // Deep compact sump
    drawBlockAndSump(ctx, 20, 29, 20, 8, '#334155');
    // Unmistakable rounded-triangle / epitrochoid aluminum Wankel rotor housing!
    ctx.beginPath();
    ctx.ellipse(30, 22, 13.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = metallicGrad(ctx, 16, 10, 44, 34, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner glowing triangular Wankel Rotor cutaway emblem!
    ctx.beginPath();
    ctx.moveTo(30, 13.5);
    ctx.quadraticCurveTo(39, 20, 37.5, 27.5);
    ctx.quadraticCurveTo(30, 30.5, 22.5, 27.5);
    ctx.quadraticCurveTo(21, 20, 30, 13.5);
    ctx.closePath();
    ctx.fillStyle = metallicGrad(ctx, 22, 13, 38, 29, pal.V);
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Eccentric shaft center pulley
    drawPulley(ctx, 30, 22.5, 4.2, '#facc15');

    // Signature curved cast-aluminum RX-7 twin-turbo upper intake elbow
    roundRectPath(ctx, 19, 6.2, 22, 6.2, 3);
    ctx.fillStyle = metallicGrad(ctx, 19, 6.2, 41, 12.4, '#e2e8f0');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Twin-turbo side snail
    drawTurboSnail(ctx, 11.5, 22.5, 5.5, pal.T, '#ef4444');
  },

  // Mazda 787B R26B Le Mans 4-Rotor (4 Towering Brass Velocity Trumpets!)
  rotary4(ctx, pal) {
    drawBlockAndSump(ctx, 12, 26, 36, 11.5, pal.B);
    // 4 stacked aluminum rotor kegs (Renown orange & green accents!)
    for (let i = 0; i < 4; i++) {
      const rx = 12.5 + i * 8.8;
      roundRectPath(ctx, rx, 16.5, 8.2, 12.5, 2);
      ctx.fillStyle = metallicGrad(ctx, rx, 16.5, rx + 8, 29, i % 2 === 0 ? pal.V : pal.G);
      ctx.fill();
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Gleaming brass/gold variable-length Le Mans velocity trumpet stack!
      ctx.fillStyle = metallicGrad(ctx, rx + 1, 5, rx + 7, 17, '#facc15');
      ctx.beginPath();
      ctx.moveTo(rx + 0.8, 6.5);
      ctx.lineTo(rx + 7.4, 6.5);
      ctx.lineTo(rx + 6.0, 16.8);
      ctx.lineTo(rx + 2.2, 16.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 1.0;
      ctx.stroke();
      // Trumpet rim opening
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx + 1.4, 5.6, 5.4, 1.5);
    }
    drawPulley(ctx, 30, 32.5, 4.4, '#facc15');
    drawPulley(ctx, 20, 30.0, 2.5, '#e2e8f0');
    drawPulley(ctx, 40, 30.0, 2.5, '#e2e8f0');
  },

  // Twin-Turbo V6 (Nissan VR38DETT GT-R, Alfa 690T, VR30DDTT)
  v6(ctx, pal) {
    drawBlockAndSump(ctx, 17, 22, 26, 15.5, pal.B);
    // Symmetrical 60° angled V6 cam covers
    drawValveCover(ctx, 7.5, 11.0, 18.5, 7.0, pal.V, 3, -0.42);
    drawValveCover(ctx, 34.0, 11.0, 18.5, 7.0, pal.V, 3, 0.42);

    // Sculpted central twin-plenum Y-intake manifold (VR38DETT style!)
    roundRectPath(ctx, 21.5, 8.2, 17, 10.5, 3);
    ctx.fillStyle = metallicGrad(ctx, 21.5, 8.2, 38.5, 18.7, pal.G);
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = pal.V;
    ctx.fillRect(25, 11.5, 10, 2.2);

    // Dual symmetrical twin-turbo snails
    drawTurboSnail(ctx, 9.5, 23.0, 4.8, pal.T, '#38bdf8');
    drawTurboSnail(ctx, 50.5, 23.0, 4.8, pal.T, '#38bdf8');

    // Front serpentine drive
    drawBelt(ctx, [[22, 23], [38, 23], [30, 34]]);
    drawPulley(ctx, 30, 31.8, 4.4, '#e2e8f0');
    drawPulley(ctx, 22.5, 23.5, 2.7, '#94a3b8');
    drawPulley(ctx, 37.5, 23.5, 2.7, '#94a3b8');
  },

  // High-Revving NA / Flat-Plane / Twin-Turbo V8 (Ferrari F136/F40, LS7/LT6, Coyote/Voodoo, Jesko)
  v8(ctx, pal) {
    drawBlockAndSump(ctx, 16, 22, 28, 15.5, pal.B);
    // Tubular V8 exhaust headers sweeping out both sides
    drawExhaustRunners(ctx, 15, 18, 4, -1, '#e2e8f0');
    drawExhaustRunners(ctx, 45, 18, 4, 1, '#e2e8f0');

    // Wide muscular 90° V8 angled valve covers
    drawValveCover(ctx, 5.5, 10.8, 20.5, 7.4, pal.V, 4, -0.48);
    drawValveCover(ctx, 34.0, 10.8, 20.5, 7.4, pal.V, 4, 0.48);

    // Sculpted central 8-runner intake plenum / Ferrari-style twin airbox
    roundRectPath(ctx, 20.5, 7.5, 19, 11.5, 3);
    ctx.fillStyle = metallicGrad(ctx, 20.5, 7.5, 39.5, 19.0, pal.G);
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    // Intake ribs
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    for (let rx = 23.5; rx <= 36.5; rx += 3.2) {
      ctx.beginPath();
      ctx.moveTo(rx, 9.0);
      ctx.lineTo(rx, 17.2);
      ctx.stroke();
    }

    // Serpentine belt & front billet pulleys
    drawBelt(ctx, [[21, 22.5], [39, 22.5], [35, 32], [25, 32]]);
    drawPulley(ctx, 30, 31.8, 4.5, '#e2e8f0');
    drawPulley(ctx, 21.5, 23.0, 2.8, pal.V);
    drawPulley(ctx, 38.5, 23.0, 2.8, pal.V);
  },

  // Towering Supercharged V8 (Hellcat HEMI, Demon 170, GT500 Predator, LT4, Top-Fuel 500ci HEMI!)
  v8_sc(ctx, pal) {
    drawBlockAndSump(ctx, 16, 23, 28, 14.5, pal.B);
    drawExhaustRunners(ctx, 15, 19, 4, -1, '#e2e8f0');
    drawExhaustRunners(ctx, 45, 19, 4, 1, '#e2e8f0');

    // Muscular HEMI / V8 angled valve covers
    drawValveCover(ctx, 5.5, 13.5, 19.5, 7.0, pal.V, 4, -0.45);
    drawValveCover(ctx, 35.0, 13.5, 19.5, 7.0, pal.V, 4, 0.45);

    // MASSIVE ribbed metallic Supercharger Blower case in the V-valley!
    roundRectPath(ctx, 18.5, 8.2, 23, 11.5, 2.5);
    ctx.fillStyle = metallicGrad(ctx, 18.5, 8.2, 41.5, 19.7, '#cbd5e1');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Cooling fins on supercharger case
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.85;
    for (let fy = 10.2; fy <= 17.2; fy += 2.2) {
      ctx.beginPath();
      ctx.moveTo(20.5, fy);
      ctx.lineTo(39.5, fy);
      ctx.stroke();
    }

    // Iconic Chrome Bug-Catcher / Triple-Butterfly Intake Scoop perched on top!
    roundRectPath(ctx, 19.5, 2.4, 21, 6.2, 2.2);
    ctx.fillStyle = metallicGrad(ctx, 19.5, 2.4, 40.5, 8.6, '#f8fafc');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    // 3 glowing red butterfly throttle plates!
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(24.0 + i * 6.0, 5.5, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Wide cogged blower drive belt connecting top snout pulley straight to crank pulley!
    drawBelt(ctx, [[27, 14], [33, 14], [34.5, 32], [25.5, 32]]);
    drawPulley(ctx, 30, 14.5, 3.6, '#facc15');
    drawPulley(ctx, 30, 31.8, 4.6, '#e2e8f0');
    drawPulley(ctx, 21.5, 25.5, 2.4, '#94a3b8');
    drawPulley(ctx, 38.5, 25.5, 2.4, '#94a3b8');
  },

  // Exotic Screaming V10 (Lexus LFA, Carrera GT, Huracan/R8, Viper ACR, F1 3.0L V10)
  v10(ctx, pal) {
    drawBlockAndSump(ctx, 14, 22.5, 32, 15, pal.B);
    drawExhaustRunners(ctx, 13, 17.5, 5, -1, '#facc15');
    drawExhaustRunners(ctx, 47, 17.5, 5, 1, '#facc15');

    // Wide sculpted exotic V10 cam banks
    drawValveCover(ctx, 4.5, 10.5, 21, 7.2, pal.V, 5, -0.46);
    drawValveCover(ctx, 34.5, 10.5, 21, 7.2, pal.V, 5, 0.46);

    // Twin sculpted carbon/titanium velocity plenums with 10 intake trumpets
    roundRectPath(ctx, 17.5, 5.5, 25, 12.5, 3);
    ctx.fillStyle = metallicGrad(ctx, 17.5, 5.5, 42.5, 18.0, '#334155');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    // 5+5 gold/silver intake runners
    for (let i = 0; i < 5; i++) {
      const ix = 20.0 + i * 4.5;
      ctx.fillStyle = pal.G;
      ctx.fillRect(ix, 7.2, 2.5, 4.2);
      ctx.fillRect(ix, 12.4, 2.5, 4.2);
    }

    drawBelt(ctx, [[20, 23], [40, 23], [30, 34]]);
    drawPulley(ctx, 30, 31.8, 4.5, '#facc15');
    drawPulley(ctx, 20.5, 23.5, 2.8, '#e2e8f0');
    drawPulley(ctx, 39.5, 23.5, 2.8, '#e2e8f0');
  },

  // Majestic Exotic V12 (Ferrari F140, McLaren F1 Gold-Foil S70/2, Lambo L539, Pagani M120)
  v12(ctx, pal) {
    drawBlockAndSump(ctx, 13, 22.5, 34, 15, pal.B);
    drawExhaustRunners(ctx, 12, 16.5, 5, -1, '#facc15');
    drawExhaustRunners(ctx, 48, 16.5, 5, 1, '#facc15');

    // Ultra-wide 60° V12 cam covers
    drawValveCover(ctx, 3.0, 9.5, 22.5, 7.5, pal.V, 6, -0.44);
    drawValveCover(ctx, 34.5, 9.5, 22.5, 7.5, pal.V, 6, 0.44);

    // Majestic dual-plenum V12 intake + central gold/carbon collector bridge!
    roundRectPath(ctx, 16.0, 4.5, 28, 13.5, 3.5);
    ctx.fillStyle = metallicGrad(ctx, 16.0, 4.5, 44.0, 18.0, pal.G);
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Central V12 carbon spine + 6 pairs of sculpted runners
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28.2, 5.5, 3.6, 11.5);
    ctx.fillStyle = pal.V;
    ctx.fillRect(29.0, 6.2, 2.0, 10.0);
    for (let i = 0; i < 6; i++) {
      const ry = 6.2 + i * 1.85;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(18.5, ry, 8.2, 1.0);
      ctx.fillRect(33.3, ry, 8.2, 1.0);
    }

    drawBelt(ctx, [[19, 23], [41, 23], [30, 34]]);
    drawPulley(ctx, 30, 31.8, 4.6, '#facc15');
    drawPulley(ctx, 19.5, 23.5, 2.8, pal.V);
    drawPulley(ctx, 40.5, 23.5, 2.8, pal.V);
  },

  // Monstrous Quad-Turbo W16 (Bugatti Chiron / Veyron 8.0L W16!)
  w16(ctx, pal) {
    drawBlockAndSump(ctx, 14, 22, 32, 15.5, '#1e293b');

    // Massive 4-bank W-angle cylinder covers
    drawValveCover(ctx, 5.5, 12.5, 19, 6.8, pal.V, 4, -0.5);
    drawValveCover(ctx, 35.5, 12.5, 19, 6.8, pal.V, 4, 0.5);

    // Twin iconic polished Bugatti blue-carbon central intake plenums!
    roundRectPath(ctx, 18.5, 5.5, 10.5, 14.5, 3);
    ctx.fillStyle = metallicGrad(ctx, 18.5, 5.5, 29, 20, '#38bdf8');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    roundRectPath(ctx, 31.0, 5.5, 10.5, 14.5, 3);
    ctx.fillStyle = metallicGrad(ctx, 31.0, 5.5, 41.5, 20, '#38bdf8');
    ctx.fill();
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Central Bugatti carbon weave ridge
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28.5, 6.5, 3.0, 12.5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(29.3, 8.0, 1.4, 9.5);

    // FOUR visible gleaming quad-turbocharger snails (2 upper + 2 lower)!
    drawTurboSnail(ctx, 10.0, 10.5, 4.8, pal.T, '#38bdf8');
    drawTurboSnail(ctx, 50.0, 10.5, 4.8, pal.T, '#38bdf8');
    drawTurboSnail(ctx, 9.5, 24.5, 5.0, pal.T, '#facc15');
    drawTurboSnail(ctx, 50.5, 24.5, 5.0, pal.T, '#facc15');

    // Billet front pulley assembly
    drawBelt(ctx, [[22, 23], [38, 23], [30, 34]]);
    drawPulley(ctx, 30, 31.8, 4.6, '#38bdf8');
    drawPulley(ctx, 22, 23.5, 2.7, '#facc15');
    drawPulley(ctx, 38, 23.5, 2.7, '#facc15');
  },
};

/**
 * Render a 2x HiDPI mechanical engine illustration (120x96 px) onto a Phaser CanvasTexture.
 */
export function renderEngineSpriteCanvas(scene, key, layout, palette, width = 120, height = 96) {
  if (!scene?.textures) return null;
  if (scene.textures.exists(key)) return key;

  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.scale(width / 60, height / 48);

  // Subtle ambient studio shadow below oil pan
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(30, 44.5, 19, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const renderer = ENGINE_RENDERERS[layout] || ENGINE_RENDERERS.i4;
  renderer(ctx, palette);
  drawSpecPlate(ctx, palette);

  ctx.restore();
  canvasTex.refresh();
  return key;
}

// Small engine-code badge under the engine (e.g. "RB26DETT", "HELLCAT") in the engine's signature colour.
function drawSpecPlate(ctx, palette) {
  const tag = palette && palette.tag;
  if (!tag) return;
  ctx.save();
  ctx.font = 'bold 3.6px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.min(34, ctx.measureText(tag).width + 5);
  roundRectPath(ctx, 30 - w / 2, 42.8, w, 5, 1.2);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
  ctx.fill();
  ctx.strokeStyle = palette.tagColor || '#e2e8f0';
  ctx.lineWidth = 0.55;
  ctx.stroke();
  ctx.fillStyle = palette.tagColor || '#e2e8f0';
  ctx.fillText(tag, 30, 45.4);
  ctx.restore();
}

/**
 * Render a 2x HiDPI Crate Engine (144x132 px): the detailed mechanical engine mounted
 * on a 3D wooden shipping skid pallet with rarity corner brackets & steel straps.
 */
export function renderCrateEngineSpriteCanvas(scene, key, layout, palette, rarityColor = '#f59e0b', width = 144, height = 132) {
  if (!scene?.textures) return null;
  if (scene.textures.exists(key)) return key;

  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.scale(width / 72, height / 66);

  // 1. Back wooden crate support frame
  roundRectPath(ctx, 4, 34, 64, 16, 2.5);
  ctx.fillStyle = metallicGrad(ctx, 4, 34, 4, 50, '#78350f');
  ctx.fill();
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Subtle rarity backlight halo behind the engine
  const halo = ctx.createRadialGradient(36, 26, 4, 36, 26, 28);
  halo.addColorStop(0, `${rarityColor}44`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(4, 2, 64, 46);

  // 2. Render the exact mechanical engine centered on the pallet
  ctx.save();
  ctx.translate(6, 2);
  const renderer = ENGINE_RENDERERS[layout] || ENGINE_RENDERERS.i4;
  renderer(ctx, palette);
  ctx.restore();

  // 3. Heavy-duty front wooden shipping pallet & steel corner brackets
  roundRectPath(ctx, 3, 46, 66, 15, 2);
  ctx.fillStyle = metallicGrad(ctx, 3, 46, 3, 61, '#b45309');
  ctx.fill();
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Wood plank seam & top deck highlight
  ctx.fillStyle = '#d97706';
  ctx.fillRect(4.5, 47.2, 63, 3.0);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(4, 51.5);
  ctx.lineTo(68, 51.5);
  ctx.stroke();

  // Forklift cutouts
  ctx.fillStyle = '#090d16';
  ctx.fillRect(14, 54.5, 15, 6.0);
  ctx.fillRect(43, 54.5, 15, 6.0);

  // Rarity-colored steel corner brackets & center crate shipping plate
  ctx.fillStyle = rarityColor;
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.0;
  ctx.fillRect(3.5, 46.5, 6.5, 10.5);
  ctx.strokeRect(3.5, 46.5, 6.5, 10.5);
  ctx.fillRect(62.0, 46.5, 6.5, 10.5);
  ctx.strokeRect(62.0, 46.5, 6.5, 10.5);

  // Center metallic spec badge
  roundRectPath(ctx, 29, 49.5, 14, 5.5, 1.2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = rarityColor;
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.fillStyle = rarityColor;
  ctx.fillRect(31.5, 51.5, 9, 1.5);

  ctx.restore();
  canvasTex.refresh();
  return key;
}

export const ENGINE_ARCHITECTURES = Object.keys(ENGINE_RENDERERS);
