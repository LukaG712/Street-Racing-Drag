// cosmetics.js
// Pixel Car Racer-style Aero Spoilers / Wings and Neon Underglow kits.

export const SPOILER_STYLES = [
  { id: 'none', name: 'Stock Decklid', price: 0, accentColor: '#94a3b8' },
  { id: 'lip', name: 'Street Ducktail Lip', price: 650, accentColor: '#38bdf8' },
  { id: 'gt', name: 'Carbon GT Wing', price: 1400, accentColor: '#f59e0b' },
  { id: 'bigwang', name: 'Time Attack Big Wang', price: 2400, accentColor: '#a855f7' },
  { id: 'drag', name: 'Pro-Mod Drag Wing', price: 3200, accentColor: '#ef4444' },
];

export const UNDERGLOW_COLORS = [
  { id: 'none', name: 'Underglow Off', hex: null, css: '#475569', price: 0 },
  { id: 'cyan', name: 'Cyber Cyan', hex: 0x38bdf8, css: '#38bdf8', price: 900 },
  { id: 'green', name: 'Toxic Green', hex: 0x22c55e, css: '#22c55e', price: 900 },
  { id: 'pink', name: 'Hot Pink', hex: 0xec4899, css: '#ec4899', price: 1100 },
  { id: 'gold', name: 'Solar Gold', hex: 0xfacc15, css: '#facc15', price: 1300 },
  { id: 'red', name: 'Crimson Red', hex: 0xef4444, css: '#ef4444', price: 1100 },
  { id: 'purple', name: 'Ultraviolet', hex: 0xa855f7, css: '#a855f7', price: 1400 },
];

export function getSpoilerById(id) {
  return SPOILER_STYLES.find((s) => s.id === id) || SPOILER_STYLES[0];
}

export function getUnderglowById(id) {
  return UNDERGLOW_COLORS.find((u) => u.id === id) || UNDERGLOW_COLORS[0];
}
