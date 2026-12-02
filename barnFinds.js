// barnFinds.js
// Hidden dusty classic & exotic Barnfind project cars that players discover and restore step-by-step.

export const BARN_FINDS = [
  {
    id: 'barn_gnx',
    name: "'87 Grand National GNX",
    location: 'Abandoned Midwest Grain Silo',
    requiredRep: 0,
    scoutCost: 1500,
    rewardCarId: 3,
    rewardEngineId: 37, // Mitsubishi 4G63T turbo swap
    bodyStyle: 'muscle',
    paintColor: 0x18181b,
    wheelStyle: 'gold',
    spoilerId: 'lip',
    underglowId: 'none',
    cashBonus: 3500,
    accentColor: '#f59e0b',
    steps: [
      { label: 'Strip Rust & Media-Blast Frame', cost: 700 },
      { label: 'Rebuild Drag Brakes & Bushings', cost: 900 },
      { label: 'Rewire Ignition & Rebuild Turbo Block', cost: 1200 },
      { label: 'Jet-Black Clearcoat & Final Assembly', cost: 1100 },
    ],
  },
  {
    id: 'barn_r32',
    name: "'93 Skyline GT-R R32 V-Spec",
    location: 'Collapsed Hokkaido Farm Shed',
    requiredRep: 60,
    scoutCost: 3000,
    rewardCarId: 12,
    rewardEngineId: 18, // RB26DETT
    bodyStyle: 'gtr',
    paintColor: 0x0284c7,
    wheelStyle: 'bronze',
    spoilerId: 'gt',
    underglowId: 'cyan',
    cashBonus: 6000,
    accentColor: '#38bdf8',
    steps: [
      { label: 'Weld Strut Towers & Rust Patches', cost: 1300 },
      { label: 'Overhaul ATTESA Drivetrain & Axles', cost: 1600 },
      { label: 'Blueprint RB26 Twin-Turbo Internals', cost: 2200 },
      { label: 'Bayside Blue Respray & Aero Fitment', cost: 1800 },
    ],
  },
  {
    id: 'barn_supra',
    name: "'94 Supra MK4 Barn Shell",
    location: 'Dusty Texas Ranch Garage',
    requiredRep: 140,
    scoutCost: 4800,
    rewardCarId: 7,
    rewardEngineId: 4, // 2JZ-GTE
    bodyStyle: 'jdm',
    paintColor: 0xdc2626,
    wheelStyle: 'white',
    spoilerId: 'bigwang',
    underglowId: 'red',
    cashBonus: 8500,
    accentColor: '#ef4444',
    steps: [
      { label: 'Pull Dents & Straighten Unibody', cost: 1800 },
      { label: 'Install 6-Speed Getrag & LSD Rear', cost: 2400 },
      { label: 'Assemble 2JZ-GTE & Single Turbo', cost: 3200 },
      { label: 'Crimson Pearl Paint & Big-Wang Aero', cost: 2400 },
    ],
  },
  {
    id: 'barn_cuda',
    name: "'70 HEMI 'Cuda Drag Survivor",
    location: 'Forgotten Route 66 Timber Barn',
    requiredRep: 260,
    scoutCost: 7500,
    rewardCarId: 13,
    rewardEngineId: 50, // Hellcat HEMI 707hp
    bodyStyle: 'drag_muscle',
    paintColor: 0xea580c,
    wheelStyle: 'chrome',
    spoilerId: 'drag',
    underglowId: 'gold',
    cashBonus: 12000,
    accentColor: '#f97316',
    steps: [
      { label: 'Tub Rear Quarters & Subframe Connectors', cost: 2800 },
      { label: 'Narrowed 9-Inch Rear & Wheelie Bars', cost: 3400 },
      { label: 'Drop In 6.2L Supercharged HEMI Crate', cost: 4800 },
      { label: 'Hemi Orange Paint & Drag Strip Prep', cost: 3200 },
    ],
  },
  {
    id: 'barn_f40',
    name: "'92 F40 LM Abandoned Shell",
    location: 'Sealed Modena Estate Barn',
    requiredRep: 480,
    scoutCost: 13500,
    rewardCarId: 14,
    rewardEngineId: 13, // Ferrari F40 F120A
    bodyStyle: 'supercar',
    paintColor: 0xdc2626,
    wheelStyle: 'gold',
    spoilerId: 'gt',
    underglowId: 'none',
    cashBonus: 20000,
    accentColor: '#ec4899',
    steps: [
      { label: 'Repair Kevlar-Carbon Tub & Clamshells', cost: 4500 },
      { label: 'Rebuild Twin-IHI Turbo Plumbing', cost: 5800 },
      { label: 'Zero-Hour F120A V8 Bench Rebuild', cost: 7200 },
      { label: 'Rosso Corsa Finish & LM Wing Rigging', cost: 5000 },
    ],
  },
  {
    id: 'barn_promod',
    name: "'68 Pro-Mod Tube-Frame Legend",
    location: 'Boarded-Up Bonneville Salt Hangar',
    requiredRep: 780,
    scoutCost: 22000,
    rewardCarId: 15,
    rewardEngineId: 63, // Shelby GT500 Predator 5.2L (760hp)
    bodyStyle: 'promod',
    paintColor: 0xfacc15,
    wheelStyle: 'carbon',
    spoilerId: 'drag',
    underglowId: 'cyan',
    cashBonus: 35000,
    accentColor: '#facc15',
    steps: [
      { label: 'Certify Chromoly Funny-Car Cage', cost: 6500 },
      { label: 'Fit Dual Parachutes & Carbon Brakes', cost: 7500 },
      { label: 'Blueprint 760 HP Predator Supercharged V8', cost: 9800 },
      { label: 'Championship Gold Wrap & Strip Tech', cost: 7000 },
    ],
  },
];

export function getBarnFindById(id) {
  return BARN_FINDS.find((b) => b.id === id) || null;
}

export function getRestorationStageLabel(stage, totalSteps = 4) {
  if (stage <= 0) return 'RUSTY BARN SHELL';
  if (stage === 1) return 'STRIPPED & WELDED';
  if (stage === 2) return 'CHASSIS REBUILT';
  if (stage < totalSteps) return 'ENGINE & WIRING DONE';
  return 'SHOWROOM RESTORED';
}
