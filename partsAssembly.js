// partsAssembly.js
// Multi-piece salvage & masterwork parts that require collecting individual pieces
// (from race wins, crates, or salvage lots) and performing multi-step workshop assembly.
// Completed Masterwork Parts grant permanent performance bonuses to all your builds via carBuilder.js!

export const MULTI_PIECE_PARTS = [
  {
    id: 'kit_billet_intake',
    name: 'Billet Twin-Plenum Intake',
    category: 'INDUCTION',
    accentColor: '#38bdf8',
    bonusLabel: '+7% POWER',
    bonuses: { powerPct: 0.07 },
    pieces: [
      { id: 'cnc_plenum',     name: 'CNC Billet Plenum',    scrapPrice: 1200 },
      { id: 'vel_stacks',     name: '6x Velocity Stacks',   scrapPrice: 950 },
      { id: 'throttle_90mm',  name: '90mm Throttle Body',   scrapPrice: 1100 },
    ],
    workSteps: [
      { label: 'Port & Polish Runners',   cost: 600 },
      { label: 'TIG Weld Plenum Seams',   cost: 800 },
      { label: 'Bench Flow-Test & Seal',  cost: 700 },
    ],
  },
  {
    id: 'kit_forged_stroker',
    name: 'Forged Stroker Shortblock',
    category: 'ENGINE',
    accentColor: '#facc15',
    bonusLabel: '+9% POWER  •  +400 RPM',
    bonuses: { powerPct: 0.09, redlineDelta: 400 },
    pieces: [
      { id: 'billet_crank',   name: 'Billet Stroker Crank', scrapPrice: 2200 },
      { id: 'hbeam_rods',     name: 'Titanium H-Beam Rods', scrapPrice: 1800 },
      { id: 'forged_pistons', name: 'Forged Dome Pistons',  scrapPrice: 1600 },
      { id: 'arp_studs',      name: 'ARP 2000 Main Studs',  scrapPrice: 950 },
    ],
    workSteps: [
      { label: 'Deck & Hone Cylinder Bores',  cost: 1200 },
      { label: 'Spin-Balance Crank Assembly', cost: 1500 },
      { label: 'Torque Mains & Degree Cams',  cost: 1300 },
    ],
  },
  {
    id: 'kit_carbon_seq',
    name: 'Carbon Sequential Gearbox',
    category: 'DRIVETRAIN',
    accentColor: '#a855f7',
    bonusLabel: '+8% TORQUE',
    bonuses: { torquePct: 0.08 },
    pieces: [
      { id: 'dog_gears',      name: 'Straight-Cut Dog Gearset', scrapPrice: 2400 },
      { id: 'carbon_bell',    name: 'Carbon Bellhousing',       scrapPrice: 1900 },
      { id: 'air_shifter',    name: 'Pneumatic Air-Shifter',    scrapPrice: 1500 },
      { id: 'billet_input',   name: 'Billet Input Shaft',       scrapPrice: 1600 },
    ],
    workSteps: [
      { label: 'Press Bearings & Shim Stack', cost: 1400 },
      { label: 'Dial-In Input Shaft Runout',  cost: 1600 },
      { label: 'Bench-Test Air Shift Cutoff', cost: 1200 },
    ],
  },
  {
    id: 'kit_slick_beads',
    name: 'Beadlock Slicks & Coilovers',
    category: 'TRACTION',
    accentColor: '#22c55e',
    bonusLabel: '+12% LAUNCH GRIP',
    bonuses: { tractionDelta: 0.12 },
    pieces: [
      { id: 'beadlock_rims',  name: '15" Forged Beadlocks',   scrapPrice: 1600 },
      { id: 'wrinkle_slicks', name: 'Wrinkle-Wall Drag Slicks', scrapPrice: 1400 },
      { id: 'drag_struts',    name: 'Double-Adj Drag Struts', scrapPrice: 1700 },
    ],
    workSteps: [
      { label: 'Mount & Torque 32 Bead Bolts', cost: 850 },
      { label: 'Re-Valve Launch Rebound',      cost: 1100 },
      { label: 'Corner-Balance & Align',       cost: 950 },
    ],
  },
  {
    id: 'kit_tube_front',
    name: 'Titanium Tube Front & Doors',
    category: 'CHASSIS',
    accentColor: '#f97316',
    bonusLabel: '-120 KG WEIGHT',
    bonuses: { weightDelta: -120 },
    pieces: [
      { id: 'ti_tubes',       name: 'Titanium Tube Clip',  scrapPrice: 2600 },
      { id: 'carbon_doors',   name: 'Dry-Carbon Doors',    scrapPrice: 2100 },
      { id: 'lexan_kit',      name: 'Lexan Window Kit',    scrapPrice: 1100 },
    ],
    workSteps: [
      { label: 'Notch & Jig Tube Frame',   cost: 1300 },
      { label: 'Back-Purge Titanium Welds', cost: 1800 },
      { label: 'Hang Carbon Doors & Glass', cost: 1200 },
    ],
  },
  {
    id: 'kit_pro_nitrous',
    name: 'Dual-Stage Fogger Nitrous',
    category: 'POWER ADDER',
    accentColor: '#ec4899',
    bonusLabel: '+8% POWER  •  +5% GRIP',
    bonuses: { powerPct: 0.08, tractionDelta: 0.05 },
    pieces: [
      { id: 'carbon_bottle',  name: '15lb Carbon NOS Bottle', scrapPrice: 1500 },
      { id: 'billet_sols',    name: 'Billet Solenoid Pair',   scrapPrice: 1350 },
      { id: 'fogger_rails',   name: '8-Port Fogger Rails',    scrapPrice: 1850 },
    ],
    workSteps: [
      { label: 'Plumb Braided Steel Lines', cost: 900 },
      { label: 'Flow-Match Fogger Jets',    cost: 1100 },
      { label: 'Pressure-Test @ 1100 PSI',  cost: 950 },
    ],
  },
];

export function getAssemblyPartById(id) {
  return MULTI_PIECE_PARTS.find((k) => k.id === id) || null;
}

/**
 * Aggregate permanent car bonuses from all completed multi-piece Masterwork parts.
 */
export function computeCompletedAssemblyBonuses(completedIds = []) {
  const totals = {
    powerPct: 0,
    torquePct: 0,
    redlineDelta: 0,
    tractionDelta: 0,
    weightDelta: 0,
  };
  if (!Array.isArray(completedIds)) return totals;
  for (const id of completedIds) {
    const kit = getAssemblyPartById(id);
    if (!kit || !kit.bonuses) continue;
    totals.powerPct += kit.bonuses.powerPct || 0;
    totals.torquePct += kit.bonuses.torquePct || 0;
    totals.redlineDelta += kit.bonuses.redlineDelta || 0;
    totals.tractionDelta += kit.bonuses.tractionDelta || 0;
    totals.weightDelta += kit.bonuses.weightDelta || 0;
  }
  return totals;
}

/**
 * Roll a missing salvage piece from incomplete multi-piece kits (returns null if all pieces owned).
 */
export function rollRandomSalvagePiece(ownedPiecesMap = {}, completedIds = [], rng = Math.random) {
  const missing = [];
  for (const kit of MULTI_PIECE_PARTS) {
    if (Array.isArray(completedIds) && completedIds.includes(kit.id)) continue;
    const ownedForKit = Array.isArray(ownedPiecesMap?.[kit.id]) ? ownedPiecesMap[kit.id] : [];
    for (const piece of kit.pieces) {
      if (!ownedForKit.includes(piece.id)) {
        missing.push({ kit, piece, ownedCount: ownedForKit.length, totalPieces: kit.pieces.length });
      }
    }
  }
  if (missing.length === 0) return null;
  return missing[Math.floor(rng() * missing.length)];
}
