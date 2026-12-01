# 🏎️ Street Racing: Drag

Street Racing: Drag is a browser-based arcade drag racing game built with **Phaser 4** using pure ES modules - no bundler or build step required. Race against AI rivals, customize your car with upgrades and tuning, and compete for the best times.

**🚀 Progressive Web App** - Install the game on your device for offline play! Click "Install" in your browser's address bar.

## ✨ Features

### Racing
- **AI Rivals** - 8 named opponents (Rookie Rick → Legend Larry) with unique personalities and driving styles
- **Weather System** - Clear, Rain (-15% grip), Fog (-5% grip), Night (low visibility)
- **Difficulty Settings** - Easy, Normal, Hard, Expert - scales AI power (0.85x–1.3x)
- **Realistic Physics** - Gear-based transmission with RPM, torque curves, and shift timing
- **Split Times** - Track your 60ft, 330ft, and 1/8 mile times
- **Position Indicator** - Real-time 1st/2nd place display during races
- **Personal Bests** - Your best times are saved and displayed after each race
- **Win Streaks** - Track consecutive wins with 🔥 indicator
- **Achievements** - 25+ unlockable achievements with toast notifications
- **Hidden Achievements** - Secret unlocks: Speed Demon (300 km/h), Night Racer (5 night wins), Weather Master (win all weather types)
- **Race Replay** - Every race is auto-recorded; race against your ghost car
- **Daily Challenges** - Rotating daily challenges with streak bonuses

### Race Modes
- 1/8 Mile Sprint (201m)
- 1/4 Mile Drag (402m)
- 1/2 Mile Speed (804m)
- Top Speed Challenge (1km)
- 0-100 KM/H Sprint
- 0-200 KM/H Sprint
- 60-100 KM/H Roll Race
- 🏆 Career Mode with progressive events

### Visual Effects
- **Speed Lines** - Dynamic speed lines appear at high speeds
- **Twinkling Stars** - Animated night sky with 60 twinkling stars
- **Screen Shake** - Camera shake effects on gear shifts
- **Exhaust Flames** - Particle effects for throttle and nitrous usage
- **Tire Smoke** - Burnout smoke effects during launch
- **Enhanced Car Visuals** - Detailed car sprites with body highlights, headlight glow, and taillights
- **Weather Overlays** - Rain particles, fog, and night darkness effects

### Car Customization
- **Garage System** - Buy and own multiple cars
- **Parts Shop** - Upgrade engine, forced induction, transmission, tires, brakes, and more
- **Tuning** - Fine-tune your car's performance with adjustable parameters
- **Parts Wear** - Components degrade after racing and need replacement
- **Car Comparison** - Side-by-side stat comparison of any two cars
- **Build Presets** - Save, load, and share engine builds as encoded strings

### Quality of Life
- **Volume Control** - Adjustable master volume with persistent save
- **IndexedDB Save System** - Unlimited async storage with 5 save slots, export/import as JSON
- **Multi-Language** - English and German translations with easy-to-extend i18n system
- **Statistics Dashboard** - Win/loss pie chart, race times bar chart, per-mode stats, CSV export
- **Social Sharing** - Share race results via Web Share API or download as PNG image
- **Konami Code** - Enter ↑↑↓↓←→←→BA to unlock golden car paint
- **FPS Counter** - Real-time performance monitoring during races
- **Scene Transitions** - Smooth fade-in/fade-out between scenes
- **Styled UI** - Polished interface with hover effects and visual feedback
- **Loading Screen** - Animated progress bar with racing tips
- **Error Recovery** - Crash protection with restart button
- **Custom Racing Fonts** - Russo One headings + Orbitron data displays
- **Responsive Design** - Works on desktop and mobile with touch controls
- **Accessibility** - Colorblind mode, reduced motion, text scaling

## 🎮 Controls (Keyboard, Mouse & Touch)

| Input | Action |
|-----|--------|
| **↑ Arrow / W / Hold `GAS` button** | Throttle / Accelerate |
| **Space / E / → / `SHIFT +` / Scroll Up** | Shift gear up |
| **↓ Arrow / Q / ← / `SHIFT -` / Scroll Down** | Shift gear down |
| **N / `NOS` button** | Activate nitrous oxide |
| **Shift / Hold `BURNOUT` button** | Pre-launch tire warming burnout (+12% launch grip) |

On-screen **GAS**, **BURNOUT**, **SHIFT +**, **SHIFT -**, and **NOS** pedals work with **both Mouse and Touch** (with a `HIDE/SHOW PEDALS` toggle in the bottom-right corner).

### Racing Tips
- **Tire Burnout**: Hold `Shift` (or `BURNOUT`) during the amber countdown to warm your tires for up to +12% launch traction
- **Shift Timing**: Shift up in the 86%–97% RPM sweet spot for a `PERFECT SHIFT! +8%` boost, or downshift if you shifted too early
- **Nitrous**: Save your nitrous boost for the final stretch - it's limited!

## 📦 Project Structure

```
Game/
├── scenes/
│   ├── BootScene.js       # Game initialization, loading progress
│   ├── SaveSelectScene.js # Save slot management (5 slots)
│   ├── MenuScene.js       # Main menu screen
│   ├── GarageScene.js     # Car selection, comparison, build presets
│   ├── RaceScene.js       # Main racing scene with AI rivals
│   ├── StatisticsScene.js # Race history, charts, CSV export
│   ├── SettingsScene.js   # Settings (volume, difficulty, weather, graphics)
│   ├── TuningScene.js     # Car tuning and customization
│   ├── TournamentScene.js # Tournament mode
│   └── MultiplayerScene.js # Multiplayer (placeholder)
├── data/
│   ├── parts.json         # Car parts, upgrades, and pricing
│   ├── races.json         # Race tracks and configurations
│   └── translations/      # i18n language files
│       ├── en.json        # English translations
│       └── de.json        # German translations
├── core/
│   ├── carBuilder.js      # Car build and parts management
│   ├── physics.js         # Car physics engine (gears, RPM, torque)
│   ├── raceTrack.js       # Track rendering, dynamic tracks, visual effects
│   ├── raceHud.js         # Race HUD (speed, gear, RPM, temps)
│   ├── engineAudio.js     # Dynamic engine sound synthesis
│   ├── garageWorkshop.js  # Garage workshop logic
│   ├── save.js            # IndexedDB save system (async, unlimited)
│   ├── db.js              # IndexedDB wrapper
│   ├── balance.js         # Balance simulation script
│   └── network.js         # Network utilities
├── systems/
│   ├── gameState.js       # Central game state manager
│   ├── uiComponents.js    # Reusable UI component library
│   ├── aiRivals.js        # 8 named AI rivals with personalities
│   ├── achievements.js    # 25+ unlockable achievements
│   ├── i18n.js            # Translation module
│   ├── touchControls.js   # Mobile touch button overlay
│   ├── sfx.js             # Procedural sound effects synthesizer
│   ├── replaySystem.js    # Race recording and ghost car
│   ├── dailyChallenges.js # Rotating daily challenges
│   └── tracks.js          # 4 track environments with parallax
├── pwa/
│   ├── sw.js              # Service worker for offline caching
│   └── manifest.json      # PWA web manifest for installability
├── Launch Game.vbs        # One-click silent launcher (no terminal window)
├── Launch Game.bat        # One-click batch launcher (brief flash)
├── Stop Game.bat          # Stop the background server
├── run.py                 # Silent Python HTTP server script
├── main.js                # Game entry point + scene transitions
├── index.html             # HTML entry point with loading screen
└── README.md              # This file
```

## 🚀 Running the Game

The game requires a local HTTP server - it won't work with `file://` URLs due to ES module loading.

### Option 1: One-Click Launch (Windows, No Terminal)
Double-click **`Launch Game.vbs`** in the Game folder. This starts a silent background server and automatically opens your browser to the game. No terminal window appears.

To stop the server, double-click **`Stop Game.bat`**.

> **Note:** Requires Python installed. The launcher uses `pythonw.exe` (windowless Python) to run a built-in HTTP server.

### Option 2: One-Click Launch (Batch Alternative)
Double-click **`Launch Game.bat`** - same as above but uses a `.bat` file. A terminal window will briefly flash then close.

### Option 3: Python (Manual)
```bash
cd Game
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

### Option 4: Node.js (Manual)
```bash
cd Game
npx http-server -p 8080
```
Then open `http://localhost:8080` in your browser.

**Supported Browsers**: Chrome, Edge, Firefox (modern versions)

## 📈 Balance Simulation

The `balance.js` script simulates quarter-mile races for different car builds to help balance the game:

```bash
node balance.js
```

This prints a table comparing stock vs. fully upgraded car times.

## 🔧 Upgrades & Parts

The `data/parts.json` file defines all available upgrades:

- **Engine Internal** - Pistons, crankshafts, camshafts
- **Forced Induction** - Turbochargers and superchargers
- **Transmission** - Gears and final drive ratios
- **Tires** - Grip and traction upgrades
- **Brakes** - Stopping power
- **Nitrous** - Nitrous oxide systems
- **Weight Reduction** - Lightweight components

Stat modifiers use multipliers (e.g., `{"power": 0.05}` for +5% power) or absolute values (e.g., `{"weight": -100}`).

## 🛠️ Extending the Game

### Adding New Parts
1. Edit `data/parts.json` to add new parts with stats and pricing
2. The garage will automatically recognize new parts

### Modifying Physics
- The `CarPhysics` class in `physics.js` handles all car physics
- Adjust gear ratios, torque curves, and top speed calculations

### Adding Visual Effects
- `raceTrack.js` contains all track rendering and particle effects
- Add new effects in the `update()` method for frame-by-frame animation

### Creating New Scenes
- Extend `Phaser.Scene` and add to `main.js` scene registration
- Follow the pattern of existing scenes like `GarageScene.js`

### Adding Achievements
- Edit `achievements.js` to add new achievement definitions
- Use `gameState.checkAchievement()` in RaceScene to trigger unlocks

## 🎉 Credits

- **Phaser 4** - The game engine powering this project
- **Google Fonts** - Russo One and Orbitron racing fonts
- **Author** - Built with love for drag racing fans

## 📄 License

This project is open source under the **MIT License**. Feel free to modify and redistribute.
