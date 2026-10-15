// Simple localStorage based persistence layer for the car racing game.
// All keys are prefixed with 'game_' to avoid collisions.

const MONEY_KEY = 'game_money';
const CARS_KEY = 'game_owned_car_ids';
const ENGINES_KEY = 'game_owned_engine_ids';
const INSTALLED_ENGINE_KEY = 'game_installed_engine_per_car';
const TURBO_INSTALLED_KEY = 'game_installed_turbo_per_car';
const UPGRADE_INSTALLED_KEY = 'game_installed_upgrade_per_car';
const UPGRADE_OWNED_KEY = 'game_owned_upgrade_ids';
const TUNING_KEY = 'game_tuning_per_car';
const CURRENT_CAR_KEY = 'game_current_car_id';
const ENGINE_HEALTH_KEY = 'game_engine_health_per_car';

// Money helpers
export function getMoney() {
  const val = localStorage.getItem(MONEY_KEY);
  const amount = val === null ? 0 : Number(val);
  return Number.isFinite(amount) ? amount : 0;
}

export function setMoney(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Money must be a finite, non-negative number');
  }
  localStorage.setItem(MONEY_KEY, amount.toString());
}

// Owned cars helpers
export function getOwnedCarIds() {
  const val = localStorage.getItem(CARS_KEY);
  return val ? JSON.parse(val) : [];
}

export function setOwnedCarIds(ids) {
  localStorage.setItem(CARS_KEY, JSON.stringify(ids));
}

// Owned engines helpers
export function getOwnedEngineIds() {
  const val = localStorage.getItem(ENGINES_KEY);
  return val ? JSON.parse(val) : [];
}

export function setOwnedEngineIds(ids) {
  localStorage.setItem(ENGINES_KEY, JSON.stringify(ids));
}

// Installed engine per car
export function getInstalledEngineForCar(carId) {
  const val = localStorage.getItem(INSTALLED_ENGINE_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? null;
}

export function setInstalledEngineForCar(carId, engineId) {
  const val = localStorage.getItem(INSTALLED_ENGINE_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = engineId;
  localStorage.setItem(INSTALLED_ENGINE_KEY, JSON.stringify(obj));
}

// Turbo functions
export function getOwnedTurboIds() {
  const val = localStorage.getItem('game_owned_turbo_ids');
  return val ? JSON.parse(val) : [];
}

export function setOwnedTurboIds(ids) {
  localStorage.setItem('game_owned_turbo_ids', JSON.stringify(ids));
}

export function getInstalledTurboForCar(carId) {
  const val = localStorage.getItem(TURBO_INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? null;
}

export function setInstalledTurboForCar(carId, turboId) {
  const val = localStorage.getItem(TURBO_INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = turboId;
  localStorage.setItem(TURBO_INSTALLED_KEY, JSON.stringify(obj));
}

// Upgrade functions
export function getOwnedUpgradeIds() {
  const val = localStorage.getItem(UPGRADE_OWNED_KEY);
  return val ? JSON.parse(val) : [];
}

export function setOwnedUpgradeIds(ids) {
  localStorage.setItem(UPGRADE_OWNED_KEY, JSON.stringify(ids));
}

export function getInstalledUpgradeForCar(carId, slot) {
  const val = localStorage.getItem(UPGRADE_INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  const carInstalls = obj[carId] ?? {};
  return carInstalls[slot] ?? null;
}

export function setInstalledUpgradeForCar(carId, slot, upgradeId) {
  const val = localStorage.getItem(UPGRADE_INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  const carInstalls = obj[carId] ?? {};
  carInstalls[slot] = upgradeId;
  obj[carId] = carInstalls;
  localStorage.setItem(UPGRADE_INSTALLED_KEY, JSON.stringify(obj));
}

// Tuning persistence per car
export function getCarTuning(carId) {
  const val = localStorage.getItem(TUNING_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? null;
}

export function setCarTuning(carId, tuning) {
  const val = localStorage.getItem(TUNING_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = tuning;
  localStorage.setItem(TUNING_KEY, JSON.stringify(obj));
}

// Current car key for switching
export function getCurrentCarId() {
  const val = localStorage.getItem(CURRENT_CAR_KEY);
  if (!val) return null;
  const id = parseInt(val, 10);
  return Number.isFinite(id) ? id : null;
}

export function setCurrentCarId(id) {
  if (id === null || id === undefined) {
    localStorage.removeItem(CURRENT_CAR_KEY);
    return;
  }
  localStorage.setItem(CURRENT_CAR_KEY, id.toString());
}

// Engine health per car (0-100)
export function getEngineHealth(carId) {
  const val = localStorage.getItem(ENGINE_HEALTH_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? 100;
}

export function setEngineHealth(carId, health) {
  const val = localStorage.getItem(ENGINE_HEALTH_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = health;
  localStorage.setItem(ENGINE_HEALTH_KEY, JSON.stringify(obj));
}
