// DailyChallenges - Rotating daily challenges with rewards
// Challenges are seeded from date hash so all players see the same challenge each day
// Tracks completion and streak bonuses in IndexedDB

import { getChallenge as dbGetChallenge, setChallenge as dbSetChallenge } from './db.js';

// Challenge definitions
const CHALLENGES = [
  {
    id: 'win_any',
    name: 'Daily Win',
    description: 'Win any race',
    icon: '🏆',
    reward: 500,
    repReward: 15,
    check: (result) => result.won === true,
  },
  {
    id: 'sub_12_quarter',
    name: 'Quick Quarter',
    description: 'Complete a 1/4 mile race under 12 seconds',
    icon: '⚡',
    reward: 750,
    repReward: 20,
    check: (result) => result.raceMode === 'quartermile' && result.totalTime < 12 && result.won,
  },
  {
    id: 'no_nitrous',
    name: 'Pure Power',
    description: 'Win a race without using nitrous',
    icon: '🔥',
    reward: 600,
    repReward: 18,
    check: (result) => result.won === true && result.nitrousUsed === false,
  },
  {
    id: 'perfect_shift',
    name: 'Shift Master',
    description: 'Win with a reaction time under 0.2s',
    icon: '🎯',
    reward: 800,
    repReward: 25,
    check: (result) => result.won === true && result.reactionTime !== null && result.reactionTime < 0.2,
  },
  {
    id: 'win_3_in_row',
    name: 'On Fire',
    description: 'Win 3 races in a row today',
    icon: '🔥',
    reward: 1000,
    repReward: 30,
    check: (result, state) => result.won === true && (state.todayWins || 0) >= 3,
  },
  {
    id: 'top_speed_200',
    name: 'Speed Demon',
    description: 'Reach 200 km/h in any race',
    icon: '💨',
    reward: 700,
    repReward: 20,
    check: (result) => (result.topSpeedKmh || 0) >= 200,
  },
  {
    id: 'all_modes',
    name: 'Versatile Racer',
    description: 'Complete races in 3 different modes today',
    icon: '🏁',
    reward: 900,
    repReward: 25,
    check: (result, state) => (state.todayModes || []).length >= 3,
  },
  {
    id: 'career_win',
    name: 'Career Progress',
    description: 'Win a career mode race',
    icon: '🏆',
    reward: 650,
    repReward: 20,
    check: (result) => result.won === true && result.isCareer === true,
  },
  {
    id: 'sub_8_60ft',
    name: 'Quick Launch',
    description: 'Complete a race with 60ft time under 1.5s',
    icon: '🚀',
    reward: 850,
    repReward: 22,
    check: (result) => result.split60ft !== null && result.split60ft < 1.5 && result.won,
  },
  {
    id: 'night_racer',
    name: 'Night Racer',
    description: 'Win a race at night',
    icon: '🌙',
    reward: 600,
    repReward: 18,
    check: (result) => result.won === true && result.weather === 'night',
  },
  {
    id: 'rain_master',
    name: 'Rain Master',
    description: 'Win a race in the rain',
    icon: '🌧️',
    reward: 700,
    repReward: 20,
    check: (result) => result.won === true && result.weather === 'rain',
  },
  {
    id: 'ghost_racer',
    name: 'Beat Your Best',
    description: 'Race against your ghost car and win',
    icon: '👻',
    reward: 1000,
    repReward: 30,
    check: (result) => result.won === true && result.isGhostRace === true,
  },
];

// Get today's date string for challenge seeding
function getTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// Hash a string to a number for deterministic challenge selection
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// Get today's challenge
export function getTodayChallenge() {
  const today = getTodayString();
  const hash = hashString(today);
  const index = hash % CHALLENGES.length;
  return { ...CHALLENGES[index], date: today };
}

// Get all challenges for reference
export function getAllChallenges() {
  return CHALLENGES;
}

// Check if today's challenge is completed
export async function isChallengeCompleted() {
  const today = getTodayString();
  const completed = await dbGetChallenge(`completed_${today}`);
  return completed === true;
}

// Mark today's challenge as completed
export async function completeChallenge() {
  const today = getTodayString();
  await dbSetChallenge(`completed_${today}`, true);
  
  // Update streak
  let streak = await getChallengeStreak();
  streak += 1;
  await setChallengeStreak(streak);
  
  // Track today's completion date
  await dbSetChallenge('lastCompleted', today);
  
  return streak;
}

// Get challenge streak (consecutive days completed)
export async function getChallengeStreak() {
  const streak = await dbGetChallenge('streak');
  return streak || 0;
}

// Set challenge streak
export async function setChallengeStreak(streak) {
  await dbSetChallenge('streak', streak);
}

// Check and update streak on game load (reset if missed a day)
export async function checkStreak() {
  const lastCompleted = await dbGetChallenge('lastCompleted');
  if (!lastCompleted) return;
  
  const today = getTodayString();
  if (lastCompleted === today) return; // Already completed today
  
  // Check if last completion was yesterday
  const lastDate = new Date(lastCompleted);
  const todayDate = new Date(today);
  const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));
  
  if (diffDays > 1) {
    // Missed a day, reset streak
    await setChallengeStreak(0);
  }
}

// Get today's race progress for challenge checking
export async function getTodayProgress() {
  const today = getTodayString();
  const progress = await dbGetChallenge(`progress_${today}`);
  return progress || { wins: 0, modes: [] };
}

// Update today's progress after a race
export async function updateTodayProgress(raceResult) {
  const today = getTodayString();
  const progress = await getTodayProgress();

  if (raceResult.won) {
    progress.wins = (progress.wins || 0) + 1;
    progress.winStreak = (progress.winStreak || 0) + 1;
  } else {
    progress.winStreak = 0;
  }

  if (raceResult.raceMode && !(progress.modes || []).includes(raceResult.raceMode)) {
    if (!progress.modes) progress.modes = [];
    progress.modes.push(raceResult.raceMode);
  }

  await dbSetChallenge(`progress_${today}`, progress);
  return progress;
}

// Check if a race result completes today's challenge
export async function checkChallengeCompletion(raceResult) {
  await checkStreak();
  const alreadyCompleted = await isChallengeCompleted();
  if (alreadyCompleted) return false;

  const challenge = getTodayChallenge();

  // Update progress first and evaluate against the fresh progress
  const progress = await updateTodayProgress(raceResult);

  const state = {
    todayWins: progress.winStreak !== undefined ? progress.winStreak : progress.wins,
    totalTodayWins: progress.wins,
    todayModes: progress.modes,
  };

  return challenge.check(raceResult, state);
}

// Get challenge reward info
export function getChallengeReward() {
  const challenge = getTodayChallenge();
  return {
    reward: challenge.reward,
    repReward: challenge.repReward,
  };
}

// Get streak bonus multiplier
export function getStreakBonus(streak) {
  if (streak >= 30) return 2.0; // Monthly streak: 2x
  if (streak >= 14) return 1.75; // 2 weeks: 1.75x
  if (streak >= 7) return 1.5; // Weekly: 1.5x
  if (streak >= 3) return 1.25; // 3 days: 1.25x
  return 1.0;
}

// Get formatted streak display text
export function getStreakDisplay(streak) {
  if (streak === 0) return '';
  if (streak >= 30) return `🔥 ${streak} Day Streak! (2x Bonus)`;
  if (streak >= 14) return `🔥 ${streak} Day Streak! (1.75x Bonus)`;
  if (streak >= 7) return `🔥 ${streak} Day Streak! (1.5x Bonus)`;
  if (streak >= 3) return `🔥 ${streak} Day Streak! (1.25x Bonus)`;
  return `🔥 ${streak} Day Streak`;
}
