// Tracks - Dynamic track environment system
// 4 venues: city strip, desert, mountain pass, coastal highway
// Each with unique color palettes, skyline profiles, parallax layers, and ambient details

// Track environment definitions
const TRACKS = {
  city: {
    id: 'city',
    name: 'City Strip',
    description: 'Urban drag strip with skyline backdrop',
    // Sky gradient colors [top, bottom]
    skyColors: {
      clear: { top: 0x0a0e1a, bottom: 0x2e1065 },
      sunrise: { top: 0x1a0a2e, bottom: 0xff6b35 },
      sunset: { top: 0x1a0a2e, bottom: 0xff4500 },
      night: { top: 0x050510, bottom: 0x0a0e1a },
    },
    // Parallax layers: [color, speedMultiplier, height, elements]
    parallaxLayers: [
      { color: 0x0f172a, speed: 0.1, height: 200, type: 'buildings', count: 15 },
      { color: 0x1e293b, speed: 0.2, height: 150, type: 'buildings', count: 10 },
      { color: 0x334155, speed: 0.4, height: 100, type: 'structures', count: 8 },
    ],
    // Road colors
    roadColor: 0x18181b,
    rumbleRed: 0xef4444,
    rumbleWhite: 0xffffff,
    // Ambient particles
    ambientParticles: 'none',
    // Special features
    hasStars: true,
    hasWindows: true,
    windowColor: 0x38bdf8,
    // Ground color below road
    groundColor: 0x0f172a,
  },
  desert: {
    id: 'desert',
    name: 'Desert Strip',
    description: 'Scorching desert drag strip with cactus and dunes',
    skyColors: {
      clear: { top: 0x87ceeb, bottom: 0xf4a460 },
      sunrise: { top: 0x4a2c82, bottom: 0xff8c42 },
      sunset: { top: 0x2d1b69, bottom: 0xff6347 },
      night: { top: 0x0a0a2e, bottom: 0x1a1a4e },
    },
    parallaxLayers: [
      { color: 0xc2956b, speed: 0.05, height: 80, type: 'dunes', count: 6 },
      { color: 0xa0522d, speed: 0.15, height: 60, type: 'dunes', count: 4 },
      { color: 0x228b22, speed: 0.3, height: 40, type: 'cacti', count: 8 },
    ],
    roadColor: 0x2a2a2a,
    rumbleRed: 0xdc2626,
    rumbleWhite: 0xe5e5e5,
    ambientParticles: 'dust',
    hasStars: true,
    hasWindows: false,
    groundColor: 0xc2956b,
  },
  mountain: {
    id: 'mountain',
    name: 'Mountain Pass',
    description: 'High-altitude mountain road with pine trees',
    skyColors: {
      clear: { top: 0x4a90d9, bottom: 0x87ceeb },
      sunrise: { top: 0x2c3e50, bottom: 0xe74c3c },
      sunset: { top: 0x1a1a2e, bottom: 0xe74c3c },
      night: { top: 0x050510, bottom: 0x16213e },
    },
    parallaxLayers: [
      { color: 0x2c3e50, speed: 0.05, height: 250, type: 'mountains', count: 5 },
      { color: 0x27ae60, speed: 0.2, height: 100, type: 'trees', count: 12 },
      { color: 0x1e8449, speed: 0.35, height: 70, type: 'trees', count: 8 },
    ],
    roadColor: 0x1f1f1f,
    rumbleRed: 0xe74c3c,
    rumbleWhite: 0xecf0f1,
    ambientParticles: 'leaves',
    hasStars: true,
    hasWindows: false,
    groundColor: 0x27ae60,
  },
  coastal: {
    id: 'coastal',
    name: 'Coastal Highway',
    description: 'Ocean-view highway with lighthouse and waves',
    skyColors: {
      clear: { top: 0x00bfff, bottom: 0x87ceeb },
      sunrise: { top: 0x191970, bottom: 0xff6347 },
      sunset: { top: 0x0d0d3a, bottom: 0xff4500 },
      night: { top: 0x000022, bottom: 0x000080 },
    },
    parallaxLayers: [
      { color: 0x1e90ff, speed: 0.03, height: 50, type: 'waves', count: 3 },
      { color: 0x8b7355, speed: 0.15, height: 120, type: 'cliffs', count: 4 },
      { color: 0xf5f5dc, speed: 0.3, height: 80, type: 'lighthouse', count: 1 },
    ],
    roadColor: 0x2d2d2d,
    rumbleRed: 0xe74c3c,
    rumbleWhite: 0xffffff,
    ambientParticles: 'seabirds',
    hasStars: true,
    hasWindows: false,
    groundColor: 0x1e90ff,
  },
};

// Time of day presets
const TIME_OF_DAY = {
  day: 'clear',
  sunrise: 'sunrise',
  sunset: 'sunset',
  night: 'night',
};

// Get track definition by ID
export function getTrack(trackId) {
  return TRACKS[trackId] || TRACKS.city;
}

// Get all available tracks
export function getAllTracks() {
  return Object.values(TRACKS);
}

// Get track by ID
export function getTrackById(id) {
  return TRACKS[id] || null;
}

// Get time of day sky colors for a track
export function getSkyColors(trackId, timeOfDay) {
  const track = getTrack(trackId);
  const timeKey = TIME_OF_DAY[timeOfDay] || 'clear';
  return track.skyColors[timeKey] || track.skyColors.clear;
}

// Get parallax layer positions based on distance traveled
export function getParallaxPositions(trackId, distanceTraveled) {
  const track = getTrack(trackId);
  return track.parallaxLayers.map(layer => {
    const offset = (distanceTraveled * layer.speed) % 2000;
    return {
      ...layer,
      offset,
    };
  });
}

// Draw parallax layer elements based on type
export function drawParallaxLayer(graphics, layer, width, baseY) {
  const { type, count, height, color, offset } = layer;
  graphics.fillStyle(color, 1);
  
  const wrap = (val, mod) => ((val % mod) + mod) % mod;

  switch (type) {
    case 'buildings':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 1.5) - offset, width + 200) - 100;
        const h = height * (0.5 + Math.sin(i * 2.5) * 0.5);
        const w = 30 + Math.abs(Math.cos(i * 1.7)) * 50;
        graphics.fillRect(x, baseY - h, w, h);
      }
      break;

    case 'structures':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2) - offset, width + 100) - 50;
        const h = height * (0.3 + Math.sin(i * 3.1) * 0.7);
        graphics.fillRect(x, baseY - h, 20, h);
        // Cross beams
        if (i % 2 === 0) {
          graphics.fillRect(x - 10, baseY - h + 10, 40, 5);
        }
      }
      break;

    case 'dunes':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2) - offset, width + 300) - 150;
        const h = height * (0.6 + Math.sin(i * 1.3) * 0.4);
        graphics.fillCircle(x + 50, baseY, h);
      }
      break;

    case 'cacti':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2.5) - offset, width + 100) - 50;
        const h = height * (0.5 + Math.abs(Math.sin(i * 4.3)) * 0.5);
        // Main trunk
        graphics.fillRect(x, baseY - h, 8, h);
        // Arms
        if (h > 25) {
          graphics.fillRect(x - 10, baseY - h + 10, 10, 5);
          graphics.fillRect(x - 10, baseY - h + 5, 5, 10);
          graphics.fillRect(x + 8, baseY - h + 20, 10, 5);
          graphics.fillRect(x + 13, baseY - h + 15, 5, 10);
        }
      }
      break;

    case 'mountains':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2) - offset * 0.5, width + 400) - 200;
        const h = height * (0.7 + Math.sin(i * 2.1) * 0.3);
        const w = 100 + Math.abs(Math.cos(i * 1.3)) * 80;
        graphics.fillTriangle(x, baseY, x + w / 2, baseY - h, x + w, baseY);
      }
      break;

    case 'trees':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2) - offset, width + 100) - 50;
        const h = height * (0.6 + Math.sin(i * 1.7) * 0.4);
        // Trunk
        graphics.fillStyle(0x8b4513, 1);
        graphics.fillRect(x, baseY - h * 0.3, 6, h * 0.3);
        // Foliage (triangle)
        graphics.fillStyle(color, 1);
        graphics.fillTriangle(x - 12, baseY - h * 0.3, x + 18, baseY - h * 0.3, x + 3, baseY - h);
      }
      break;

    case 'waves':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 3) - offset, width + 200) - 100;
        const h = height * (0.3 + Math.sin(i + offset * 0.01) * 0.7);
        graphics.fillRect(x, baseY - h, width / count * 2, h);
      }
      break;

    case 'cliffs':
      for (let i = 0; i < count; i++) {
        const x = wrap((i * (width / count) * 2) - offset, width + 200) - 100;
        const h = height * (0.5 + Math.sin(i * 2.3) * 0.5);
        graphics.fillRect(x, baseY - h, 60 + Math.abs(Math.cos(i)) * 40, h);
      }
      break;

    case 'lighthouse':
      const x = wrap(width * 0.7 - offset * 0.5, width + 100) - 50;
      const h = height * 1.5;
      // Tower
      graphics.fillStyle(0xffffff, 1);
      graphics.fillRect(x, baseY - h, 16, h);
      // Red stripes
      graphics.fillStyle(0xff0000, 1);
      for (let s = 0; s < 4; s++) {
        graphics.fillRect(x, baseY - h + s * 20 + 10, 16, 10);
      }
      // Light beam
      graphics.fillStyle(0xffff00, 0.6);
      graphics.fillTriangle(x + 8, baseY - h, x + 8, baseY - h - 5, x + 40, baseY - h + 10);
      break;
  }
}

// Weather effect definitions
const WEATHER_EFFECTS = {
  clear: {
    gripModifier: 1.0,
    visibilityModifier: 1.0,
    overlayColor: null,
    overlayAlpha: 0,
    particles: null,
  },
  rain: {
    gripModifier: 0.85,
    visibilityModifier: 0.7,
    overlayColor: 0x1a1a2e,
    overlayAlpha: 0.3,
    particles: 'rain',
  },
  fog: {
    gripModifier: 0.95,
    visibilityModifier: 0.5,
    overlayColor: 0x808080,
    overlayAlpha: 0.4,
    particles: 'fog',
  },
  night: {
    gripModifier: 1.0,
    visibilityModifier: 0.6,
    overlayColor: 0x000011,
    overlayAlpha: 0.5,
    particles: null,
  },
};

// Get weather effect by ID
export function getWeatherEffect(weatherId) {
  return WEATHER_EFFECTS[weatherId] || WEATHER_EFFECTS.clear;
}

// Get all available weather types
export function getAllWeather() {
  return Object.keys(WEATHER_EFFECTS);
}

// Get all available time of day options
export function getAllTimeOfDay() {
  return Object.keys(TIME_OF_DAY);
}

// Get all available track IDs
export function getAllTrackIds() {
  return Object.keys(TRACKS);
}
