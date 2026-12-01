// AIRivals - Named AI opponents with unique personalities and driving styles
// Each rival has distinct stats, taunts, and difficulty scaling.

export const RIVALS = [
  // Novice tier (Rep 0-100)
  {
    id: 'rookie_rick',
    name: 'Rookie Rick',
    tier: 'novice',
    requiredRep: 0,
    personality: 'nervous',
    description: 'A greenhorn who barely knows how to shift.',
    // Driving style modifiers
    shiftQuality: 0.7,      // Shifts early (0.7 = shifts at 70% redline)
    throttleControl: 0.8,    // Inconsistent throttle
    reactionTime: 0.4,       // Slow reaction (400ms average)
    nitrousTiming: 0.6,      // Uses nitrous poorly
    powerMultiplier: 0.85,   // 85% of player power
    taunts: {
      before: ["I hope you don't mind if I lose...", "My mom says I'm fast!", "Is this the real race track?"],
      win: ["Lucky!", "I can't believe I won!", "My mom will be so proud!"],
      lose: ["You got lucky!", "I'll get you next time!", "That was close!"],
    },
  },
  {
    id: 'parking_pete',
    name: 'Parking Pete',
    tier: 'novice',
    requiredRep: 20,
    personality: 'cocky',
    description: "Thinks he's fast because he wins parking lot races.",
    shiftQuality: 0.75,
    throttleControl: 0.85,
    reactionTime: 0.35,
    nitrousTiming: 0.65,
    powerMultiplier: 0.9,
    taunts: {
      before: ["Parking lot champion here!", "You haven't heard of me?", "Let's go!"],
      win: ["Told ya I'm fast!", "Parking lot skills!", "Ha!"],
      lose: ["That wasn't fair!", "My tire went flat, I swear!", "Rematch!"],
    },
  },
  // Street tier (Rep 100-300)
  {
    id: 'midnight_mia',
    name: 'Midnight Mia',
    tier: 'street',
    requiredRep: 100,
    personality: 'smooth',
    description: 'The queen of the midnight streets. Smooth shifter.',
    shiftQuality: 0.9,
    throttleControl: 0.92,
    reactionTime: 0.25,
    nitrousTiming: 0.85,
    powerMultiplier: 1.0,
    taunts: {
      before: ["The streets belong to me.", "Let's dance.", "Don't blink."],
      win: ["The night is mine.", "Too slow, darling.", "See you at the top."],
      lose: ["Impressive.", "You've got skill.", "Don't get cocky."],
    },
  },
  {
    id: 'turbo_tony',
    name: 'Turbo Tony',
    tier: 'street',
    requiredRep: 150,
    personality: 'aggressive',
    description: 'All boost, no brains. Loves to burn rubber.',
    shiftQuality: 0.8,
    throttleControl: 0.95,
    reactionTime: 0.2,
    nitrousTiming: 0.9,
    powerMultiplier: 1.05,
    taunts: {
      before: ["Feel the boost!", "Vroom vroom!", "Let's burn some rubber!"],
      win: ["BOOM! That's how you race!", "Boost king!", "Eat my exhaust!"],
      lose: ["My turbo lagged!", "No way!", "That's impossible!"],
    },
  },
  // Pro tier (Rep 300-600)
  {
    id: 'drift_king_ken',
    name: 'Drift King Ken',
    tier: 'pro',
    requiredRep: 300,
    personality: 'calm',
    description: 'Former drift champion turned drag racer. Precision driver.',
    shiftQuality: 0.95,
    throttleControl: 0.97,
    reactionTime: 0.18,
    nitrousTiming: 0.92,
    powerMultiplier: 1.1,
    taunts: {
      before: ["Precision over power.", "Let's see what you've got.", "Focus."],
      win: ["Clean run.", "Precision wins races.", "Well executed."],
      lose: ["Good job.", "You've improved.", "Respect."],
    },
  },
  {
    id: 'nitrous_nina',
    name: 'Nitrous Nina',
    tier: 'pro',
    requiredRep: 400,
    personality: 'intense',
    description: 'NOS addict who lives for the blue flame.',
    shiftQuality: 0.92,
    throttleControl: 0.98,
    reactionTime: 0.15,
    nitrousTiming: 0.97,
    powerMultiplier: 1.12,
    taunts: {
      before: ["Time to light it up!", "Blue flame incoming!", "Hold on tight!"],
      win: ["BLUE FLAME!", "NOS never lies!", "BURN!"],
      lose: ["My NOS tank was empty!", "What?!", "That can't be real!"],
    },
  },
  // Elite tier (Rep 600-1000)
  {
    id: 'phantom_paul',
    name: 'Phantom Paul',
    tier: 'elite',
    requiredRep: 600,
    personality: 'mysterious',
    description: 'A ghost on the strip. No one knows his real times.',
    shiftQuality: 0.98,
    throttleControl: 0.99,
    reactionTime: 0.12,
    nitrousTiming: 0.96,
    powerMultiplier: 1.18,
    taunts: {
      before: ["...", "...", "You won't see me coming."],
      win: ["Gone.", "Phantom.", "..."],
      lose: ["Interesting.", "You're getting better.", "..."],
    },
  },
  // Champion tier (Rep 1000+)
  {
    id: 'legend_larry',
    name: 'Legend Larry',
    tier: 'champion',
    requiredRep: 1000,
    personality: 'veteran',
    description: 'The undisputed king of the strip. 20-year champion.',
    shiftQuality: 1.0,
    throttleControl: 1.0,
    reactionTime: 0.1,
    nitrousTiming: 1.0,
    powerMultiplier: 1.25,
    taunts: {
      before: ["I've been racing since you were born.", "Let me show you how it's done.", "Ready for a lesson?"],
      win: ["That's how a champion races.", "Keep practicing, kid.", "The throne remains mine."],
      lose: ["Well... you earned it.", "The new king has arrived.", "Impressive. Truly."],
    },
  },
  // Hypercar & World Finals tier (Rep 1500+)
  {
    id: 'apex_akira',
    name: 'Apex Akira',
    tier: 'hypercar',
    requiredRep: 1500,
    personality: 'precise',
    description: 'Tokyo midnight express legend with robotic shift timing.',
    shiftQuality: 1.0,
    throttleControl: 1.0,
    reactionTime: 0.09,
    nitrousTiming: 0.98,
    powerMultiplier: 1.32,
    taunts: {
      before: ["Precision beats raw power.", "My telemetry says you lose by 0.2s.", "Let's test your launch."],
      win: ["Calculated.", "Not a single millisecond wasted.", "Come back with better gearing."],
      lose: ["Impossible... my data was wrong!", "A flawless run. Respect.", "You actually out-shifted me."],
    },
  },
  {
    id: 'nitro_nova',
    name: 'Nitro Nova',
    tier: 'world_champion',
    requiredRep: 2200,
    personality: 'fearless',
    description: 'Undefeated Pro-Mod world record holder.',
    shiftQuality: 1.0,
    throttleControl: 1.0,
    reactionTime: 0.08,
    nitrousTiming: 1.0,
    powerMultiplier: 1.4,
    taunts: {
      before: ["Hope your roll cage is certified.", "Blink and you'll miss my taillights.", "Welcome to the 8-second club."],
      win: ["Too much boost for you!", "World record pace, baby!", "Better luck next season."],
      lose: ["No way! You beat a Pro-Mod!", "You're the new world champion!", "Unbelievable run!"],
    },
  },
];

/**
 * Get available rivals for the player's current reputation
 */
export function getAvailableRivals(rep) {
  return RIVALS.filter(r => r.requiredRep <= rep);
}

/**
 * Get the next rival to challenge based on reputation
 */
export function getNextRival(rep) {
  const available = getAvailableRivals(rep);
  // Find the highest-tier rival available
  return available[available.length - 1] || RIVALS[0];
}

/**
 * Get a random rival from the available pool
 */
export function getRandomRival(rep) {
  const available = getAvailableRivals(rep);
  if (available.length === 0) return RIVALS[0];
  return available[Math.floor(Math.random() * available.length)];
}

/**
 * Get a random taunt from a rival
 */
export function getTaunt(rival, situation) {
  const taunts = rival.taunts[situation];
  if (!taunts || taunts.length === 0) return '';
  return taunts[Math.floor(Math.random() * taunts.length)];
}

/**
 * Build AI physics stats based on rival and player car
 */
export function buildAIStats(rival, playerStats) {
  const difficultyMult = playerStats.difficultyMultiplier || 1.0;
  
  return {
    power: playerStats.power * rival.powerMultiplier * difficultyMult,
    torque: playerStats.torque * rival.powerMultiplier * difficultyMult,
    weight: playerStats.weight * (0.95 + Math.random() * 0.1),
    redline: playerStats.redline,
    gearRatios: playerStats.gearRatios.slice(),
    traction: playerStats.traction * (0.9 + rival.throttleControl * 0.1),
    launchRPM: playerStats.launchRPM || 0,
    launchBoost: playerStats.launchBoost || 1.0,
  };
}

/**
 * AI driving behavior based on rival personality
 */
export function getAIBehavior(rival) {
  return {
    // When to shift (percentage of redline)
    shiftPoint: rival.shiftQuality * 0.95,
    
    // Throttle consistency (how close to full throttle)
    throttleBase: rival.throttleControl,
    throttleVariance: 1 - rival.throttleControl,
    
    // Reaction time in seconds
    reactionTime: rival.reactionTime,
    
    // When to use nitrous (gear index threshold)
    nitrousGear: rival.nitrousTiming > 0.9 ? 1 : (rival.nitrousTiming > 0.7 ? 2 : 3),
    nitrousChance: rival.nitrousTiming,
  };
}
