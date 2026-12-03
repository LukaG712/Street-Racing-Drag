// engineSignatures.js
// Factory-accurate cover colours and badge text for the real-world engines in parts.json.
// Pure data + helpers (no Phaser / DOM). Applied on top of the generic per-brand palette.

// id -> { tag, V: cover/valve colour, h: highlight, G: intake/plenum, B: block, T: turbo/blower, tagColor }
export const ENGINE_SIGNATURES = {
  1:  { tag: 'I4 TURBO', tagColor: '#94a3b8' },
  2:  { tag: 'V6 NA', tagColor: '#94a3b8' },
  3:  { tag: 'V8 SC', tagColor: '#94a3b8' },
  53: { tag: 'DAZA I5', V: '#dc2626', h: '#fca5a5', T: '#f59e0b', tagColor: '#ffffff' },
  57: { tag: 'VQ35DE', V: '#dc2626', h: '#fca5a5', G: '#cbd5e1', tagColor: '#ffffff' },
  59: { tag: 'ECOBOOST', V: '#1d4ed8', h: '#60a5fa', T: '#94a3b8', tagColor: '#ffffff' },
  77: { tag: 'DAZA I5', V: '#dc2626', h: '#fca5a5', T: '#f59e0b', tagColor: '#ffffff' },
  4:  { tag: '2JZ-GTE', V: '#cbd5e1', h: '#ffffff', G: '#1f2937', tagColor: '#f87171' },       // silver/black, big plenum
  5:  { tag: 'K20A', V: '#dc2626', h: '#fecaca', G: '#e2e8f0', tagColor: '#ffffff' },           // Type R red crackle
  6:  { tag: 'LS3', V: '#1f2937', h: '#64748b', G: '#cbd5e1', tagColor: '#f97316' },
  7:  { tag: '13B-REW', V: '#475569', h: '#94a3b8', G: '#0f172a', tagColor: '#f97316' },
  10: { tag: '1LR-GUE', V: '#f59e0b', h: '#fde68a', G: '#0f172a', tagColor: '#f59e0b' },
  11: { tag: 'CGT V10', V: '#0f172a', h: '#64748b', G: '#cbd5e1', tagColor: '#eab308' },
  13: { tag: 'F120A', V: '#dc2626', h: '#fca5a5', G: '#0f172a', T: '#e2e8f0', tagColor: '#facc15' },
  14: { tag: 'MEZGER', V: '#0f172a', h: '#94a3b8', G: '#cbd5e1', tagColor: '#eab308' },
  18: { tag: 'RB26DETT', V: '#111827', h: '#4b5563', G: '#cbd5e1', T: '#94a3b8', tagColor: '#ef4444' },
  20: { tag: 'S70/2', V: '#eab308', h: '#fef08a', G: '#facc15', B: '#a16207', tagColor: '#facc15' }, // gold heat shielding
  26: { tag: 'EJ207', V: '#dc2626', h: '#fca5a5', B: '#1d4ed8', tagColor: '#38bdf8' },
  27: { tag: 'LS7', V: '#dc2626', h: '#fca5a5', G: '#e2e8f0', tagColor: '#facc15' },
  30: { tag: 'F20C', V: '#dc2626', h: '#fecaca', G: '#e2e8f0', tagColor: '#ffffff' },
  31: { tag: 'S1 20V', V: '#9ca3af', h: '#f8fafc', T: '#f59e0b', tagColor: '#ef4444' },
  35: { tag: 'B16B', V: '#dc2626', h: '#fecaca', G: '#e2e8f0', tagColor: '#ffffff' },
  36: { tag: 'K20A', V: '#dc2626', h: '#fecaca', G: '#e2e8f0', tagColor: '#ffffff' },
  37: { tag: '4G63T', V: '#e2e8f0', h: '#ffffff', T: '#f59e0b', tagColor: '#ef4444' },
  38: { tag: '3S-GTE', V: '#dc2626', h: '#fca5a5', T: '#94a3b8', tagColor: '#ffffff' },
  39: { tag: 'SR20DET', V: '#dc2626', h: '#fca5a5', G: '#cbd5e1', T: '#38bdf8', tagColor: '#ffffff' }, // red top
  40: { tag: 'RB25DET', V: '#7f1d1d', h: '#f87171', G: '#cbd5e1', tagColor: '#fca5a5' },
  41: { tag: 'VR38DETT', V: '#111827', h: '#64748b', G: '#dc2626', T: '#38bdf8', tagColor: '#ef4444' },
  44: { tag: 'S54', V: '#111827', h: '#64748b', G: '#cbd5e1', tagColor: '#38bdf8' },
  45: { tag: 'S58', V: '#0f172a', h: '#38bdf8', G: '#cbd5e1', tagColor: '#38bdf8' },
  49: { tag: 'LT4', V: '#dc2626', h: '#fca5a5', T: '#cbd5e1', tagColor: '#ffffff' },
  50: { tag: 'HELLCAT', V: '#111827', h: '#f97316', T: '#cbd5e1', B: '#ea580c', tagColor: '#ef4444' },
  51: { tag: 'COYOTE', V: '#1d4ed8', h: '#60a5fa', G: '#cbd5e1', tagColor: '#ffffff' },
  52: { tag: 'BARRA', V: '#10b981', h: '#6ee7b7', T: '#38bdf8', tagColor: '#ffffff' },
  54: { tag: 'M97', V: '#0f172a', h: '#94a3b8', tagColor: '#eab308' },
  56: { tag: '1JZ-GTE', V: '#e2e8f0', h: '#ffffff', T: '#ef4444', tagColor: '#ef4444' },
  61: { tag: 'LSA', V: '#dc2626', h: '#fca5a5', T: '#cbd5e1', tagColor: '#ffffff' },
  62: { tag: 'VIPER V10', V: '#dc2626', h: '#fca5a5', G: '#f97316', tagColor: '#ffffff' },
  63: { tag: 'PREDATOR', V: '#dc2626', h: '#fca5a5', T: '#cbd5e1', tagColor: '#ffffff' },
  64: { tag: 'LT6', V: '#dc2626', h: '#fca5a5', G: '#e2e8f0', tagColor: '#facc15' },
  65: { tag: 'RB28DETT', V: '#111827', h: '#4b5563', G: '#cbd5e1', T: '#facc15', tagColor: '#ef4444' },
  66: { tag: 'C32B', V: '#dc2626', h: '#fecaca', G: '#1f2937', tagColor: '#facc15' },
  67: { tag: '3S-GTE GT', V: '#dc2626', h: '#fca5a5', T: '#facc15', tagColor: '#ffffff' },
  68: { tag: 'DEMON 170', V: '#111827', h: '#ef4444', T: '#94a3b8', B: '#b91c1c', tagColor: '#ef4444' },
  69: { tag: 'JESKO TT', V: '#f59e0b', h: '#fde68a', G: '#1e293b', T: '#38bdf8', tagColor: '#f59e0b' },
  70: { tag: 'F140FE', V: '#dc2626', h: '#fca5a5', G: '#0f172a', tagColor: '#facc15' },
  71: { tag: 'FURY V8', V: '#f59e0b', h: '#fde68a', T: '#38bdf8', tagColor: '#38bdf8' },
  72: { tag: '500ci NITRO', V: '#cbd5e1', h: '#ffffff', T: '#facc15', tagColor: '#f97316' },
  73: { tag: '4A-GE', V: '#e2e8f0', h: '#ffffff', G: '#0f172a', tagColor: '#e2e8f0' },           // silver-top
  74: { tag: 'B18C5', V: '#dc2626', h: '#fecaca', G: '#e2e8f0', tagColor: '#ffffff' },
  75: { tag: '13B-REW TT', V: '#475569', h: '#94a3b8', G: '#0f172a', tagColor: '#f97316' },
  76: { tag: 'VR30DDTT', V: '#dc2626', h: '#fca5a5', T: '#38bdf8', tagColor: '#ffffff' },
  78: { tag: 'COYOTE G3', V: '#1d4ed8', h: '#60a5fa', G: '#cbd5e1', tagColor: '#ffffff' },
  79: { tag: 'S58B30T0', V: '#0f172a', h: '#38bdf8', T: '#60a5fa', tagColor: '#38bdf8' },
  80: { tag: 'GT2 MEZGER', V: '#0f172a', h: '#94a3b8', T: '#eab308', tagColor: '#eab308' },
  81: { tag: 'M177', V: '#64748b', h: '#e2e8f0', T: '#f59e0b', tagColor: '#f59e0b' },
  82: { tag: 'LT4 SC', V: '#dc2626', h: '#fca5a5', T: '#cbd5e1', tagColor: '#ffffff' },
  83: { tag: 'S70/2 V12', V: '#eab308', h: '#fef08a', G: '#facc15', B: '#a16207', tagColor: '#facc15' },
  84: { tag: 'F140 COMP', V: '#dc2626', h: '#fca5a5', G: '#0f172a', tagColor: '#facc15' },
  85: { tag: 'V10 12K', V: '#ef4444', h: '#fca5a5', G: '#facc15', B: '#1e293b', tagColor: '#ef4444' },
  86: { tag: 'M158 TT', V: '#e2e8f0', h: '#ffffff', G: '#f59e0b', tagColor: '#f59e0b' },
  87: { tag: '572ci HEMI', V: '#cbd5e1', h: '#ffffff', T: '#f97316', tagColor: '#f97316' },
};

// Fallback badge text derived from the engine name ("Honda K20A" -> "K20A", "Foo - 2UR-GSE" -> "2UR-GSE").
export function engineTag(name) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  const dash = clean.split(' - ');
  const src = dash.length > 1 ? dash[dash.length - 1] : clean;
  const tokens = src.split(/\s+/);
  const withDigit = tokens.find((t) => /\d/.test(t) && /[a-zA-Z]/.test(t) && !/^\d+(\.\d+)?l$/i.test(t));
  const tag = (withDigit || tokens[tokens.length - 1] || '').toUpperCase();
  return tag.length > 10 ? tag.slice(0, 10) : tag;
}

export function getEngineSignature(engineDef) {
  const sig = ENGINE_SIGNATURES[engineDef?.id] || null;
  return {
    tag: sig?.tag || engineTag(engineDef?.name),
    overrides: sig || {},
  };
}
