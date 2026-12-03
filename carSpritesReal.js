// carSpritesReal.js
// Extra model-accurate replicas of real-world cars (facing RIGHT, 96x36 grid):
// Buick GNX, Nissan R32 GT-R, Toyota Supra Mk4, 'Cuda 426 Hemi, Ferrari F40 LM, Toyota AE86.
// Shares the drawing helpers exported by carSprites.js.

import {
  drawBodyShell, drawGlass, drawMirror, drawExhaust, drawWheel, drawFactoryWing, drawDoorSeam,
} from './carSprites.js';

function lights(ctx, p, { headX, headY, headW = 4, headH = 2, tailX, tailY, tailW = 4, tailH = 2.4 }) {
  ctx.fillStyle = p.headlight;
  ctx.fillRect(headX, headY, headW, headH);
  ctx.fillStyle = p.tail;
  ctx.fillRect(tailX, tailY, tailW, tailH);
  ctx.fillStyle = p.tailBright;
  ctx.fillRect(tailX + 0.5, tailY + 0.4, tailW - 1, 0.7);
}

export const REAL_RENDERERS = {
  // '87 BUICK REGAL GRAND NATIONAL GNX: formal boxy notchback, flat roof, hood-mounted intercooler scoop
  gnx(ctx, p) {
    drawBodyShell(ctx, [
      [8.5, 27.4], [8, 18.2], [10, 16.0], [20, 15.6], [25.5, 10.6], [53, 10.4],
      [60.5, 15.4], [82, 16.2], [88.5, 17.8], [90, 22.5], [89.5, 27.2], [84, 28.6], [13, 28.6],
    ], p, 10.4, 28.6, 17.2);
    drawGlass(ctx, [[27, 15.4], [28.5, 11.4], [52, 11.3], [58.6, 15.5]], p, [[41.5, 11.4, 41, 15.4]]);
    // Hood intercooler scoop + side fender vents + chrome belt trim
    ctx.fillStyle = p.trim;
    ctx.fillRect(68, 14.3, 9.5, 2.0);
    ctx.fillStyle = p.deep;
    ctx.fillRect(69, 14.8, 7.5, 0.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(9, 17.2, 80, 0.7);
    ctx.fillStyle = p.trim;
    for (let i = 0; i < 3; i++) ctx.fillRect(63 + i * 1.6, 19.6, 0.9, 3.6);
    // Blacked-out grille + sealed-beam rectangular headlights + wide red tail bar
    ctx.fillStyle = p.trim;
    ctx.fillRect(86.5, 22.0, 3.5, 3.4);
    lights(ctx, p, { headX: 86.2, headY: 18.8, headW: 3.6, headH: 2.6, tailX: 8.4, tailY: 18.4, tailW: 3.4, tailH: 3.4 });
    ctx.fillStyle = p.chrome;
    ctx.fillRect(87.2, 25.4, 3.6, 1.8);
    ctx.fillRect(7.3, 25.4, 3.6, 1.8);
    drawExhaust(ctx, 6.2, 26.4, false);
    drawDoorSeam(ctx, 37, 16.0, 58, 27, p, 40, 17.8);
    drawWheel(ctx, 23, 26.2, 6.4, p, { caliper: null, spokes: 5, rimRatio: 0.62 });
    drawWheel(ctx, 73.5, 26.2, 6.4, p, { caliper: null, spokes: 5, rimRatio: 0.62 });
    return { x: 10, y: 15.6 };
  },

  // NISSAN SKYLINE GT-R R32: compact boxy coupe, flared haunches, round quad taillights, tall rear wing
  r32(ctx, p) {
    drawBodyShell(ctx, [
      [8.5, 27.2], [8, 19.6], [9.5, 16.8], [19, 16.4], [26.5, 10.8], [50, 10.6],
      [60, 16.0], [79, 17.2], [87.5, 19.6], [90, 23.5], [89.5, 27.0], [84, 28.8], [13, 28.8],
    ], p, 10.6, 28.8, 17.8);
    drawGlass(ctx, [[28.0, 16.0], [30.0, 11.5], [49.2, 11.4], [58.2, 16.0]], p, [[41.5, 11.5, 40.8, 16.0]]);
    drawMirror(ctx, 58.6, 15.6, p.body, p.outline);
    // Front fender vent, side skirt + front lip
    ctx.fillStyle = p.trim;
    ctx.fillRect(64.5, 20.0, 4.0, 1.3);
    ctx.fillRect(64.5, 22.0, 4.0, 1.0);
    ctx.fillRect(30, 26.4, 31, 1.4);
    ctx.fillRect(84.5, 26.8, 6.5, 1.5);
    // Quad round taillights (GT-R signature) + slim headlights
    ctx.fillStyle = p.tail;
    ctx.beginPath();
    ctx.arc(10.0, 19.4, 1.5, 0, Math.PI * 2);
    ctx.arc(13.2, 19.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.tailBright;
    ctx.fillRect(9.5, 19.0, 1, 1);
    ctx.fillRect(12.7, 19.0, 1, 1);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.2, 19.8, 5.4, 2.0);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(85.2, 23.6, 4.4, 2.0);
    drawExhaust(ctx, 6.4, 26.2, true);
    drawFactoryWing(ctx, 6.5, 11.6, 17.5, 12.0, [[9.5, 12.2, 16.8], [15, 12.2, 16.4]], p.body, p.outline);
    drawDoorSeam(ctx, 36, 16.6, 58, 27, p, 41, 18.0);
    drawWheel(ctx, 23, 26.4, 6.6, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    drawWheel(ctx, 73.5, 26.4, 6.6, p, { caliper: '#ef4444', spokes: 5, wideArch: true });
    return { x: 10, y: 12.0 };
  },

  // TOYOTA SUPRA MK4 (A80): rounded long-roof fastback, huge rear wing, round taillights, hood vents
  supra(ctx, p) {
    drawBodyShell(ctx, [
      [8.5, 27.0], [8, 21.0], [9.5, 18.0], [17, 16.4], [27, 11.4], [41, 9.8], [52, 10.4],
      [63, 16.2], [80, 17.2], [88, 19.8], [90.5, 24.0], [89.5, 27.4], [84, 28.8], [13, 28.8],
    ], p, 9.8, 28.8, 17.6);
    drawGlass(ctx, [[22.5, 16.0], [29.0, 12.0], [41, 10.7], [51, 11.2], [61.0, 16.2]], p, [[42.5, 10.8, 42.0, 16.1]]);
    drawMirror(ctx, 60.4, 15.6, p.body, p.outline);
    // Twin hood vents, side crease and low front splitter
    ctx.fillStyle = p.trim;
    ctx.fillRect(69, 15.4, 4.4, 1.2);
    ctx.fillRect(75, 15.8, 4.4, 1.2);
    ctx.strokeStyle = p.deep;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(14, 21.2);
    ctx.lineTo(86, 22.2);
    ctx.stroke();
    ctx.fillStyle = p.trim;
    ctx.fillRect(84.5, 26.6, 6.8, 1.6);
    // Round dual taillights
    ctx.fillStyle = p.tail;
    ctx.beginPath();
    ctx.arc(10.3, 19.8, 1.5, 0, Math.PI * 2);
    ctx.arc(13.6, 19.6, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.5, 20.4, 5.2, 1.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(86.5, 24.0, 3.6, 1.6);
    drawExhaust(ctx, 6.6, 26.0, true);
    drawFactoryWing(ctx, 5.0, 11.6, 19.5, 12.0, [[9.5, 12.2, 17.6], [15, 12.2, 16.8]], p.carbon, p.outline);
    drawDoorSeam(ctx, 34, 16.6, 59, 27, p, 40, 18.0);
    drawWheel(ctx, 23, 26.3, 6.7, p, { caliper: '#f59e0b', spokes: 6 });
    drawWheel(ctx, 73.5, 26.3, 6.7, p, { caliper: '#f59e0b', spokes: 6 });
    return { x: 11, y: 12.0 };
  },

  // 1970 PLYMOUTH HEMI 'CUDA: long hood, black shaker scoop, hockey-stick stripe, chrome bumpers
  cuda(ctx, p) {
    drawBodyShell(ctx, [
      [8.5, 27.2], [8, 20.0], [10, 17.0], [20, 16.0], [31, 11.0], [48, 10.6],
      [58, 14.8], [66, 16.4], [84, 17.0], [89.5, 19.4], [90, 26.8], [84, 28.6], [13, 28.6],
    ], p, 10.6, 28.6, 17.4);
    drawGlass(ctx, [[27.5, 15.8], [33.5, 11.7], [47.5, 11.6], [56.5, 15.5]], p, [[42.5, 11.7, 42.0, 15.6]]);
    // Matte black hood center + big shaker scoop
    ctx.fillStyle = p.trim;
    ctx.fillRect(66, 15.4, 20, 1.0);
    ctx.fillRect(69, 12.8, 8.2, 3.4);
    ctx.fillStyle = p.deep;
    ctx.fillRect(70, 13.4, 6.4, 1.4);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(69, 12.4, 8.2, 0.6);
    // Hockey-stick side stripe sweeping to the rear quarter + Hemi badge
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.moveTo(64, 21.0);
    ctx.lineTo(26, 21.0);
    ctx.lineTo(20, 18.4);
    ctx.lineTo(20, 19.6);
    ctx.lineTo(26, 22.4);
    ctx.lineTo(64, 22.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.chrome;
    ctx.fillRect(56, 18.4, 3.2, 1.0);
    // Chrome bumpers, round headlights, rear spoiler tab
    ctx.fillStyle = p.chrome;
    ctx.fillRect(87.6, 25.0, 3.8, 2.4);
    ctx.fillRect(7.0, 25.0, 3.8, 2.4);
    ctx.beginPath();
    ctx.arc(86.8, 20.6, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = p.headlight;
    ctx.fill();
    ctx.fillStyle = p.tail;
    ctx.fillRect(8.4, 19.2, 3.2, 2.6);
    ctx.fillStyle = p.trim;
    ctx.fillRect(9, 15.2, 7, 1.2);
    drawExhaust(ctx, 6.0, 26.6, false);
    drawDoorSeam(ctx, 36, 16.2, 59, 26.8, p, 41, 17.8);
    drawWheel(ctx, 23, 26.2, 6.7, p, { caliper: null, spokes: 5 });
    drawWheel(ctx, 73.5, 26.3, 6.6, p, { caliper: null, spokes: 5 });
    return { x: 11, y: 15.4 };
  },

  // FERRARI F40: ultra-low wedge, pointed nose, steep windscreen, flat louvered engine deck,
  // integrated tail wing, black sills, door NACA scoop, yellow prancing-horse badge, 5-hole centre-lock wheels
  f40(ctx, p) {
    drawBodyShell(ctx, [
      [8, 26.6], [7.6, 15.4], [14, 14.6], [30, 13.6], [36, 11.4], [42, 9.8], [51, 10.0],
      [62, 17.6], [74, 19.8], [85, 22.8], [91.5, 25.2], [89.5, 27.9], [83, 28.8], [13, 28.8],
    ], p, 9.8, 28.8, 19.4);
    // Small glasshouse set far forward + side window
    drawGlass(ctx, [[36.5, 17.4], [41, 10.8], [51, 10.8], [60.5, 17.6]], p, [[47.0, 10.9, 46.6, 17.4]]);
    // Plexiglass engine cover with louvres running to the tail
    ctx.fillStyle = p.glassTop;
    ctx.fillRect(14, 14.6, 22, 3.2);
    ctx.fillStyle = p.trim;
    for (let i = 0; i < 8; i++) ctx.fillRect(15.2 + i * 2.7, 14.8, 1.5, 2.8);
    // Integrated tail wing (body colour) with black end plates
    ctx.fillStyle = p.deep;
    ctx.fillRect(7.0, 11.8, 14.5, 2.4);
    ctx.fillStyle = p.body;
    ctx.fillRect(7.0, 11.2, 14.5, 1.4);
    ctx.fillStyle = p.trim;
    ctx.fillRect(6.6, 10.8, 1.2, 4.6);
    ctx.fillRect(20.8, 10.8, 1.2, 4.6);
    // Rear fender air extractors + black sills + front splitter
    ctx.fillStyle = p.trim;
    for (let i = 0; i < 3; i++) ctx.fillRect(14 + i * 2.6, 19.2, 1.7, 3.4);
    ctx.fillRect(14, 26.4, 70, 1.8);
    ctx.fillRect(84, 27.0, 8, 1.4);
    // Door NACA duct + side mirror
    ctx.beginPath();
    ctx.moveTo(47, 20.8);
    ctx.lineTo(56, 22.6);
    ctx.lineTo(56, 25.6);
    ctx.lineTo(47, 25.6);
    ctx.closePath();
    ctx.fill();
    drawMirror(ctx, 57.6, 17.2, p.body, p.outline);
    // Pop-up headlight cover, grille slit and Ferrari yellow shield badge
    ctx.fillStyle = p.headlight;
    ctx.fillRect(79.5, 20.8, 3.8, 1.5);
    ctx.fillStyle = p.trim;
    ctx.fillRect(86.0, 24.0, 4.8, 1.2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(70.0, 20.4, 2.4, 2.6);
    ctx.fillStyle = p.outline;
    ctx.fillRect(70.8, 21.2, 0.8, 1.2);
    // Quad round tail-lights + twin tailpipes
    ctx.fillStyle = p.tail;
    ctx.beginPath();
    ctx.arc(10.0, 19.2, 1.3, 0, Math.PI * 2);
    ctx.arc(10.0, 22.4, 1.3, 0, Math.PI * 2);
    ctx.arc(13.2, 19.2, 1.3, 0, Math.PI * 2);
    ctx.arc(13.2, 22.4, 1.3, 0, Math.PI * 2);
    ctx.fill();
    drawExhaust(ctx, 5.6, 26.0, true);
    drawWheel(ctx, 22.5, 26.3, 6.8, p, { caliper: '#facc15', spokes: 5, centerLock: true, wideArch: true });
    drawWheel(ctx, 74, 26.3, 6.4, p, { caliper: '#facc15', spokes: 5, centerLock: true });
    return null;
  },

  // TOYOTA AE86 SPRINTER TRUENO: tiny boxy hatch-coupe, flip-up headlights, panda two-tone
  ae86(ctx, p) {
    drawBodyShell(ctx, [
      [9, 27.4], [8.5, 19.6], [10.5, 17.0], [22, 16.6], [28, 11.2], [49, 11.0],
      [58, 16.2], [78, 17.0], [86.5, 19.2], [88.5, 23.0], [88.5, 27.2], [83, 28.6], [14, 28.6],
    ], p, 11.0, 28.6, 18.0);
    drawGlass(ctx, [[29.5, 15.8], [31.0, 12.0], [48.5, 11.9], [56.0, 16.0]], p, [[41.0, 12.0, 40.5, 15.9]]);
    drawMirror(ctx, 57.0, 15.6, p.body, p.outline);
    // Panda lower-half: black door sills + hood centre and bumpers
    ctx.fillStyle = p.trim;
    ctx.fillRect(13, 22.4, 71, 4.2);
    ctx.fillRect(65, 16.8, 18, 1.0);
    // Flip-up headlights (raised) and boxy tail lamps
    ctx.fillStyle = p.chrome;
    ctx.fillRect(82.0, 17.0, 4.6, 1.4);
    ctx.fillStyle = p.headlight;
    ctx.fillRect(83.0, 19.2, 4.0, 2.2);
    ctx.fillStyle = p.tail;
    ctx.fillRect(9.2, 18.6, 3.6, 2.8);
    ctx.fillStyle = p.chrome;
    ctx.fillRect(86.6, 24.4, 3.0, 1.8);
    ctx.fillRect(7.8, 24.4, 3.0, 1.8);
    // Rear hatch spoiler lip
    ctx.fillStyle = p.trim;
    ctx.fillRect(10, 15.6, 6, 1.0);
    drawExhaust(ctx, 6.4, 26.4, false);
    drawDoorSeam(ctx, 36, 16.4, 56, 26.5, p, 39, 17.9);
    drawWheel(ctx, 24, 26.2, 6.2, p, { caliper: null, spokes: 5, rimRatio: 0.62 });
    drawWheel(ctx, 72.5, 26.2, 6.2, p, { caliper: null, spokes: 5, rimRatio: 0.62 });
    return { x: 11, y: 15.8 };
  },
};
