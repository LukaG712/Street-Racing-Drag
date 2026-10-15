const MONEY_KEY = 'game_money';
const CARS_KEY = 'game_owned_car_ids';
const ENGINES_KEY = 'game_owned_engine_ids';
const INSTALLED_KEY = 'game_installed_engine_per_car';
const TURBO_INSTALLED_KEY = 'game_installed_turbo_per_car';
// Upgrade persistence
const UPGRADE_INSTALLED_KEY = 'game_installed_upgrade_per_car';
const UPGRADE_OWNED_KEY = 'game_owned_upgrade_ids';

export function getMoney() {
  const val = localStorage.getItem(MONEY_KEY);
  return val ? parseFloat(val) : 0;
}

export function setMoney(amount) {
  localStorage.setItem(MONEY_KEY, amount.toString());
}

export function getOwnedCarIds() {
  const val = localStorage.getItem(CARS_KEY);
  return val ? JSON.parse(val) : [];
}

export function setOwnedCarIds(ids) {
  localStorage.setItem(CARS_KEY, JSON.stringify(ids));
}

export function getOwnedEngineIds() {
  const val = localStorage.getItem(ENGINES_KEY);
  return val ? JSON.parse(val) : [];
}

export function setOwnedEngineIds(ids) {
  localStorage.setItem(ENGINES_KEY, JSON.stringify(ids));
}

export function getInstalledEngineForCar(carId) {
  const val = localStorage.getItem(INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] || null;
}

export function setInstalledEngineForCar(carId, engineId) {
  const val = localStorage.getItem(INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = engineId;
  localStorage.setItem(INSTALLED_KEY, JSON.stringify(obj));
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
  return obj[carId] || null;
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
  const carInstalls = obj[carId] || {};
  return carInstalls[slot] || null;
}

export function setInstalledUpgradeForCar(carId, slot, upgradeId) {
  const val = localStorage.getItem(UPGRADE_INSTALLED_KEY);
  const obj = val ? JSON.parse(val) : {};
  const carInstalls = obj[carId] || {};
  carInstalls[slot] = upgradeId;
  obj[carId] = carInstalls;
  localStorage.setItem(UPGRADE_INSTALLED_KEY, JSON.stringify(obj));
}