import { getSignaturePaint } from './signaturePaint.js';
// IndexedDB-based persistence layer for Street Racing: Drag.
// Supports multiple save slots with synchronous in-memory cache and
// background IndexedDB persistence so both sync and async callers work reliably.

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
let _saveData = createDefaultSave();

const DEFAULT_SETTINGS = {
  sfxVolume: 50,
  uiVolume: 50,
  language: 'en',
  colorblind: false,
  reducedMotion: false,
  textScale: 1.0,
  track: 'city',
  timeOfDay: 'day',
  fpsCounter: false,
  bloom: false,
  motionBlur: false,
  chromaticAberration: false
};

const _settingsCache = { ...DEFAULT_SETTINGS };

// Default save data template
function createDefaultSave() {
  return {
    slotId: _currentSlot,
    money: 5000,
    ownedCarIds: [],
    ownedEngineIds: [],
    ownedTurboIds: [],
    ownedUpgradeIds: [],
    installedEngine: {},
    installedTurbo: {},
    installedUpgrade: {},
    tuning: {},
    currentCarId: null,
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
    hiddenAchievements: [],
    konamiUnlocked: false,
    weatherWins: [],
    nightWins: 0,
    allTimeTopSpeed: 0,
    buildPresets: [],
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
    tournamentWins: 0,
    activeSponsor: null,
    sponsorProgress: {},
    completedSponsors: []
  };
}

function getData() {
  if (!_saveData) {
    _saveData = createDefaultSave();
  }
  return _saveData;
}

function persistSlot() {
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return saveCurrentSlot().catch((err) => {
    console.warn('Save system: failed to persist slot', err);
  });
}

function persistSetting(key, value) {
  _settingsCache[key] = value;
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return setSetting(key, value).catch((err) => {
    console.warn(`Save system: failed to persist setting ${key}`, err);
  });
}

// Initialize the save system - migrate from localStorage if needed and hydrate caches
export async function initSaveSystem() {
  if (typeof indexedDB === 'undefined') {
    _saveData = createDefaultSave();
    return;
  }

  try {
    const migrated = await migrateFromLocalStorage();
    if (migrated) {
      console.log('Save system: migrated from localStorage');
    }
  } catch (err) {
    console.warn('Save system: localStorage migration warning:', err);
  }

  // Hydrate global settings cache
  await Promise.all(
    Object.keys(DEFAULT_SETTINGS).map(async (key) => {
      try {
        const val = await getSetting(key);
        if (val !== undefined && val !== null) {
          _settingsCache[key] = val;
        }
      } catch (err) {
        console.warn(`Save system: failed to load setting ${key}:`, err);
      }
    })
  );

  // Load current slot
  await loadSlot(0);
}

// Get the current active save slot
export function getCurrentSlot() {
  return _currentSlot;
}

// Load a specific save slot into cache
export async function loadSlot(slotId) {
  _currentSlot = slotId;
  let data = await getSaveSlot(slotId);

  if (!data) {
    data = createDefaultSave();
    data.slotId = slotId;
    await setSaveSlot(slotId, data);
  } else {
    const { errors, repaired } = validateSaveData(data);
    if (errors.length > 0) {
      console.warn(`Save slot ${slotId} corrupted, auto-repairing:`, errors);
      await setSaveSlot(slotId, repaired);
      data = repaired;
    }
    // Ensure newer fields exist on older saves
    data = { ...createDefaultSave(), ...data, slotId };
  }

  _saveData = data;
  return data;
}

// Save current cached data to IndexedDB
export async function saveCurrentSlot() {
  if (!_saveData) return;
  _saveData.slotId = _currentSlot;
  _saveData.lastSaved = Date.now();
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

// ==================== Money ====================

export function getMoney() {
  return Number(getData().money) || 0;
}

export function setMoney(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) {
    throw new RangeError('Money amount must be a non-negative finite number');
  }
  getData().money = Math.round(num);
  return persistSlot();
}

export function addMoney(amount) {
  const current = getMoney();
  return setMoney(Math.max(0, current + Number(amount || 0)));
}

// ==================== Owned Cars ====================

export function getOwnedCarIds() {
  return getData().ownedCarIds || [];
}

export function setOwnedCarIds(ids) {
  getData().ownedCarIds = Array.isArray(ids) ? [...ids] : [];
  return persistSlot();
}

export function addOwnedCar(carId) {
  const data = getData();
  if (!Array.isArray(data.ownedCarIds)) data.ownedCarIds = [];
  if (!data.ownedCarIds.includes(carId)) {
    data.ownedCarIds.push(carId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Owned Engines ====================

export function getOwnedEngineIds() {
  return getData().ownedEngineIds || [];
}

export function setOwnedEngineIds(ids) {
  getData().ownedEngineIds = Array.isArray(ids) ? [...ids] : [];
  return persistSlot();
}

export function addOwnedEngine(engineId) {
  const data = getData();
  if (!Array.isArray(data.ownedEngineIds)) data.ownedEngineIds = [];
  if (!data.ownedEngineIds.includes(engineId)) {
    data.ownedEngineIds.push(engineId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Owned Turbos ====================

export function getOwnedTurboIds() {
  return getData().ownedTurboIds || [];
}

export function setOwnedTurboIds(ids) {
  getData().ownedTurboIds = Array.isArray(ids) ? [...ids] : [];
  return persistSlot();
}

export function addOwnedTurbo(turboId) {
  const data = getData();
  if (!Array.isArray(data.ownedTurboIds)) data.ownedTurboIds = [];
  if (!data.ownedTurboIds.includes(turboId)) {
    data.ownedTurboIds.push(turboId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Installed Parts ====================

export function getInstalledEngineForCar(carId) {
  return getData().installedEngine?.[carId] ?? null;
}

export function setInstalledEngineForCar(carId, engineId) {
  const data = getData();
  if (!data.installedEngine) data.installedEngine = {};
  data.installedEngine[carId] = engineId;
  return persistSlot();
}

export function getInstalledTurboForCar(carId) {
  return getData().installedTurbo?.[carId] ?? null;
}

export function setInstalledTurboForCar(carId, turboId) {
  const data = getData();
  if (!data.installedTurbo) data.installedTurbo = {};
  data.installedTurbo[carId] = turboId;
  return persistSlot();
}

// ==================== Upgrades ====================

export function getOwnedUpgradeIds() {
  return getData().ownedUpgradeIds || [];
}

export function setOwnedUpgradeIds(ids) {
  getData().ownedUpgradeIds = Array.isArray(ids) ? [...ids] : [];
  return persistSlot();
}

export function addOwnedUpgrade(upgradeId) {
  const data = getData();
  if (!Array.isArray(data.ownedUpgradeIds)) data.ownedUpgradeIds = [];
  if (!data.ownedUpgradeIds.includes(upgradeId)) {
    data.ownedUpgradeIds.push(upgradeId);
    return persistSlot();
  }
  return Promise.resolve();
}

export function getInstalledUpgradeForCar(carId, slot) {
  return getData().installedUpgrade?.[carId]?.[slot] ?? null;
}

export function setInstalledUpgradeForCar(carId, slot, upgradeId) {
  const data = getData();
  if (!data.installedUpgrade) data.installedUpgrade = {};
  if (!data.installedUpgrade[carId]) data.installedUpgrade[carId] = {};
  data.installedUpgrade[carId][slot] = upgradeId;
  return persistSlot();
}

// ==================== Tuning ====================

export function getCarTuning(carId) {
  return getData().tuning?.[carId] ?? null;
}

export function setCarTuning(carId, tuning) {
  const data = getData();
  if (!data.tuning) data.tuning = {};
  data.tuning[carId] = tuning;
  return persistSlot();
}

// ==================== Current Car ====================

export function getCurrentCarId() {
  return getData().currentCarId ?? null;
}

export function setCurrentCarId(id) {
  getData().currentCarId = id;
  return persistSlot();
}

// ==================== Engine Health ====================

export function getEngineHealth(carId) {
  const health = getData().engineHealth?.[carId];
  return health === undefined || health === null ? 100 : Number(health);
}

export function setEngineHealth(carId, health) {
  const data = getData();
  if (!data.engineHealth) data.engineHealth = {};
  data.engineHealth[carId] = Math.max(0, Math.min(100, Number(health)));
  return persistSlot();
}

// ==================== Reputation ====================

export function getReputation() {
  return Number(getData().reputation) || 0;
}

export function setReputation(amount) {
  getData().reputation = Math.max(0, Math.round(Number(amount) || 0));
  return persistSlot();
}

export function addReputation(amount) {
  return setReputation(getReputation() + Number(amount || 0));
}

// ==================== Career Progress ====================

export function getCareerProgress() {
  return getData().careerProgress || [];
}

export function setCareerProgress(ids) {
  getData().careerProgress = Array.isArray(ids) ? [...ids] : [];
  return persistSlot();
}

export function addCareerRace(raceId) {
  const data = getData();
  if (!Array.isArray(data.careerProgress)) data.careerProgress = [];
  if (!data.careerProgress.includes(raceId)) {
    data.careerProgress.push(raceId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Personal Bests ====================

export function getPersonalBest(raceId) {
  return getData().personalBests?.[raceId] ?? null;
}

export function setPersonalBest(raceId, time) {
  const data = getData();
  if (!data.personalBests) data.personalBests = {};
  const prev = data.personalBests[raceId];
  if (prev === undefined || prev === null || time < prev) {
    data.personalBests[raceId] = time;
    persistSlot();
    return true;
  }
  return false;
}

// ==================== Parts Wear ====================

export function getPartsWear(carId, slot) {
  const wear = getData().partsWear?.[carId]?.[slot];
  return wear === undefined || wear === null ? 100 : Number(wear);
}

export function setPartsWear(carId, slot, wear) {
  const data = getData();
  if (!data.partsWear) data.partsWear = {};
  if (!data.partsWear[carId]) data.partsWear[carId] = {};
  data.partsWear[carId][slot] = Math.max(0, Math.min(100, Number(wear)));
  return persistSlot();
}

export function degradePartsWear(carId, slot, amount) {
  const current = getPartsWear(carId, slot);
  return setPartsWear(carId, slot, Math.max(0, current - Number(amount || 0)));
}

// ==================== Paint & Livery ====================

export function getCarPaint(carId) {
  return getData().paint?.[carId] ?? getSignaturePaint(carId);
}

export function setCarPaint(carId, color) {
  const data = getData();
  if (!data.paint) data.paint = {};
  data.paint[carId] = color;
  return persistSlot();
}

export function getCarLivery(carId) {
  return getData().livery?.[carId] ?? null;
}

export function setCarLivery(carId, livery) {
  const data = getData();
  if (!data.livery) data.livery = {};
  data.livery[carId] = livery;
  return persistSlot();
}

// ==================== Auction House ====================

export function getAuctionListings() {
  return getData().auctionListings || [];
}

export function setAuctionListings(listings) {
  getData().auctionListings = Array.isArray(listings) ? listings : [];
  return persistSlot();
}

export function addAuctionListing(listing) {
  const data = getData();
  if (!Array.isArray(data.auctionListings)) data.auctionListings = [];
  data.auctionListings.push(listing);
  return persistSlot();
}

export function removeAuctionListing(index) {
  const data = getData();
  if (Array.isArray(data.auctionListings) && index >= 0 && index < data.auctionListings.length) {
    data.auctionListings.splice(index, 1);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Tournament ====================

export function getTournamentState() {
  return getData().tournamentState || { round: 0, wins: 0, losses: 0, completed: false };
}

export function setTournamentState(state) {
  getData().tournamentState = state;
  return persistSlot();
}

// ==================== Volume ====================

export function getVolume() {
  const vol = getData().volume;
  if (vol === undefined || vol === null) return 50;
  const num = Number(vol);
  return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 50;
}

export function setVolume(vol) {
  const value = Math.max(0, Math.min(100, Math.round(Number(vol) || 0)));
  getData().volume = value;
  return persistSlot();
}

// ==================== Audio Mixer ====================

export function getSfxVolume() {
  return _settingsCache.sfxVolume ?? 50;
}

export function setSfxVolume(vol) {
  return persistSetting('sfxVolume', Math.max(0, Math.min(100, Math.round(Number(vol) || 0))));
}

export function getUiVolume() {
  return _settingsCache.uiVolume ?? 50;
}

export function setUiVolume(vol) {
  return persistSetting('uiVolume', Math.max(0, Math.min(100, Math.round(Number(vol) || 0))));
}

// ==================== Achievements ====================

export function getUnlockedAchievements() {
  return getData().achievements || [];
}

export function unlockAchievement(id) {
  const data = getData();
  if (!Array.isArray(data.achievements)) data.achievements = [];
  if (!data.achievements.includes(id)) {
    data.achievements.push(id);
    persistSlot();
    return true;
  }
  return false;
}

export function isAchievementUnlocked(id) {
  return getUnlockedAchievements().includes(id);
}

// ==================== Win Streak & Records ====================

export function getWinStreak() {
  return Number(getData().winStreak) || 0;
}

export function setWinStreak(streak) {
  getData().winStreak = Math.max(0, Number(streak) || 0);
  return persistSlot();
}

export function incrementWinStreak() {
  const next = getWinStreak() + 1;
  setWinStreak(next);
  return next;
}

export function resetWinStreak() {
  return setWinStreak(0);
}

export function getBestQuarterTime() {
  return getData().bestQuarterTime ?? null;
}

export function setBestQuarterTime(time) {
  const data = getData();
  if (data.bestQuarterTime === null || data.bestQuarterTime === undefined || time < data.bestQuarterTime) {
    data.bestQuarterTime = time;
    persistSlot();
    return true;
  }
  return false;
}

export function getBestReactionTime() {
  return getData().bestReactionTime ?? null;
}

export function setBestReactionTime(time) {
  const data = getData();
  if (data.bestReactionTime === null || data.bestReactionTime === undefined || time < data.bestReactionTime) {
    data.bestReactionTime = time;
    persistSlot();
    return true;
  }
  return false;
}

// ==================== Counters ====================

export function getTotalRaces() {
  return Number(getData().totalRaces) || 0;
}

export function incrementTotalRaces() {
  const data = getData();
  data.totalRaces = (Number(data.totalRaces) || 0) + 1;
  persistSlot();
  return data.totalRaces;
}

export function getTotalWins() {
  return Number(getData().totalWins) || 0;
}

export function incrementTotalWins() {
  const data = getData();
  data.totalWins = (Number(data.totalWins) || 0) + 1;
  persistSlot();
  return data.totalWins;
}

// ==================== Difficulty & Weather ====================

export function getDifficulty() {
  return getData().difficulty || 'normal';
}

export function setDifficulty(difficulty) {
  getData().difficulty = difficulty;
  return persistSlot();
}

export function getWeather() {
  return getData().weather || 'clear';
}

export function setWeather(weather) {
  getData().weather = weather;
  return persistSlot();
}

// ==================== Flags ====================

export function getHasTuned() {
  return Boolean(getData().hasTuned);
}

export function setHasTuned() {
  getData().hasTuned = true;
  return persistSlot();
}

export function getHasCustomPaint() {
  return Boolean(getData().hasCustomPaint);
}

export function setHasCustomPaint() {
  getData().hasCustomPaint = true;
  return persistSlot();
}

export function getTotalUpgradesInstalled() {
  return Number(getData().totalUpgrades) || 0;
}

export function incrementTotalUpgrades() {
  const data = getData();
  data.totalUpgrades = (Number(data.totalUpgrades) || 0) + 1;
  persistSlot();
  return data.totalUpgrades;
}

export function getTournamentWins() {
  return Number(getData().tournamentWins) || 0;
}

export function incrementTournamentWins() {
  const data = getData();
  data.tournamentWins = (Number(data.tournamentWins) || 0) + 1;
  persistSlot();
  return data.tournamentWins;
}

// ==================== Export / Import ====================

export async function exportSave(slotId = _currentSlot) {
  const data = slotId === _currentSlot ? getData() : await getSaveSlot(slotId);
  if (!data) return null;
  return JSON.stringify(data, null, 2);
}

export function importSave(jsonString) {
  const parsed = JSON.parse(jsonString);
  const { errors, repaired } = validateSaveData(parsed);
  return { data: repaired, warnings: errors };
}

export async function importSaveToSlot(slotId, jsonString) {
  const { data, warnings } = importSave(jsonString);
  data.slotId = slotId;
  await setSaveSlot(slotId, data);
  if (slotId === _currentSlot) {
    _saveData = { ...createDefaultSave(), ...data };
  }
  return warnings;
}

// ==================== Global Settings (not per-slot) ====================

export function getLanguage() {
  return _settingsCache.language || 'en';
}

export function setLanguage(lang) {
  return persistSetting('language', lang);
}

export function getColorblindMode() {
  return Boolean(_settingsCache.colorblind);
}

export function setColorblindMode(enabled) {
  return persistSetting('colorblind', Boolean(enabled));
}

export function getReducedMotion() {
  return Boolean(_settingsCache.reducedMotion);
}

export function setReducedMotion(enabled) {
  return persistSetting('reducedMotion', Boolean(enabled));
}

export function getTextScale() {
  return Number(_settingsCache.textScale) || 1.0;
}

export function setTextScale(scale) {
  return persistSetting('textScale', Math.max(0.5, Math.min(2.0, Number(scale) || 1.0)));
}

export function getTrack() {
  return _settingsCache.track || 'city';
}

export function setTrack(track) {
  return persistSetting('track', track);
}

export function getTimeOfDay() {
  return _settingsCache.timeOfDay || 'day';
}

export function setTimeOfDay(timeOfDay) {
  return persistSetting('timeOfDay', timeOfDay);
}

export function getFpsCounter() {
  return Boolean(_settingsCache.fpsCounter);
}

export function setFpsCounter(enabled) {
  return persistSetting('fpsCounter', Boolean(enabled));
}

export function getBloom() {
  return Boolean(_settingsCache.bloom);
}

export function setBloom(enabled) {
  return persistSetting('bloom', Boolean(enabled));
}

export function getMotionBlur() {
  return Boolean(_settingsCache.motionBlur);
}

export function setMotionBlur(enabled) {
  return persistSetting('motionBlur', Boolean(enabled));
}

export function getChromaticAberration() {
  return Boolean(_settingsCache.chromaticAberration);
}

export function setChromaticAberration(enabled) {
  return persistSetting('chromaticAberration', Boolean(enabled));
}

// ==================== Factory Reset ====================

export async function factoryReset(slotId = _currentSlot) {
  await deleteSaveSlot(slotId);
  if (slotId === _currentSlot) {
    _saveData = null;
    await loadSlot(0);
  }
}

// ==================== Get Full Save Data ====================

export function getFullSaveData() {
  return { ...getData() };
}

// ==================== Build Presets ====================

export function getBuildPresets() {
  return getData().buildPresets || [];
}

export function setBuildPresets(presets) {
  getData().buildPresets = Array.isArray(presets) ? presets : [];
  return persistSlot();
}

// ==================== Hidden Achievements ====================

export function getHiddenAchievements() {
  return getData().hiddenAchievements || [];
}

export function unlockHiddenAchievement(id) {
  const data = getData();
  if (!Array.isArray(data.hiddenAchievements)) data.hiddenAchievements = [];
  if (!data.hiddenAchievements.includes(id)) {
    data.hiddenAchievements.push(id);
    persistSlot();
    return true;
  }
  return false;
}

export function isHiddenAchievementUnlocked(id) {
  return getHiddenAchievements().includes(id);
}

// ==================== Konami Code ====================

export function getKonamiUnlocked() {
  return Boolean(getData().konamiUnlocked);
}

export function setKonamiUnlocked(enabled) {
  getData().konamiUnlocked = Boolean(enabled);
  return persistSlot();
}

// ==================== Weather & Night Wins / Top Speed ====================

export function getWeatherWins() {
  return getData().weatherWins || [];
}

export function addWeatherWin(weather) {
  const data = getData();
  if (!Array.isArray(data.weatherWins)) data.weatherWins = [];
  if (weather && !data.weatherWins.includes(weather)) {
    data.weatherWins.push(weather);
    persistSlot();
  }
  return data.weatherWins;
}

export function getNightWins() {
  return Number(getData().nightWins) || 0;
}

export function addNightWin() {
  const data = getData();
  data.nightWins = (Number(data.nightWins) || 0) + 1;
  persistSlot();
  return data.nightWins;
}

export function getAllTimeTopSpeed() {
  return Number(getData().allTimeTopSpeed) || 0;
}

export function setAllTimeTopSpeed(speed) {
  const data = getData();
  const s = Number(speed) || 0;
  if (s > (Number(data.allTimeTopSpeed) || 0)) {
    data.allTimeTopSpeed = s;
    persistSlot();
    return true;
  }
  return false;
}

// ==================== Sponsors ====================

export function getActiveSponsor() {
  return getData().activeSponsor ?? null;
}

export function setActiveSponsor(sponsorId) {
  getData().activeSponsor = sponsorId || null;
  return persistSlot();
}

export function getSponsorProgress(sponsorId) {
  return Number(getData().sponsorProgress?.[sponsorId]) || 0;
}

export function setSponsorProgress(sponsorId, value) {
  const data = getData();
  if (!data.sponsorProgress) data.sponsorProgress = {};
  data.sponsorProgress[sponsorId] = Number(value) || 0;
  return persistSlot();
}

export function getCompletedSponsors() {
  return getData().completedSponsors || [];
}

export function addCompletedSponsor(sponsorId) {
  const data = getData();
  if (!Array.isArray(data.completedSponsors)) data.completedSponsors = [];
  if (sponsorId && !data.completedSponsors.includes(sponsorId)) {
    data.completedSponsors.push(sponsorId);
    persistSlot();
    return true;
  }
  return false;
}

// ==================== Chassis & Body Style ====================

export function getCarChassis(carId) {
  return getData().carChassis?.[carId] || 'stock';
}

export function setCarChassis(carId, chassisId) {
  const data = getData();
  if (!data.carChassis) data.carChassis = {};
  data.carChassis[carId] = chassisId || 'stock';
  return persistSlot();
}

export function getOwnedChassisIds() {
  return getData().ownedChassisIds || ['stock'];
}

export function addOwnedChassis(chassisId) {
  const data = getData();
  if (!Array.isArray(data.ownedChassisIds)) data.ownedChassisIds = ['stock'];
  if (chassisId && !data.ownedChassisIds.includes(chassisId)) {
    data.ownedChassisIds.push(chassisId);
    return persistSlot();
  }
  return Promise.resolve();
}

export function getCarBodyStyle(carId) {
  return getData().carBodyStyle?.[carId] ?? null;
}

export function setCarBodyStyle(carId, styleId) {
  const data = getData();
  if (!data.carBodyStyle) data.carBodyStyle = {};
  data.carBodyStyle[carId] = styleId || null;
  return persistSlot();
}

// ==================== Pink Slip Bosses, Wheels & Daily Bonus ====================

export function getDefeatedBosses() {
  return getData().defeatedBosses || [];
}

export function addDefeatedBoss(bossId) {
  const data = getData();
  if (!Array.isArray(data.defeatedBosses)) data.defeatedBosses = [];
  if (bossId && !data.defeatedBosses.includes(bossId)) {
    data.defeatedBosses.push(bossId);
    persistSlot();
    return true;
  }
  return false;
}

export function getCarWheelStyle(carId) {
  return getData().carWheelStyle?.[carId] || 'silver';
}

export function setCarWheelStyle(carId, wheelId) {
  const data = getData();
  if (!data.carWheelStyle) data.carWheelStyle = {};
  data.carWheelStyle[carId] = wheelId || 'silver';
  return persistSlot();
}

export function getOwnedWheelIds() {
  return getData().ownedWheelIds || ['silver'];
}

export function addOwnedWheel(wheelId) {
  const data = getData();
  if (!Array.isArray(data.ownedWheelIds)) data.ownedWheelIds = ['silver'];
  if (wheelId && !data.ownedWheelIds.includes(wheelId)) {
    data.ownedWheelIds.push(wheelId);
    return persistSlot();
  }
  return Promise.resolve();
}

export function getLastDailyClaim() {
  return getData().lastDailyClaim || null;
}

export function getDailyStreak() {
  return Number(getData().dailyStreak) || 0;
}

export function canClaimDailyBonus(todayStr = new Date().toISOString().slice(0, 10)) {
  return getLastDailyClaim() !== todayStr;
}

export function claimDailyBonus(rewardAmount, todayStr = new Date().toISOString().slice(0, 10)) {
  const data = getData();
  if (data.lastDailyClaim === todayStr) return { claimed: false, streak: getDailyStreak(), reward: 0 };
  data.dailyStreak = (Number(data.dailyStreak) || 0) + 1;
  data.lastDailyClaim = todayStr;
  data.money = (Number(data.money) || 0) + Number(rewardAmount || 0);
  persistSlot();
  return { claimed: true, streak: data.dailyStreak, reward: Number(rewardAmount || 0) };
}

// ==================== Aero Spoilers & Neon Underglow ====================

export function getCarSpoiler(carId) {
  return getData().carSpoiler?.[carId] || 'none';
}

export function setCarSpoiler(carId, spoilerId) {
  const data = getData();
  if (!data.carSpoiler) data.carSpoiler = {};
  data.carSpoiler[carId] = spoilerId || 'none';
  return persistSlot();
}

export function getOwnedSpoilerIds() {
  return getData().ownedSpoilerIds || ['none'];
}

export function addOwnedSpoiler(spoilerId) {
  const data = getData();
  if (!Array.isArray(data.ownedSpoilerIds)) data.ownedSpoilerIds = ['none'];
  if (spoilerId && !data.ownedSpoilerIds.includes(spoilerId)) {
    data.ownedSpoilerIds.push(spoilerId);
    return persistSlot();
  }
  return Promise.resolve();
}

export function getCarUnderglow(carId) {
  return getData().carUnderglow?.[carId] || 'none';
}

export function setCarUnderglow(carId, glowId) {
  const data = getData();
  if (!data.carUnderglow) data.carUnderglow = {};
  data.carUnderglow[carId] = glowId || 'none';
  return persistSlot();
}

export function getOwnedUnderglowIds() {
  return getData().ownedUnderglowIds || ['none'];
}

export function addOwnedUnderglow(glowId) {
  const data = getData();
  if (!Array.isArray(data.ownedUnderglowIds)) data.ownedUnderglowIds = ['none'];
  if (glowId && !data.ownedUnderglowIds.includes(glowId)) {
    data.ownedUnderglowIds.push(glowId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Barnfinds Restoration ====================

export function getBarnFindsState() {
  return getData().barnFinds || {};
}

export function discoverBarnFind(barnId) {
  const data = getData();
  if (!data.barnFinds) data.barnFinds = {};
  if (!data.barnFinds[barnId]) {
    data.barnFinds[barnId] = { discovered: true, stage: 0, claimed: false };
    return persistSlot();
  }
  return Promise.resolve();
}

export function advanceBarnFindStep(barnId, maxStages = 4) {
  const data = getData();
  if (!data.barnFinds) data.barnFinds = {};
  if (!data.barnFinds[barnId]) {
    data.barnFinds[barnId] = { discovered: true, stage: 0, claimed: false };
  }
  data.barnFinds[barnId].stage = Math.min(maxStages, (data.barnFinds[barnId].stage || 0) + 1);
  return persistSlot();
}

export function markBarnFindClaimed(barnId) {
  const data = getData();
  if (!data.barnFinds) data.barnFinds = {};
  if (!data.barnFinds[barnId]) {
    data.barnFinds[barnId] = { discovered: true, stage: 4, claimed: true };
  } else {
    data.barnFinds[barnId].claimed = true;
  }
  return persistSlot();
}

// ==================== Multi-Piece Parts Assembly Workbench ====================

export function getAssemblyPieces() {
  return getData().assemblyPieces || {};
}

export function addAssemblyPiece(kitId, pieceId) {
  const data = getData();
  if (!data.assemblyPieces) data.assemblyPieces = {};
  if (!Array.isArray(data.assemblyPieces[kitId])) data.assemblyPieces[kitId] = [];
  if (pieceId && !data.assemblyPieces[kitId].includes(pieceId)) {
    data.assemblyPieces[kitId].push(pieceId);
    return persistSlot();
  }
  return Promise.resolve();
}

export function getAssemblyWorkSteps() {
  return getData().assemblyWorkSteps || {};
}

export function advanceAssemblyWorkStep(kitId, maxSteps = 3) {
  const data = getData();
  if (!data.assemblyWorkSteps) data.assemblyWorkSteps = {};
  data.assemblyWorkSteps[kitId] = Math.min(maxSteps, (data.assemblyWorkSteps[kitId] || 0) + 1);
  return persistSlot();
}

export function getCompletedAssemblyIds() {
  return getData().completedAssemblyIds || [];
}

export function completeAssemblyPart(kitId) {
  const data = getData();
  if (!Array.isArray(data.completedAssemblyIds)) data.completedAssemblyIds = [];
  if (kitId && !data.completedAssemblyIds.includes(kitId)) {
    data.completedAssemblyIds.push(kitId);
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Launch Lab (practice tree) ====================

export function getLabBestReaction() {
  const v = getData().labBestReaction;
  return typeof v === 'number' ? v : null;
}

export function setLabBestReaction(seconds) {
  const cur = getLabBestReaction();
  if (cur === null || seconds < cur) {
    getData().labBestReaction = seconds;
    return persistSlot();
  }
  return Promise.resolve();
}

// ==================== Secret Vault Race ====================

export function getSecretRaceUnlocked() {
  return Boolean(getData().secretRaceUnlocked);
}

export function setSecretRaceUnlocked(unlocked = true) {
  getData().secretRaceUnlocked = Boolean(unlocked);
  return persistSlot();
}



