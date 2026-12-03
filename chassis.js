// chassis.js
// Chassis upgrades & visual body-style definitions for Street Racing: Drag.
// Upgrades reduce chassis weight and improve launch traction; body styles let players
// customize their car's pixel-art silhouette (Coupe, Hatch, Muscle, JDM, Wagon, Truck, Supercar, Pro-Mod, etc.).

export const CHASSIS_UPGRADES = [
  {
    id: 'stock',
    name: 'Factory Monocoque',
    tier: 0,
    price: 0,
    weightDelta: 0,
    tractionDelta: 0,
    description: 'Standard factory steel chassis.',
    accentColor: '#94a3b8',
  },
  {
    id: 'street_aero',
    name: 'Street Aero Chassis',
    tier: 1,
    price: 4500,
    weightDelta: -45,
    tractionDelta: 0.04,
    description: 'Seam-welded frame with front splitter & rear lip.',
    accentColor: '#38bdf8',
  },
  {
    id: 'widebody',
    name: 'Widebody Track Chassis',
    tier: 2,
    price: 14000,
    weightDelta: -85,
    tractionDelta: 0.08,
    description: 'Flared arches for wider drag slicks + stripped interior.',
    accentColor: '#22c55e',
  },
  {
    id: 'tubular_drag',
    name: 'Tubular Drag Chassis',
    tier: 3,
    price: 35000,
    weightDelta: -150,
    tractionDelta: 0.13,
    description: 'Chromoly roll cage, wheelie bars & drag suspension mounts.',
    accentColor: '#f59e0b',
  },
  {
    id: 'carbon_monocoque',
    name: 'Carbon Monocoque Tub',
    tier: 4,
    price: 85000,
    weightDelta: -230,
    tractionDelta: 0.17,
    description: 'Ultra-lightweight carbon-fiber race tub.',
    accentColor: '#a855f7',
  },
  {
    id: 'promod_frame',
    name: 'Pro-Mod Tube Frame',
    tier: 5,
    price: 195000,
    weightDelta: -310,
    tractionDelta: 0.23,
    description: 'Full competition NHRA Pro-Mod drag chassis.',
    accentColor: '#facc15',
  },
];

export const BODY_STYLES = [
  { id: 'coupe', name: 'GT Coupe' },
  { id: 'hatch', name: 'Hot Hatch' },
  { id: 'roadster', name: 'Open Roadster' },
  { id: 'muscle', name: 'Classic Muscle' },
  { id: 'drag_muscle', name: 'Outlaw Drag Muscle' },
  { id: 'hellcat', name: 'Challenger Hellcat' },
  { id: 'ek9', name: 'Civic EK9 Type R' },
  { id: 's13', name: '240SX S13 Rocket' },
  { id: 'rx7', name: 'RX-7 FD3S Spirit' },
  { id: 'gtr', name: 'Skyline / Apex GT-R' },
  { id: 'jdm', name: 'JDM Street' },
  { id: 'drift', name: 'Widebody Drift' },
  { id: 'e46', name: 'M3 E46 GTR' },
  { id: 'rs6', name: 'RS6 Avant Drag' },
  { id: 'wagon', name: 'Sleeper Wagon' },
  { id: 'truck', name: 'Sport Drag Pickup' },
  { id: 'c8z06', name: 'Corvette C8 Z06' },
  { id: 'porsche911', name: '911 GT2 RS' },
  { id: 'huracan', name: 'Huracan Twin-Turbo' },
  { id: 'supercar', name: 'Mid-Engine Super' },
  { id: 'hypercar', name: 'Hyper-GT Coupe' },
  { id: 'valkyrie', name: 'Valkyrie Carbon' },
  { id: 'promod', name: 'Pro-Mod Dragster' },
  { id: 'topfuel', name: 'Top-Fuel Rail' },
  { id: 'gnx', name: "'87 Buick GNX" },
  { id: 'r32', name: 'Skyline R32 GT-R' },
  { id: 'supra', name: 'Supra MK4' },
  { id: 'cuda', name: "'70 Hemi 'Cuda" },
  { id: 'f40', name: 'Ferrari F40 LM' },
  { id: 'ae86', name: 'Toyota AE86 Trueno' },
];

export function getChassisById(chassisId) {
  return CHASSIS_UPGRADES.find((c) => c.id === chassisId) || CHASSIS_UPGRADES[0];
}
