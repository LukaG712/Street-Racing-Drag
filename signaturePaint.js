// signaturePaint.js - factory paint colours for the real-world cars (car id -> 0xRRGGBB).
// Used whenever a car has no custom paint saved. Pure data.

export const SIGNATURE_PAINT = {
  12: 0x1d4ed8, // Apex GTR: Bayside Blue
  16: 0xf5f5f5, // Civic EK9 Type R: Championship White
  17: 0xe2e8f0, // 240SX S13: Super White
  18: 0xc81e1e, // RX-7 FD3S: Vintage Red
  19: 0x1d4ed8, // M3 E46 GTR: Estoril Blue
  20: 0x6b7280, // RS6 Avant: Nardo Grey
  21: 0x6d28d9, // Challenger Hellcat: Plum Crazy
  22: 0xfacc15, // Corvette C8 Z06: Accelerate Yellow
  23: 0xf5f5f5, // 911 GT2 RS: White
  24: 0x84cc16, // Huracan: Verde Mantis
};

export function getSignaturePaint(carId) {
  return SIGNATURE_PAINT[Number(carId)] ?? null;
}
