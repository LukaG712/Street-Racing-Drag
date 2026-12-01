// sponsors.js
// Sponsorship & Contract System for Street Racing: Drag.
// Players sign a sponsor to earn per-race cash bonuses and complete contract milestones.

export const SPONSORS = [
  {
    id: 'apex_oil',
    name: 'Apex Synthetic Oil',
    tagline: 'Pure Lubrication. Maximum RPM.',
    color: '#38bdf8',
    requiredRep: 0,
    raceBonusRate: 0.10, // +10% race cash
    milestoneLabel: 'Win 3 races while sponsored',
    milestoneTarget: 3,
    milestoneReward: 3500,
    milestoneRep: 40,
    type: 'wins',
  },
  {
    id: 'griptech_tires',
    name: 'GripTech Drag Radials',
    tagline: 'Hook Hard Off The Line.',
    color: '#22c55e',
    requiredRep: 100,
    raceBonusRate: 0.15,
    milestoneLabel: 'Reach 200 km/h in a race',
    milestoneTarget: 200,
    milestoneReward: 7500,
    milestoneRep: 75,
    type: 'top_speed',
  },
  {
    id: 'nitrox_racing',
    name: 'NitroX Racing Systems',
    tagline: 'Bottle-Fed Domination.',
    color: '#a855f7',
    requiredRep: 300,
    raceBonusRate: 0.20,
    milestoneLabel: 'Win 2 races using Nitrous',
    milestoneTarget: 2,
    milestoneReward: 12000,
    milestoneRep: 120,
    type: 'nitrous_wins',
  },
  {
    id: 'carbonworks',
    name: 'CarbonWorks Aero',
    tagline: 'Lighter. Faster. Sharper.',
    color: '#f59e0b',
    requiredRep: 650,
    raceBonusRate: 0.25,
    milestoneLabel: 'Run a sub-11.0s 1/4-mile',
    milestoneTarget: 11.0,
    milestoneReward: 22000,
    milestoneRep: 200,
    type: 'quarter_time',
  },
  {
    id: 'hyperfuel_pro',
    name: 'HyperFuel Pro Racing',
    tagline: 'Championship Grade Octane.',
    color: '#ef4444',
    requiredRep: 1200,
    raceBonusRate: 0.35,
    milestoneLabel: 'Win 5 races while sponsored',
    milestoneTarget: 5,
    milestoneReward: 45000,
    milestoneRep: 400,
    type: 'wins',
  },
];

export function getSponsorById(id) {
  return SPONSORS.find((s) => s.id === id) || null;
}

export function getAvailableSponsors(rep) {
  return SPONSORS.filter((s) => rep >= s.requiredRep);
}

/**
 * Evaluate a finished race against the player's active sponsor contract.
 * Returns { bonusCash, milestoneCompleted, milestoneReward, milestoneRep, newProgress }.
 */
export function evaluateSponsorRace(sponsorId, currentProgress, completedIds, baseReward, raceResult) {
  const sponsor = getSponsorById(sponsorId);
  if (!sponsor) {
    return { bonusCash: 0, milestoneCompleted: false, milestoneReward: 0, milestoneRep: 0, newProgress: 0 };
  }

  const bonusCash = Math.round(Math.max(0, baseReward) * sponsor.raceBonusRate);
  const alreadyCompleted = Array.isArray(completedIds) && completedIds.includes(sponsor.id);
  let newProgress = Number(currentProgress) || 0;
  let milestoneCompleted = false;

  if (!alreadyCompleted) {
    switch (sponsor.type) {
      case 'wins':
        if (raceResult.won) newProgress += 1;
        milestoneCompleted = newProgress >= sponsor.milestoneTarget;
        break;
      case 'top_speed':
        newProgress = Math.max(newProgress, Math.round(raceResult.topSpeedKmh || 0));
        milestoneCompleted = newProgress >= sponsor.milestoneTarget;
        break;
      case 'nitrous_wins':
        if (raceResult.won && raceResult.nitrousUsed) newProgress += 1;
        milestoneCompleted = newProgress >= sponsor.milestoneTarget;
        break;
      case 'quarter_time':
        if (raceResult.raceMode === 'quartermile' && raceResult.totalTime > 0 && raceResult.totalTime < sponsor.milestoneTarget) {
          newProgress = 1;
          milestoneCompleted = true;
        }
        break;
    }
  }

  return {
    bonusCash,
    milestoneCompleted,
    milestoneReward: milestoneCompleted ? sponsor.milestoneReward : 0,
    milestoneRep: milestoneCompleted ? sponsor.milestoneRep : 0,
    newProgress,
  };
}
