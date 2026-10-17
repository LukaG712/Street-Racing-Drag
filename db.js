// IndexedDB wrapper for Street Racing: Drag
// Provides async open, get, set, delete, and bulk operations
// No external libraries - uses native IndexedDB API

const DB_NAME = 'DragRacingDB';
const DB_VERSION = 1;

// Store names
const STORES = {
  SAVES: 'saves',           // Save slot data
  SETTINGS: 'settings',     // Global settings (language, volume, accessibility)
  REPLAYS: 'replays',       // Race replays
  CHALLENGES: 'challenges', // Daily challenge progress
  STATS: 'stats'            // Statistics and race history
};

// Promise-based open
let _dbPromise = null;

export async function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      // Create object stores if they don't exist
      if (!db.objectStoreNames.contains(STORES.SAVES)) {
        db.createObjectStore(STORES.SAVES, { keyPath: 'slotId' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.REPLAYS)) {
        const replayStore = db.createObjectStore(STORES.REPLAYS, { keyPath: 'id', autoIncrement: true });
        replayStore.createIndex('date', 'date', { unique: false });
        replayStore.createIndex('carId', 'carId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.CHALLENGES)) {
        db.createObjectStore(STORES.CHALLENGES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.STATS)) {
        const statsStore = db.createObjectStore(STORES.STATS, { keyPath: 'id', autoIncrement: true });
        statsStore.createIndex('date', 'date', { unique: false });
        statsStore.createIndex('result', 'result', { unique: false });
      }
    };
    
    request.onsuccess = (event) => {
      resolve(event.target.result);
    };
    
    request.onerror = (event) => {
      console.error('IndexedDB open error:', event.target.error);
      reject(event.target.error);
    };
  });
  
  // Reset promise on failure so next call retries
  _dbPromise.catch(() => { _dbPromise = null; });
  
  return _dbPromise;
}

// Handle database errors and reset promise
function handleDBError(error) {
  console.error('IndexedDB error:', error);
  _dbPromise = null;
  throw error;
}

// Generic get from a store
export async function get(storeName, key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Generic set in a store
export async function set(storeName, data) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Generic delete from a store
export async function deleteItem(storeName, key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Get all records from a store
export async function getAll(storeName) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Get all keys from a store
export async function getAllKeys(storeName) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAllKeys();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Query by index
export async function getIndex(storeName, indexName, value) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Clear all records from a store
export async function clearStore(storeName) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Delete the entire database (factory reset)
export async function deleteDB() {
  try {
    _dbPromise = null; // Reset cached promise
    return new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(DB_NAME);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Database deletion blocked'));
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Bulk operations
export async function bulkGet(storeName, keys) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const results = [];
      let completed = 0;
      
      keys.forEach((key) => {
        const request = store.get(key);
        request.onsuccess = () => {
          results.push(request.result || null);
          completed++;
          if (completed === keys.length) resolve(results);
        };
        request.onerror = () => reject(request.error);
      });
      
      if (keys.length === 0) resolve([]);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

export async function bulkSet(storeName, items) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      items.forEach((item) => store.put(item));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (error) {
    return handleDBError(error);
  }
}

// Convenience functions for specific stores

// Save slots
export async function getSaveSlot(slotId) {
  return get(STORES.SAVES, slotId);
}

export async function setSaveSlot(slotId, data) {
  const saveData = { slotId, ...data, lastSaved: new Date().toISOString() };
  return set(STORES.SAVES, saveData);
}

export async function deleteSaveSlot(slotId) {
  return deleteItem(STORES.SAVES, slotId);
}

export async function getAllSaveSlots() {
  return getAll(STORES.SAVES);
}

// Settings
export async function getSetting(key) {
  const result = await get(STORES.SETTINGS, key);
  return result ? result.value : null;
}

export async function setSetting(key, value) {
  return set(STORES.SETTINGS, { key, value });
}

// Replays
export async function saveReplay(replayData) {
  const data = { ...replayData, date: new Date().toISOString() };
  return set(STORES.REPLAYS, data);
}

export async function getReplay(id) {
  return get(STORES.REPLAYS, id);
}

export async function getAllReplays() {
  return getAll(STORES.REPLAYS);
}

export async function getReplaysByCar(carId) {
  return getIndex(STORES.REPLAYS, 'carId', carId);
}

export async function deleteReplay(id) {
  return deleteItem(STORES.REPLAYS, id);
}

// Challenges
export async function getChallenge(key) {
  const result = await get(STORES.CHALLENGES, key);
  return result ? result.value : null;
}

export async function setChallenge(key, value) {
  return set(STORES.CHALLENGES, { key, value });
}

// Stats
export async function saveStat(statData) {
  const data = { ...statData, date: new Date().toISOString() };
  return set(STORES.STATS, data);
}

export async function getAllStats() {
  return getAll(STORES.STATS);
}

export async function getStatsByResult(result) {
  return getIndex(STORES.STATS, 'result', result);
}

// Migration helper - migrate old localStorage data to IndexedDB
export async function migrateFromLocalStorage() {
  const alreadyMigrated = await getSetting('migrated');
  if (alreadyMigrated) return false;
  
  const migratedKeys = [
    'game_money', 'game_owned_car_ids', 'game_owned_engine_ids',
    'game_installed_engine_per_car', 'game_installed_turbo_per_car',
    'game_installed_upgrade_per_car', 'game_owned_upgrade_ids',
    'game_tuning_per_car', 'game_current_car_id', 'game_engine_health_per_car',
    'game_reputation', 'game_career_progress', 'game_personal_bests',
    'game_parts_wear_per_car', 'game_paint_per_car', 'game_livery_per_car',
    'game_auction_listings', 'game_tournament_state', 'game_volume',
    'game_achievements', 'game_win_streak', 'game_best_quarter_time',
    'game_best_reaction_time', 'game_total_races', 'game_total_wins',
    'game_difficulty', 'game_weather', 'game_has_tuned', 'game_has_custom_paint',
    'game_total_upgrades', 'game_tournament_wins', 'game_owned_turbo_ids'
  ];
  
  const saveData = { slotId: 0, money: 0, ownedCarIds: [], ownedEngineIds: [], ownedTurboIds: [], ownedUpgradeIds: [] };
  
  migratedKeys.forEach((key) => {
    const val = localStorage.getItem(key);
    if (val === null) return;
    
    switch (key) {
      case 'game_money':
        saveData.money = Number(val) || 0;
        break;
      case 'game_owned_car_ids':
        try { saveData.ownedCarIds = JSON.parse(val); } catch (e) { saveData.ownedCarIds = []; }
        break;
      case 'game_owned_engine_ids':
        try { saveData.ownedEngineIds = JSON.parse(val); } catch (e) { saveData.ownedEngineIds = []; }
        break;
      case 'game_owned_turbo_ids':
        try { saveData.ownedTurboIds = JSON.parse(val); } catch (e) { saveData.ownedTurboIds = []; }
        break;
      case 'game_owned_upgrade_ids':
        try { saveData.ownedUpgradeIds = JSON.parse(val); } catch (e) { saveData.ownedUpgradeIds = []; }
        break;
      case 'game_installed_engine_per_car':
        try { saveData.installedEngine = JSON.parse(val); } catch (e) { saveData.installedEngine = {}; }
        break;
      case 'game_installed_turbo_per_car':
        try { saveData.installedTurbo = JSON.parse(val); } catch (e) { saveData.installedTurbo = {}; }
        break;
      case 'game_installed_upgrade_per_car':
        try { saveData.installedUpgrade = JSON.parse(val); } catch (e) { saveData.installedUpgrade = {}; }
        break;
      case 'game_tuning_per_car':
        try { saveData.tuning = JSON.parse(val); } catch (e) { saveData.tuning = {}; }
        break;
      case 'game_current_car_id':
        saveData.currentCarId = parseInt(val, 10) || null;
        break;
      case 'game_engine_health_per_car':
        try { saveData.engineHealth = JSON.parse(val); } catch (e) { saveData.engineHealth = {}; }
        break;
      case 'game_reputation':
        saveData.reputation = Number(val) || 0;
        break;
      case 'game_career_progress':
        try { saveData.careerProgress = JSON.parse(val); } catch (e) { saveData.careerProgress = []; }
        break;
      case 'game_personal_bests':
        try { saveData.personalBests = JSON.parse(val); } catch (e) { saveData.personalBests = {}; }
        break;
      case 'game_parts_wear_per_car':
        try { saveData.partsWear = JSON.parse(val); } catch (e) { saveData.partsWear = {}; }
        break;
      case 'game_paint_per_car':
        try { saveData.paint = JSON.parse(val); } catch (e) { saveData.paint = {}; }
        break;
      case 'game_livery_per_car':
        try { saveData.livery = JSON.parse(val); } catch (e) { saveData.livery = {}; }
        break;
      case 'game_auction_listings':
        try { saveData.auctionListings = JSON.parse(val); } catch (e) { saveData.auctionListings = []; }
        break;
      case 'game_tournament_state':
        try { saveData.tournamentState = JSON.parse(val); } catch (e) { saveData.tournamentState = { round: 0, wins: 0, losses: 0, completed: false }; }
        break;
      case 'game_volume':
        saveData.volume = Number(val) || 50;
        break;
      case 'game_achievements':
        try { saveData.achievements = JSON.parse(val); } catch (e) { saveData.achievements = []; }
        break;
      case 'game_win_streak':
        saveData.winStreak = Number(val) || 0;
        break;
      case 'game_best_quarter_time':
        saveData.bestQuarterTime = Number(val) || null;
        break;
      case 'game_best_reaction_time':
        saveData.bestReactionTime = Number(val) || null;
        break;
      case 'game_total_races':
        saveData.totalRaces = Number(val) || 0;
        break;
      case 'game_total_wins':
        saveData.totalWins = Number(val) || 0;
        break;
      case 'game_difficulty':
        saveData.difficulty = val || 'normal';
        break;
      case 'game_weather':
        saveData.weather = val || 'clear';
        break;
      case 'game_has_tuned':
        saveData.hasTuned = val === 'true';
        break;
      case 'game_has_custom_paint':
        saveData.hasCustomPaint = val === 'true';
        break;
      case 'game_total_upgrades':
        saveData.totalUpgrades = Number(val) || 0;
        break;
      case 'game_tournament_wins':
        saveData.tournamentWins = Number(val) || 0;
        break;
    }
  });
  
  // Save migrated data to slot 0
  await setSaveSlot(0, saveData);
  
  // Mark as migrated
  await setSetting('migrated', true);
  
  // Clear localStorage
  migratedKeys.forEach((key) => localStorage.removeItem(key));
  
  console.log('Migration from localStorage to IndexedDB complete');
  return true;
}

// Save data validation and auto-repair
export function validateSaveData(data) {
  const errors = [];
  const repaired = { ...data };
  
  // Validate money
  if (typeof repaired.money !== 'number' || repaired.money < 0) {
    errors.push('Invalid money value');
    repaired.money = 0;
  }
  
  // Validate arrays
  const arrayFields = ['ownedCarIds', 'ownedEngineIds', 'ownedTurboIds', 'ownedUpgradeIds', 'careerProgress', 'achievements'];
  arrayFields.forEach((field) => {
    if (!Array.isArray(repaired[field])) {
      errors.push(`Invalid ${field} type`);
      repaired[field] = [];
    }
  });
  
  // Validate objects
  const objectFields = ['installedEngine', 'installedTurbo', 'installedUpgrade', 'tuning', 'engineHealth', 'partsWear', 'paint', 'livery', 'personalBests'];
  objectFields.forEach((field) => {
    if (repaired[field] !== null && typeof repaired[field] !== 'object' || Array.isArray(repaired[field])) {
      errors.push(`Invalid ${field} type`);
      repaired[field] = {};
    }
  });
  
  // Validate reputation
  if (typeof repaired.reputation !== 'number' || repaired.reputation < 0) {
    errors.push('Invalid reputation value');
    repaired.reputation = 0;
  }
  
  // Validate difficulty
  const validDifficulties = ['easy', 'normal', 'hard', 'expert'];
  if (!validDifficulties.includes(repaired.difficulty)) {
    errors.push('Invalid difficulty value');
    repaired.difficulty = 'normal';
  }
  
  // Validate weather
  const validWeathers = ['clear', 'rain', 'fog', 'night'];
  if (!validWeathers.includes(repaired.weather)) {
    errors.push('Invalid weather value');
    repaired.weather = 'clear';
  }
  
  return { errors, repaired };
}
