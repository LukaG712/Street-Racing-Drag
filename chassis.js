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
  { id: 'jdm', name: 'JDM Street' },
  { id: 'drift', name: 'Widebody Drift' },
  { id: 'wagon', name: 'Sleeper Wagon' },
  { id: 'truck', name: 'Drag Pickup' },
  { id: 'supercar', name: 'Mid-Engine Super' },
  { id: 'promod', name: 'Pro-Mod Dragster' },
];

export function getChassisById(chassisId) {
  return CHASSIS_UPGRADES.find((c) => c.id === chassisId) || CHASSIS_UPGRADES[0];
}
