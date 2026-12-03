// Achievements - Unlockable achievements with rewards
// Tracks player milestones and provides incentives.

export const ACHIEVEMENTS = [
  // Racing achievements
  {
    id: 'first_race',
    name: 'First Steps',
    description: 'Complete your first race.',
    icon: '🏁',
    category: 'racing',
    reward: { money: 500, rep: 10 },
  },
  {
    id: 'first_win',
    name: 'Victory!',
    description: 'Win your first race against an AI opponent.',
    icon: '🏆',
    category: 'racing',
    reward: { money: 1000, rep: 25 },
  },
  {
    id: 'ten_races',
    name: 'Dedicated Racer',
    description: 'Complete 10 races.',
    icon: '🔥',
    category: 'racing',
    reward: { money: 2000, rep: 50 },
  },
  {
    id: 'fifty_races',
    name: 'Strip Veteran',
    description: 'Complete 50 races.',
    icon: '⭐',
    category: 'racing',
    reward: { money: 5000, rep: 100 },
  },
  {
    id: 'hundred_races',
    name: 'Legend of the Strip',
    description: 'Complete 100 races.',
    icon: '👑',
    category: 'racing',
    reward: { money: 10000, rep: 200 },
  },
  {
    id: 'sub_12_quarter',
    name: 'Quick Silver',
    description: 'Complete a quarter mile in under 12 seconds.',
    icon: '⚡',
    category: 'racing',
    reward: { money: 3000, rep: 75 },
  },
  {
    id: 'sub_10_quarter',
    name: 'Supersonic',
    description: 'Complete a quarter mile in under 10 seconds.',
    icon: '🚀',
    category: 'racing',
    reward: { money: 8000, rep: 150 },
  },
  {
    id: 'perfect_launch',
    name: 'Perfect Start',
    description: 'Achieve a reaction time under 0.150s.',
    icon: '💥',
    category: 'racing',
    reward: { money: 1500, rep: 30 },
  },
  {
    id: 'win_streak_5',
    name: 'On Fire',
    description: 'Win 5 races in a row.',
    icon: '🔥',
    category: 'racing',
    reward: { money: 3000, rep: 60 },
  },
  {
    id: 'win_streak_10',
    name: 'Unstoppable',
    description: 'Win 10 races in a row.',
    icon: '💎',
    category: 'racing',
    reward: { money: 8000, rep: 150 },
  },
  
  // Career achievements
  {
    id: 'career_complete',
    name: 'Career Champion',
    description: 'Complete all career races.',
    icon: '🏅',
    category: 'career',
    reward: { money: 15000, rep: 300 },
  },
  {
    id: 'tournament_win',
    name: 'Tournament Victor',
    description: 'Win a tournament.',
    icon: '🏆',
    category: 'career',
    reward: { money: 10000, rep: 200 },
  },
  
  // Garage achievements
  {
    id: 'first_upgrade',
    name: 'Tinkerer',
    description: 'Install your first upgrade.',
    icon: '🔧',
    category: 'garage',
    reward: { money: 500, rep: 10 },
  },
  {
    id: 'all_upgrades',
    name: 'Fully Loaded',
    description: 'Install upgrades in all slots on one car.',
    icon: '💪',
    category: 'garage',
    reward: { money: 5000, rep: 100 },
  },
  {
    id: 'five_cars',
    name: 'Car Collector',
    description: 'Own 5 different cars.',
    icon: '🚗',
    category: 'garage',
    reward: { money: 5000, rep: 75 },
  },
  {
    id: 'all_cars',
    name: 'Garage Tycoon',
    description: 'Own all available cars.',
    icon: '🏎️',
    category: 'garage',
    reward: { money: 20000, rep: 250 },
  },
  {
    id: 'first_tune',
    name: 'Tuner',
    description: 'Adjust your car\'s tuning settings.',
    icon: '⚙️',
    category: 'garage',
    reward: { money: 500, rep: 15 },
  },
  {
    id: 'custom_paint',
    name: 'Painter',
    description: 'Change your car\'s paint color.',
    icon: '🎨',
    category: 'garage',
    reward: { money: 300, rep: 5 },
  },
  
  // Money achievements
  {
    id: 'rich_10k',
    name: 'Making Bank',
    description: 'Accumulate $10,000.',
    icon: '💰',
    category: 'money',
    reward: { money: 0, rep: 25 },
  },
  {
    id: 'rich_50k',
    name: 'High Roller',
    description: 'Accumulate $50,000.',
    icon: '💎',
    category: 'money',
    reward: { money: 0, rep: 50 },
  },
  {
    id: 'rich_100k',
    name: 'Millionaire Mindset',
    description: 'Accumulate $100,000.',
    icon: '👑',
    category: 'money',
    reward: { money: 0, rep: 100 },
  },
  
  // Reputation achievements
  {
    id: 'rep_500',
    name: 'Respected',
    description: 'Reach 500 reputation.',
    icon: '🌟',
    category: 'reputation',
    reward: { money: 2000, rep: 0 },
  },
  {
    id: 'rep_1000',
    name: 'Champion',
    description: 'Reach 1000 reputation.',
    icon: '🏆',
    category: 'reputation',
    reward: { money: 5000, rep: 0 },
  },
  {
    id: 'rank_legend',
    name: 'Drag Legend',
    description: 'Reach the Drag Legend rank (2000 reputation).',
    icon: '👑',
    category: 'reputation',
    reward: { money: 10000, rep: 0 },
  },

  // Secret achievement
  {
    id: 'vault_cracker',
    name: 'Vault Cracker',
    description: 'Find the hidden vault.',
    icon: '🕵️',
    category: 'secret',
    reward: { money: 2500, rep: 25 },
  },
];

/**
 * Get achievement by ID
 */
export function getAchievement(id) {
  return ACHIEVEMENTS.find(a => a.id === id);
}

/**
 * Get achievements by category
 */
export function getAchievementsByCategory(category) {
  return ACHIEVEMENTS.filter(a => a.category === category);
}

/**
 * Get all achievement categories
 */
export function getCategories() {
  return [...new Set(ACHIEVEMENTS.map(a => a.category))];
}

/**
 * Check if an achievement should be unlocked based on game state
 */
export function checkAchievementConditions(achievementId, gameState) {
  const conditions = {
    first_race: gameState.totalRaces >= 1,
    first_win: gameState.totalWins >= 1,
    ten_races: gameState.totalRaces >= 10,
    fifty_races: gameState.totalRaces >= 50,
    hundred_races: gameState.totalRaces >= 100,
    sub_12_quarter: gameState.bestQuarterTime !== null && gameState.bestQuarterTime < 12,
    sub_10_quarter: gameState.bestQuarterTime !== null && gameState.bestQuarterTime < 10,
    perfect_launch: gameState.bestReactionTime !== null && gameState.bestReactionTime < 0.150,
    win_streak_5: gameState.currentWinStreak >= 5,
    win_streak_10: gameState.currentWinStreak >= 10,
    career_complete: gameState.careerCompleted,
    tournament_win: gameState.tournamentWins >= 1,
    first_upgrade: gameState.totalUpgradesInstalled >= 1,
    all_upgrades: gameState.hasFullyLoadedCar,
    five_cars: gameState.ownedCarCount >= 5,
    all_cars: gameState.ownedCarCount >= gameState.totalCarsAvailable,
    first_tune: gameState.hasTuned,
    custom_paint: gameState.hasCustomPaint,
    rich_10k: gameState.money >= 10000,
    rich_50k: gameState.money >= 50000,
    rich_100k: gameState.money >= 100000,
    rep_500: gameState.reputation >= 500,
    rep_1000: gameState.reputation >= 1000,
    vault_cracker: Boolean(gameState.secretFound),
    rank_legend: gameState.reputation >= 2000,
  };
  
  return conditions[achievementId] || false;
}
