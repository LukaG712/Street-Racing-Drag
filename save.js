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
// Reputation & career
const REPUTATION_KEY = 'game_reputation';
const CAREER_PROGRESS_KEY = 'game_career_progress';
const PERSONAL_BESTS_KEY = 'game_personal_bests';
// Parts wear per car per slot
const PARTS_WEAR_KEY = 'game_parts_wear_per_car';
// Paint / livery per car
const PAINT_KEY = 'game_paint_per_car';
const LIVERY_KEY = 'game_livery_per_car';
// Auction house listings
const AUCTION_KEY = 'game_auction_listings';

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
  obj[carId] = Math.max(0, Math.min(100, health));
  localStorage.setItem(ENGINE_HEALTH_KEY, JSON.stringify(obj));
}

// Reputation (0-1000+)
export function getReputation() {
  const val = localStorage.getItem(REPUTATION_KEY);
  const amount = val === null ? 0 : Number(val);
  return Number.isFinite(amount) ? amount : 0;
}

export function setReputation(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Reputation must be a finite, non-negative number');
  }
  localStorage.setItem(REPUTATION_KEY, amount.toString());
}

export function addReputation(amount) {
  const current = getReputation();
  setReputation(current + amount);
}

// Career progress: which career races are completed
export function getCareerProgress() {
  const val = localStorage.getItem(CAREER_PROGRESS_KEY);
  return val ? JSON.parse(val) : [];
}

export function setCareerProgress(ids) {
  localStorage.setItem(CAREER_PROGRESS_KEY, JSON.stringify(ids));
}

export function addCareerRace(raceId) {
  const ids = getCareerProgress();
  if (!ids.includes(raceId)) {
    ids.push(raceId);
    setCareerProgress(ids);
  }
}

// Personal bests: raceId -> best time
export function getPersonalBest(raceId) {
  const val = localStorage.getItem(PERSONAL_BESTS_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[raceId] ?? null;
}

export function setPersonalBest(raceId, time) {
  const val = localStorage.getItem(PERSONAL_BESTS_KEY);
  const obj = val ? JSON.parse(val) : {};
  const existing = obj[raceId];
  if (existing === null || existing === undefined || time < existing) {
    obj[raceId] = time;
    localStorage.setItem(PERSONAL_BESTS_KEY, JSON.stringify(obj));
    return true; // new best
  }
  return false;
}

// Parts wear per car per slot (0-100, 100 = new)
export function getPartsWear(carId, slot) {
  const val = localStorage.getItem(PARTS_WEAR_KEY);
  const obj = val ? JSON.parse(val) : {};
  const carWear = obj[carId] ?? {};
  return carWear[slot] ?? 100;
}

export function setPartsWear(carId, slot, wear) {
  const val = localStorage.getItem(PARTS_WEAR_KEY);
  const obj = val ? JSON.parse(val) : {};
  const carWear = obj[carId] ?? {};
  carWear[slot] = Math.max(0, Math.min(100, wear));
  obj[carId] = carWear;
  localStorage.setItem(PARTS_WEAR_KEY, JSON.stringify(obj));
}

export function degradePartsWear(carId, slot, amount) {
  const current = getPartsWear(carId, slot);
  setPartsWear(carId, slot, current - amount);
}

// Paint color per car
export function getCarPaint(carId) {
  const val = localStorage.getItem(PAINT_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? 0xd97706;
}

export function setCarPaint(carId, color) {
  const val = localStorage.getItem(PAINT_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = color;
  localStorage.setItem(PAINT_KEY, JSON.stringify(obj));
}

// Livery per car (decals/sponsor style string)
export function getCarLivery(carId) {
  const val = localStorage.getItem(LIVERY_KEY);
  const obj = val ? JSON.parse(val) : {};
  return obj[carId] ?? 'stock';
}

export function setCarLivery(carId, livery) {
  const val = localStorage.getItem(LIVERY_KEY);
  const obj = val ? JSON.parse(val) : {};
  obj[carId] = livery;
  localStorage.setItem(LIVERY_KEY, JSON.stringify(obj));
}

// Auction house listings
export function getAuctionListings() {
  const val = localStorage.getItem(AUCTION_KEY);
  return val ? JSON.parse(val) : [];
}

export function setAuctionListings(listings) {
  localStorage.setItem(AUCTION_KEY, JSON.stringify(listings));
}

export function addAuctionListing(listing) {
  const listings = getAuctionListings();
  listings.push(listing);
  setAuctionListings(listings);
}

export function removeAuctionListing(index) {
  const listings = getAuctionListings();
  if (index >= 0 && index < listings.length) {
    listings.splice(index, 1);
    setAuctionListings(listings);
  }
}

// Tournament state
const TOURNAMENT_KEY = 'game_tournament_state';

export function getTournamentState() {
  const val = localStorage.getItem(TOURNAMENT_KEY);
  return val ? JSON.parse(val) : { round: 0, wins: 0, losses: 0, completed: false };
}

export function setTournamentState(state) {
  localStorage.setItem(TOURNAMENT_KEY, JSON.stringify(state));
}
