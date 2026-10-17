// IndexedDB-based persistence layer for the car racing game.
// Supports multiple save slots with async operations.
// All data is stored in IndexedDB via db.js.

import {
  getSaveSlot,
  setSaveSlot,
  deleteSaveSlot,
  getAllSaveSlots,
  getSetting,
  setSetting,
  validateSaveData,
  migrateFromLocalStorage
} from './db.js';

// Current active save slot (set at game start)
let _currentSlot = 0;
let _saveData = null; // Cached save data for the current slot

// Default save data template
function createDefaultSave() {
  return {
    slotId: _currentSlot,
    money: 5000,
    ownedCarIds: [1], // Start with car #1
    ownedEngineIds: [],
    ownedTurboIds: [],
    ownedUpgradeIds: [],
    installedEngine: {},
    installedTurbo: {},
    installedUpgrade: {},
    tuning: {},
    currentCarId: 1,
    engineHealth: {},
    reputation: 0,
    careerProgress: [],
    personalBests: {},
    partsWear: {},
    paint: {},
    livery: {},
    auctionListings: [],
    tournamentState: { round: 0, wins: 0, losses: 0, completed: false },
    volume: 50,
    achievements: [],
    winStreak: 0,
    bestQuarterTime: null,
    bestReactionTime: null,
    totalRaces: 0,
    totalWins: 0,
    difficulty: 'normal',
    weather: 'clear',
    hasTuned: false,
    hasCustomPaint: false,
    totalUpgrades: 0,
    tournamentWins: 0
  };
}

// Initialize the save system - migrate from localStorage if needed
export async function initSaveSystem() {
  const migrated = await migrateFromLocalStorage();
  if (migrated) {
    console.log('Save system: migrated from localStorage');
  }
  
  // Load current slot
  await loadSlot(0);
}

// Set the current active save slot
export function getCurrentSlot() {
  return _currentSlot;
}

// Load a specific save slot into cache
export async function loadSlot(slotId) {
  _currentSlot = slotId;
  let data = await getSaveSlot(slotId);
  
  if (!data) {
    // Create new save
    data = createDefaultSave();
    data.slotId = slotId;
    await setSaveSlot(slotId, data);
  } else {
    // Validate and repair if needed
    const { errors, repaired } = validateSaveData(data);
    if (errors.length > 0) {
      console.warn(`Save slot ${slotId} corrupted, auto-repairing:`, errors);
      await setSaveSlot(slotId, repaired);
      data = repaired;
    }
  }
  
  _saveData = data;
  return data;
}

// Save current cached data to IndexedDB
export async function saveCurrentSlot() {
  if (!_saveData) return;
  _saveData.slotId = _currentSlot;
  await setSaveSlot(_currentSlot, _saveData);
}

// Delete a save slot
export async function removeSlot(slotId) {
  await deleteSaveSlot(slotId);
  if (slotId === _currentSlot) {
    _saveData = null;
    await loadSlot(0);
  }
}

// Get all save slots for comparison
export async function listAllSlots() {
  return await getAllSaveSlots();
}

// Ensure we have current save data loaded
async function ensureData() {
  if (!_saveData) {
    await loadSlot(_currentSlot);
  }
  return _saveData;
}

// Auto-save after modifying data
async function autoSave() {
  await saveCurrentSlot();
}

// ==================== Money ====================

export async function getMoney() {
  const data = await ensureData();
  return data.money || 0;
}

export async function setMoney(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Money must be a finite, non-negative number');
  }
  const data = await ensureData();
  data.money = amount;
  await autoSave();
}

export async function addMoney(amount) {
  const data = await ensureData();
  data.money = (data.money || 0) + amount;
  await autoSave();
}

// ==================== Owned Cars ====================

export async function getOwnedCarIds() {
  const data = await ensureData();
  return data.ownedCarIds || [];
}

export async function setOwnedCarIds(ids) {
  const data = await ensureData();
  data.ownedCarIds = ids;
  await autoSave();
}

export async function addOwnedCar(carId) {
  const data = await ensureData();
  if (!data.ownedCarIds) data.ownedCarIds = [];
  if (!data.ownedCarIds.includes(carId)) {
    data.ownedCarIds.push(carId);
    await autoSave();
    return true;
  }
  return false;
}

// ==================== Owned Engines ====================

export async function getOwnedEngineIds() {
  const data = await ensureData();
  return data.ownedEngineIds || [];
}

export async function setOwnedEngineIds(ids) {
  const data = await ensureData();
  data.ownedEngineIds = ids;
  await autoSave();
}

export async function addOwnedEngine(engineId) {
  const data = await ensureData();
  if (!data.ownedEngineIds) data.ownedEngineIds = [];
  if (!data.ownedEngineIds.includes(engineId)) {
    data.ownedEngineIds.push(engineId);
    await autoSave();
    return true;
  }
  return false;
}

// ==================== Owned Turbos ====================

export async function getOwnedTurboIds() {
  const data = await ensureData();
  return data.ownedTurboIds || [];
}

export async function setOwnedTurboIds(ids) {
  const data = await ensureData();
  data.ownedTurboIds = ids;
  await autoSave();
}

export async function addOwnedTurbo(turboId) {
  const data = await ensureData();
  if (!data.ownedTurboIds) data.ownedTurboIds = [];
  if (!data.ownedTurboIds.includes(turboId)) {
    data.ownedTurboIds.push(turboId);
    await autoSave();
    return true;
  }
  return false;
}

// ==================== Installed Engine ====================

export async function getInstalledEngineForCar(carId) {
  const data = await ensureData();
  return (data.installedEngine && data.installedEngine[carId]) || null;
}

export async function setInstalledEngineForCar(carId, engineId) {
  const data = await ensureData();
  if (!data.installedEngine) data.installedEngine = {};
  data.installedEngine[carId] = engineId;
  await autoSave();
}

// ==================== Installed Turbo ====================

export async function getInstalledTurboForCar(carId) {
  const data = await ensureData();
  return (data.installedTurbo && data.installedTurbo[carId]) || null;
}

export async function setInstalledTurboForCar(carId, turboId) {
  const data = await ensureData();
  if (!data.installedTurbo) data.installedTurbo = {};
  data.installedTurbo[carId] = turboId;
  await autoSave();
}

// ==================== Owned Upgrades ====================

export async function getOwnedUpgradeIds() {
  const data = await ensureData();
  return data.ownedUpgradeIds || [];
}

export async function setOwnedUpgradeIds(ids) {
  const data = await ensureData();
  data.ownedUpgradeIds = ids;
  await autoSave();
}

export async function addOwnedUpgrade(upgradeId) {
  const data = await ensureData();
  if (!data.ownedUpgradeIds) data.ownedUpgradeIds = [];
  if (!data.ownedUpgradeIds.includes(upgradeId)) {
    data.ownedUpgradeIds.push(upgradeId);
    await autoSave();
    return true;
  }
  return false;
}

// ==================== Installed Upgrades ====================

export async function getInstalledUpgradeForCar(carId, slot) {
  const data = await ensureData();
  if (!data.installedUpgrade || !data.installedUpgrade[carId]) return null;
  return data.installedUpgrade[carId][slot] || null;
}

export async function setInstalledUpgradeForCar(carId, slot, upgradeId) {
  const data = await ensureData();
  if (!data.installedUpgrade) data.installedUpgrade = {};
  if (!data.installedUpgrade[carId]) data.installedUpgrade[carId] = {};
  data.installedUpgrade[carId][slot] = upgradeId;
  await autoSave();
}

// ==================== Tuning ====================

export async function getCarTuning(carId) {
  const data = await ensureData();
  return (data.tuning && data.tuning[carId]) || null;
}

export async function setCarTuning(carId, tuning) {
  const data = await ensureData();
  if (!data.tuning) data.tuning = {};
  data.tuning[carId] = tuning;
  await autoSave();
}

// ==================== Current Car ====================

export async function getCurrentCarId() {
  const data = await ensureData();
  const id = data.currentCarId;
  if (!id) return null;
  const parsed = parseInt(id, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function setCurrentCarId(id) {
  if (id === null || id === undefined) {
    const data = await ensureData();
    data.currentCarId = null;
    await autoSave();
    return;
  }
  const data = await ensureData();
  data.currentCarId = id;
  await autoSave();
}

// ==================== Engine Health ====================

export async function getEngineHealth(carId) {
  const data = await ensureData();
  return (data.engineHealth && data.engineHealth[carId]) || 100;
}

export async function setEngineHealth(carId, health) {
  const data = await ensureData();
  if (!data.engineHealth) data.engineHealth = {};
  data.engineHealth[carId] = Math.max(0, Math.min(100, health));
  await autoSave();
}

// ==================== Reputation ====================

export async function getReputation() {
  const data = await ensureData();
  return data.reputation || 0;
}

export async function setReputation(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Reputation must be a finite, non-negative number');
  }
  const data = await ensureData();
  data.reputation = amount;
  await autoSave();
}

export async function addReputation(amount) {
  const data = await ensureData();
  data.reputation = (data.reputation || 0) + amount;
  await autoSave();
}

// ==================== Career Progress ====================

export async function getCareerProgress() {
  const data = await ensureData();
  return data.careerProgress || [];
}

export async function setCareerProgress(ids) {
  const data = await ensureData();
  data.careerProgress = ids;
  await autoSave();
}

export async function addCareerRace(raceId) {
  const data = await ensureData();
  if (!data.careerProgress) data.careerProgress = [];
  if (!data.careerProgress.includes(raceId)) {
    data.careerProgress.push(raceId);
    await autoSave();
  }
}

// ==================== Personal Bests ====================

export async function getPersonalBest(raceId) {
  const data = await ensureData();
  return (data.personalBests && data.personalBests[raceId]) || null;
}

export async function setPersonalBest(raceId, time) {
  const data = await ensureData();
  if (!data.personalBests) data.personalBests = {};
  const existing = data.personalBests[raceId];
  if (existing === null || existing === undefined || time < existing) {
    data.personalBests[raceId] = time;
    await autoSave();
    return true; // new best
  }
  return false;
}

// ==================== Parts Wear ====================

export async function getPartsWear(carId, slot) {
  const data = await ensureData();
  if (!data.partsWear || !data.partsWear[carId]) return 100;
  return data.partsWear[carId][slot] || 100;
}

export async function setPartsWear(carId, slot, wear) {
  const data = await ensureData();
  if (!data.partsWear) data.partsWear = {};
  if (!data.partsWear[carId]) data.partsWear[carId] = {};
  data.partsWear[carId][slot] = Math.max(0, Math.min(100, wear));
  await autoSave();
}

export async function degradePartsWear(carId, slot, amount) {
  const data = await ensureData();
  if (!data.partsWear) data.partsWear = {};
  if (!data.partsWear[carId]) data.partsWear[carId] = {};
  const current = data.partsWear[carId][slot] || 100;
  data.partsWear[carId][slot] = Math.max(0, Math.min(100, current - amount));
  await autoSave();
}

// ==================== Paint ====================

export async function getCarPaint(carId) {
  const data = await ensureData();
  return (data.paint && data.paint[carId]) || 0xd97706;
}

export async function setCarPaint(carId, color) {
  const data = await ensureData();
  if (!data.paint) data.paint = {};
  data.paint[carId] = color;
  await autoSave();
}

// ==================== Livery ====================

export async function getCarLivery(carId) {
  const data = await ensureData();
  return (data.livery && data.livery[carId]) || 'stock';
}

export async function setCarLivery(carId, livery) {
  const data = await ensureData();
  if (!data.livery) data.livery = {};
  data.livery[carId] = livery;
  await autoSave();
}

// ==================== Auction Listings ====================

export async function getAuctionListings() {
  const data = await ensureData();
  return data.auctionListings || [];
}

export async function setAuctionListings(listings) {
  const data = await ensureData();
  data.auctionListings = listings;
  await autoSave();
}

export async function addAuctionListing(listing) {
  const data = await ensureData();
  if (!data.auctionListings) data.auctionListings = [];
  data.auctionListings.push(listing);
  await autoSave();
}

export async function removeAuctionListing(index) {
  const data = await ensureData();
  if (data.auctionListings && index >= 0 && index < data.auctionListings.length) {
    data.auctionListings.splice(index, 1);
    await autoSave();
  }
}

// ==================== Tournament State ====================

export async function getTournamentState() {
  const data = await ensureData();
  return data.tournamentState || { round: 0, wins: 0, losses: 0, completed: false };
}

export async function setTournamentState(state) {
  const data = await ensureData();
  data.tournamentState = state;
  await autoSave();
}

// ==================== Volume ====================

export async function getVolume() {
  const data = await ensureData();
  const vol = data.volume === null ? 50 : Number(data.volume);
  return Number.isFinite(vol) ? Math.max(0, Math.min(100, vol)) : 50;
}

export async function setVolume(vol) {
  const value = Math.max(0, Math.min(100, Math.round(vol)));
  const data = await ensureData();
  data.volume = value;
  await saveData(data);
}

// ==================== Audio Mixer ====================

export async function getSfxVolume() {
  return await getSetting('sfxVolume') ?? 50;
}

export async function setSfxVolume(vol) {
  await setSetting('sfxVolume', Math.max(0, Math.min(100, Math.round(vol))));
}

export async function getUiVolume() {
  return await getSetting('uiVolume') ?? 50;
}

export async function setUiVolume(vol) {
  await setSetting('uiVolume', Math.max(0, Math.min(100, Math.round(vol))));
}

// ==================== Achievements ====================

export async function getUnlockedAchievements() {
  const data = await ensureData();
  return data.achievements || [];
}

export async function unlockAchievement(id) {
  const data = await ensureData();
  if (!data.achievements) data.achievements = [];
  if (!data.achievements.includes(id)) {
    data.achievements.push(id);
    await autoSave();
    return true; // newly unlocked
  }
  return false;
}

export async function isAchievementUnlocked(id) {
  const data = await ensureData();
  return (data.achievements || []).includes(id);
}

// ==================== Win Streak ====================

export async function getWinStreak() {
  const data = await ensureData();
  return data.winStreak || 0;
}

export async function setWinStreak(streak) {
  const data = await ensureData();
  data.winStreak = Math.max(0, streak);
  await autoSave();
}

export async function incrementWinStreak() {
  const data = await ensureData();
  data.winStreak = (data.winStreak || 0) + 1;
  await autoSave();
}

export async function resetWinStreak() {
  const data = await ensureData();
  data.winStreak = 0;
  await autoSave();
}

// ==================== Best Times ====================

export async function getBestQuarterTime() {
  const data = await ensureData();
  const time = data.bestQuarterTime;
  return (time !== null && time !== undefined && Number.isFinite(time)) ? time : null;
}

export async function setBestQuarterTime(time) {
  const data = await ensureData();
  const current = data.bestQuarterTime;
  if (current === null || current === undefined || time < current) {
    data.bestQuarterTime = time;
    await autoSave();
    return true;
  }
  return false;
}

export async function getBestReactionTime() {
  const data = await ensureData();
  const time = data.bestReactionTime;
  return (time !== null && time !== undefined && Number.isFinite(time)) ? time : null;
}

export async function setBestReactionTime(time) {
  const data = await ensureData();
  const current = data.bestReactionTime;
  if (current === null || current === undefined || time < current) {
    data.bestReactionTime = time;
    await autoSave();
    return true;
  }
  return false;
}

// ==================== Total Stats ====================

export async function getTotalRaces() {
  const data = await ensureData();
  return data.totalRaces || 0;
}

export async function incrementTotalRaces() {
  const data = await ensureData();
  data.totalRaces = (data.totalRaces || 0) + 1;
  await autoSave();
}

export async function getTotalWins() {
  const data = await ensureData();
  return data.totalWins || 0;
}

export async function incrementTotalWins() {
  const data = await ensureData();
  data.totalWins = (data.totalWins || 0) + 1;
  await autoSave();
}

// ==================== Difficulty ====================

export async function getDifficulty() {
  const data = await ensureData();
  return data.difficulty || 'normal';
}

export async function setDifficulty(difficulty) {
  const data = await ensureData();
  data.difficulty = difficulty;
  await autoSave();
}

// ==================== Weather ====================

export async function getWeather() {
  const data = await ensureData();
  return data.weather || 'clear';
}

export async function setWeather(weather) {
  const data = await ensureData();
  data.weather = weather;
  await autoSave();
}

// ==================== Tuning Flag ====================

export async function getHasTuned() {
  const data = await ensureData();
  return data.hasTuned || false;
}

export async function setHasTuned() {
  const data = await ensureData();
  data.hasTuned = true;
  await autoSave();
}

// ==================== Custom Paint Flag ====================

export async function getHasCustomPaint() {
  const data = await ensureData();
  return data.hasCustomPaint || false;
}

export async function setHasCustomPaint() {
  const data = await ensureData();
  data.hasCustomPaint = true;
  await autoSave();
}

// ==================== Total Upgrades ====================

export async function getTotalUpgradesInstalled() {
  const data = await ensureData();
  return data.totalUpgrades || 0;
}

export async function incrementTotalUpgrades() {
  const data = await ensureData();
  data.totalUpgrades = (data.totalUpgrades || 0) + 1;
  await autoSave();
}

// ==================== Tournament Wins ====================

export async function getTournamentWins() {
  const data = await ensureData();
  return data.tournamentWins || 0;
}

export async function incrementTournamentWins() {
  const data = await ensureData();
  data.tournamentWins = (data.tournamentWins || 0) + 1;
  await autoSave();
}

// ==================== Export/Import ====================

export async function exportSave(slotId) {
  const data = await getSaveSlot(slotId);
  if (!data) return null;
  
  // Create export object
  const exportData = {
    version: 1,
    exportDate: new Date().toISOString(),
    game: 'StreetRacingDrag',
    data: data
  };
  
  return JSON.stringify(exportData, null, 2);
}

export function importSave(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    
    // Validate structure
    if (!parsed || parsed.game !== 'StreetRacingDrag') {
      throw new Error('Invalid save file format');
    }
    
    if (!parsed.data) {
      throw new Error('Save file has no data');
    }
    
    // Validate and repair
    const { errors, repaired } = validateSaveData(parsed.data);
    if (errors.length > 5) {
      throw new Error('Save file is too corrupted to import');
    }
    
    return { data: repaired, warnings: errors };
  } catch (e) {
    throw new Error(`Import failed: ${e.message}`);
  }
}

export async function importSaveToSlot(slotId, jsonString) {
  const { data, warnings } = importSave(jsonString);
  data.slotId = slotId;
  await setSaveSlot(slotId, data);
  return warnings;
}

// ==================== Global Settings (not per-slot) ====================

// These settings are stored globally, not per save slot
export async function getLanguage() {
  return await getSetting('language') || 'en';
}

export async function setLanguage(lang) {
  await setSetting('language', lang);
}

export async function getColorblindMode() {
  return await getSetting('colorblind') || false;
}

export async function setColorblindMode(enabled) {
  await setSetting('colorblind', enabled);
}

export async function getReducedMotion() {
  return await getSetting('reducedMotion') || false;
}

export async function setReducedMotion(enabled) {
  await setSetting('reducedMotion', enabled);
}

export async function getTextScale() {
  return await getSetting('textScale') || 1.0;
}

export async function setTextScale(scale) {
  await setSetting('textScale', Math.max(0.5, Math.min(2.0, scale)));
}

export async function getTrack() {
  return await getSetting('track') || 'city';
}

export async function setTrack(track) {
  await setSetting('track', track);
}

export async function getTimeOfDay() {
  return await getSetting('timeOfDay') || 'day';
}

export async function setTimeOfDay(timeOfDay) {
  await setSetting('timeOfDay', timeOfDay);
}

export async function getFpsCounter() {
  return await getSetting('fpsCounter') || false;
}

export async function setFpsCounter(enabled) {
  await setSetting('fpsCounter', enabled);
}

export async function getBloom() {
  return await getSetting('bloom') || false;
}

export async function setBloom(enabled) {
  await setSetting('bloom', enabled);
}

export async function getMotionBlur() {
  return await getSetting('motionBlur') || false;
}

export async function setMotionBlur(enabled) {
  await setSetting('motionBlur', enabled);
}

export async function getChromaticAberration() {
  return await getSetting('chromaticAberration') || false;
}

export async function setChromaticAberration(enabled) {
  await setSetting('chromaticAberration', enabled);
}

// ==================== Factory Reset ====================

export async function factoryReset(slotId) {
  await deleteSaveSlot(slotId);
  if (slotId === _currentSlot) {
    _saveData = null;
    await loadSlot(0);
  }
}

// ==================== Get Full Save Data ====================

export async function getFullSaveData() {
  const data = await ensureData();
  return { ...data }; // Return a copy
}

// ==================== Build Presets ====================

export async function getBuildPresets() {
  const data = await ensureData();
  return data.buildPresets || [];
}

export async function setBuildPresets(presets) {
  const data = await ensureData();
  data.buildPresets = presets;
  await saveData(data);
}

// ==================== Hidden Achievements ====================

export async function getHiddenAchievements() {
  const data = await ensureData();
  return data.hiddenAchievements || {};
}

export async function unlockHiddenAchievement(id) {
  const data = await ensureData();
  if (!data.hiddenAchievements) data.hiddenAchievements = {};
  if (data.hiddenAchievements[id]) return; // Already unlocked
  data.hiddenAchievements[id] = Date.now();
  await saveData(data);
}

export async function isHiddenAchievementUnlocked(id) {
  const data = await ensureData();
  return !!(data.hiddenAchievements && data.hiddenAchievements[id]);
}

// ==================== Konami Code Unlock ====================

export async function getKonamiUnlocked() {
  const data = await ensureData();
  return data.konamiUnlocked || false;
}

export async function setKonamiUnlocked(enabled) {
  const data = await ensureData();
  data.konamiUnlocked = enabled;
  await saveData(data);
}

// ==================== Weather Wins Tracking ====================

export async function getWeatherWins() {
  const data = await ensureData();
  return data.weatherWins || {};
}

export async function addWeatherWin(weather) {
  const data = await ensureData();
  if (!data.weatherWins) data.weatherWins = {};
  data.weatherWins[weather] = (data.weatherWins[weather] || 0) + 1;
  await saveData(data);
}

// ==================== Night Wins Tracking ====================

export async function getNightWins() {
  const data = await ensureData();
  return data.nightWins || 0;
}

export async function addNightWin() {
  const data = await ensureData();
  data.nightWins = (data.nightWins || 0) + 1;
  await saveData(data);
}

// ==================== Top Speed Tracking ====================

export async function getAllTimeTopSpeed() {
  const data = await ensureData();
  return data.allTimeTopSpeed || 0;
}

export async function setAllTimeTopSpeed(speed) {
  const data = await ensureData();
  data.allTimeTopSpeed = Math.max(data.allTimeTopSpeed || 0, speed);
  await saveData(data);
}
