// GameState - Central game state manager
// Manages global game state, events, and cross-scene communication.

export class GameState {
  constructor() {
    this.state = {
      // Player profile
      playerName: 'Racer',
      totalRaces: 0,
      totalWins: 0,
      totalLosses: 0,
      
      // Current session
      currentRaceMode: 'quartermile',
      currentWeather: 'clear',
      currentRival: null,
      
      // UI state
      notifications: [],
      achievements: [],
      
      // Settings
      volume: 50,
      difficulty: 'normal', // easy, normal, hard, expert
    };
    
    this.listeners = {};
  }
  
  // Event system for cross-scene communication
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }
  
  off(event, callback) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  }
  
  emit(event, data) {
    if (!this.listeners[event]) return;
    this.listeners[event].forEach(callback => callback(data));
  }
  
  // Notification system
  addNotification(message, type = 'info', duration = 3000) {
    const notification = {
      id: Date.now(),
      message,
      type, // info, success, warning, error
      timestamp: Date.now(),
      duration,
    };
    this.state.notifications.push(notification);
    this.emit('notification', notification);
    
    // Auto-remove after duration
    setTimeout(() => {
      this.removeNotification(notification.id);
    }, duration);
  }
  
  removeNotification(id) {
    this.state.notifications = this.state.notifications.filter(n => n.id !== id);
  }
  
  getActiveNotifications() {
    return this.state.notifications;
  }
  
  // Achievement system
  checkAchievement(achievementId, condition) {
    if (!condition) return false;
    
    const existing = this.state.achievements.find(a => a.id === achievementId);
    if (existing) return false; // Already unlocked
    
    this.state.achievements.push({
      id: achievementId,
      unlockedAt: Date.now(),
    });
    
    this.emit('achievement_unlocked', achievementId);
    return true;
  }
  
  isAchievementUnlocked(achievementId) {
    return this.state.achievements.some(a => a.id === achievementId);
  }
  
  // Weather system
  setWeather(weather) {
    this.state.currentWeather = weather;
    this.emit('weather_changed', weather);
  }
  
  getWeather() {
    return this.state.currentWeather;
  }
  
  getWeatherModifiers() {
    const modifiers = {
      clear: { traction: 1.0, visibility: 1.0, name: 'Clear' },
      rain: { traction: 0.85, visibility: 0.7, name: 'Rain' },
      fog: { traction: 0.95, visibility: 0.4, name: 'Fog' },
      night: { traction: 1.0, visibility: 0.6, name: 'Night' },
    };
    return modifiers[this.state.currentWeather] || modifiers.clear;
  }
  
  // Difficulty system
  setDifficulty(difficulty) {
    this.state.difficulty = difficulty;
  }
  
  getDifficulty() {
    return this.state.difficulty;
  }
  
  getDifficultyMultiplier() {
    const multipliers = {
      easy: 0.85,
      normal: 1.0,
      hard: 1.15,
      expert: 1.3,
    };
    return multipliers[this.state.difficulty] || 1.0;
  }
  
  // Record race result
  recordRaceResult(won, raceMode, time) {
    this.state.totalRaces++;
    if (won) this.state.totalWins++;
    else this.state.totalLosses++;
    
    this.emit('race_completed', { won, raceMode, time });
  }
  
  // Get win rate
  getWinRate() {
    if (this.state.totalRaces === 0) return 0;
    return this.state.totalWins / this.state.totalRaces;
  }
}

// Singleton instance
let gameStateInstance = null;

export function getGameState() {
  if (!gameStateInstance) {
    gameStateInstance = new GameState();
  }
  return gameStateInstance;
}
