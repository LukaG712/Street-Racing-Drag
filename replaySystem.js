// ReplaySystem - Records and replays drag races
// Records throttle/shift/nitrous input as compact byte array per frame (~2KB per race)
// Stores in IndexedDB with metadata (date, car, mode, time, opponent)

import { saveReplay as dbSaveReplay, getAllReplays as dbGetAllReplays, deleteReplay as dbDeleteReplay } from './db.js';

class ReplaySystem {
  constructor() {
    this.recording = false;
    this.inputs = []; // Array of compact input bytes
    this.metadata = null;
    this.frameCount = 0;
  }

  // Start recording a new race
  startRecording(metadata) {
    this.recording = true;
    this.inputs = [];
    this.frameCount = 0;
    this.metadata = { ...metadata, recordedAt: new Date().toISOString() };
  }

  // Record a single frame of input
  // throttle: 0-255 (0 = released, 255 = full)
  // shift: 1 if shifted this frame, 0 otherwise
  // nitrous: 1 if nitrous active, 0 otherwise
  recordFrame(throttle, shift, nitrous) {
    if (!this.recording) return;
    
    // Pack into a single byte for compactness
    // Bit 7-0: throttle (0-15 quantized, 4 bits)
    // Bit 4: shift (1 bit)
    // Bit 5: nitrous (1 bit)
    // Bit 6-7: reserved for future use
    const quantizedThrottle = Math.floor((throttle / 255) * 15);
    const inputByte = (quantizedThrottle & 0x0F) | (shift ? 0x10 : 0) | (nitrous ? 0x20 : 0);
    
    this.inputs.push(inputByte);
    this.frameCount++;
  }

  // Stop recording and save to IndexedDB
  async stopRecording(raceResult) {
    if (!this.recording || this.inputs.length === 0) {
      this.recording = false;
      return null;
    }
    
    this.recording = false;
    
    // Encode in chunks to avoid call-stack overflow on long recordings
    let binary = '';
    const chunkSize = 8192;
    for (let i = 0; i < this.inputs.length; i += chunkSize) {
      binary += String.fromCharCode(...this.inputs.slice(i, i + chunkSize));
    }

    const replayData = {
      // Store as base64 string for IndexedDB compatibility
      inputs: btoa(binary),
      frameCount: this.frameCount,
      // Metadata
      carId: this.metadata.carId,
      carName: this.metadata.carName,
      engineId: this.metadata.engineId,
      raceMode: this.metadata.raceMode,
      raceModeName: this.metadata.raceModeName,
      opponent: this.metadata.opponent || null,
      // Race result
      totalTime: raceResult.totalTime,
      won: raceResult.won,
      topSpeed: raceResult.topSpeed,
      reactionTime: raceResult.reactionTime,
      split60ft: raceResult.split60ft || null,
      split330ft: raceResult.split330ft || null,
      split18mi: raceResult.split18mi || null,
      reward: raceResult.reward || 0,
      // Timestamps
      recordedAt: this.metadata.recordedAt,
    };
    
    try {
      await dbSaveReplay(replayData);
      return replayData;
    } catch (e) {
      console.error('Failed to save replay:', e);
      return null;
    }
  }

  // Load a replay by ID
  async loadReplay(replayId) {
    try {
      const allReplays = await dbGetAllReplays();
      const replay = allReplays.find(r => r.id === replayId);
      if (!replay) return null;
      
      // Decode inputs from base64
      const inputs = Uint8Array.from(atob(replay.inputs), c => c.charCodeAt(0));
      
      return {
        ...replay,
        inputs,
      };
    } catch (e) {
      console.error('Failed to load replay:', e);
      return null;
    }
  }

  // Get all replays, optionally filtered by car or mode
  async getReplays(filter = {}) {
    try {
      let replays = await dbGetAllReplays();
      
      if (filter.carId) {
        replays = replays.filter(r => r.carId === filter.carId);
      }
      if (filter.raceMode) {
        replays = replays.filter(r => r.raceMode === filter.raceMode);
      }
      if (filter.won) {
        replays = replays.filter(r => r.won === filter.won);
      }
      
      // Sort by date descending
      replays.sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
      
      return replays;
    } catch (e) {
      console.error('Failed to get replays:', e);
      return [];
    }
  }

  // Get the best replay for a given mode (fastest win)
  async getBestReplay(raceMode) {
    const replays = await this.getReplays({ raceMode, won: true });
    if (replays.length === 0) return null;
    
    return replays.reduce((best, current) => 
      current.totalTime < best.totalTime ? current : best
    );
  }

  // Delete a replay
  async deleteReplay(replayId) {
    try {
      await dbDeleteReplay(replayId);
      return true;
    } catch (e) {
      console.error('Failed to delete replay:', e);
      return false;
    }
  }

  // Get replay as iterable input stream for ghost car
  // Returns an iterator that yields {throttle, shift, nitrous} per frame
  getInputStream(replayData) {
    const inputs = replayData.inputs;
    let index = 0;
    
    return {
      next: () => {
        if (index >= inputs.length) {
          return { done: true, value: null };
        }
        
        const byte = inputs[index++];
        const throttle = ((byte & 0x0F) / 15) * 255;
        const shift = (byte & 0x10) !== 0;
        const nitrous = (byte & 0x20) !== 0;
        
        return { done: false, value: { throttle, shift, nitrous } };
      },
      reset: () => { index = 0; },
      getCurrentIndex: () => index,
      getTotalFrames: () => inputs.length,
    };
  }

  // Get statistics from all replays
  async getStats() {
    const replays = await this.getReplays();
    
    if (replays.length === 0) {
      return {
        totalRaces: 0,
        totalWins: 0,
        totalLosses: 0,
        winRate: 0,
        bestTime: null,
        averageTime: null,
        bestTopSpeed: null,
        bestReaction: null,
        modeStats: {},
      };
    }
    
    const totalWins = replays.filter(r => r.won).length;
    const totalLosses = replays.length - totalWins;
    
    // Best time (fastest win)
    const wins = replays.filter(r => r.won);
    const bestTime = wins.length > 0 ? Math.min(...wins.map(r => r.totalTime)) : null;
    
    // Average time
    const averageTime = replays.reduce((sum, r) => sum + r.totalTime, 0) / replays.length;
    
    // Best top speed
    const bestTopSpeed = Math.max(...replays.map(r => r.topSpeed || 0));
    
    // Best reaction time
    const reactions = replays.map(r => r.reactionTime).filter(r => r !== null);
    const bestReaction = reactions.length > 0 ? Math.min(...reactions) : null;
    
    // Per-mode stats
    const modeStats = {};
    replays.forEach(r => {
      const mode = r.raceMode || 'unknown';
      if (!modeStats[mode]) {
        modeStats[mode] = { races: 0, wins: 0, bestTime: Infinity, totalTime: 0 };
      }
      modeStats[mode].races++;
      modeStats[mode].totalTime += r.totalTime;
      if (r.won) {
        modeStats[mode].wins++;
        if (r.totalTime < modeStats[mode].bestTime) {
          modeStats[mode].bestTime = r.totalTime;
        }
      }
    });
    
    // Clean up mode stats
    Object.keys(modeStats).forEach(key => {
      const ms = modeStats[key];
      ms.bestTime = ms.bestTime === Infinity ? null : ms.bestTime;
      ms.averageTime = ms.totalTime / ms.races;
      ms.winRate = (ms.wins / ms.races) * 100;
    });
    
    return {
      totalRaces: replays.length,
      totalWins,
      totalLosses,
      winRate: (totalWins / replays.length) * 100,
      bestTime,
      averageTime,
      bestTopSpeed,
      bestReaction,
      modeStats,
    };
  }
}

export default ReplaySystem;
