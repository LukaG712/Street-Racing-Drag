# 🏎️ Street Racing: Drag

**Street Racing: Drag** is a browser-based, mobile-first drag racing & car-building game built with **Phaser 4** and pure ES modules — zero bundler or build step required. Build custom drag machines from **25 cars**, **85 real-world engines** (including **15 Crate-Exclusive legends**), **144 standalone performance parts**, **6 Barnfind restoration projects**, and **6 multi-piece Masterwork workbench kits**.

🌐 **Play Live:** `https://lukag712.github.io/Street-Racing-Drag/`  
📱 **Progressive Web App (PWA):** Installable on desktop and mobile for full offline play via [sw.js](sw.js).

---

## ✨ Key Features

### 🏁 Racing & Physics
- **Transbrake / Brake-Pedal Staging:** Hold **BRAKE + GAS** during the amber countdown to build launch RPM & spool boost without tripping a false start — release **BRAKE** on green for a `+10%` to `+15%` Transbrake / 2-Step launch boost.
- **2-Step Anti-Lag & Burnouts:** Warm drag slicks with **BURNOUT** (`+12%` grip) and spool turbos with **2-STEP** anti-lag flame pops.
- **Manual Shifting & Shift Quality:** Shift up in the `86%–97%` RPM sweet spot for `PERFECT SHIFT! +8%`, or downshift when needed.
- **Risk/Reward Cash Wagers:** Choose from 5 stake tiers (`NO BET`, `$500`, `$1.5K`, `$5K`, `$15K`). Higher stakes scale rival HP, reaction times, and shift precision — and multiply payouts up to **3.25×**.
- **Official Thermal-Paper Time Slips:** Full 60ft, 330ft, 1/8-mile splits, reaction time, elapsed time (ET), and trap speed (KM/H & MPH).
- **Dynamic Tracks, Weather & Audio:** 4 parallax track environments, day/sunset/night lighting, Clear/Rain/Fog/Night traction effects, and real-time Web Audio engine synthesis tuned to each cylinder architecture (I3, I4, I5, I6, Boxer, Flat-6, Rotary, 4-Rotor, V6, V8, V10, V12, W16).

### 🚦 Race Modes
| Mode | Rules & Win Condition |
| :--- | :--- |
| **1/8 Mile Sprint** (`201m`) | Pure launch & low-end acceleration shootout |
| **1/4 Mile Drag** (`402m`) | Classic quarter-mile drag strip |
| **1/2 Mile Speed** (`804m`) | High-gear pull and top-end power test |
| **1 Mile High-Speed** (`1609m`) | *New:* full-mile airfield run — gearing and top-end power decide it |
| **Top Speed Challenge** (`1.0km`) | Highest peak speed (`KM/H`) over a 1 km runway wins |
| **0–60 MPH Launch** | *New:* pure launch test — first car to `60 mph` (96.6 km/h) wins |
| **0–100 km/h Sprint** | First car to hit `100 km/h` from a standstill wins |
| **0–200 km/h Sprint** | First car to hit `200 km/h` wins |
| **60–100 km/h Roll** | True highway rolling launch starting at `60 km/h` in 2nd gear |
| **Career Series (Story Mode)** | *Expanded:* **16 chapters in 3 acts** (see below) — each with a named rival, story intro card, objective and prize |
| **Tournament Bracket** | 3-round elimination (`Quarterfinals → Semifinals → Finals`), one-time `$500` entry fee, per-round cash/REP prizes & `$10,000` cup bonus |
| **Pink Slip Boss Battles** | 5 underground bosses — beat them to win their custom cars & cash |
| **🕵️ Secret Vault Race** | Hidden race with no on-screen hint — race an overloaded 55 HP armored gold van for a massive **`$250,000` jackpot** + guaranteed salvage drop. See "The Secret Vault Race" section below |

### 🆕 v1.1 "Next Level" Upgrades
- **Driver Ranks:** Your REP now earns a rank shown on the main menu — `Rookie` (0) → `Street Racer` (50) → `Local Legend` (200) → `Pro Driver` (500) → `Strip Champion` (1,000) → `Drag Legend` (2,000) → `Hall of Famer` (4,000).
- **Win-Streak Cash Bonus:** From your 3rd consecutive win, every win pays `+5%` more cash per streak step, capped at `+25%` (not applied to the Secret Vault jackpot). A loss resets the streak.
- **🧪 Launch Lab (new scene):** A no-stakes practice tree on the main menu. Train your reaction time on a **Sportsman tree** (3 ambers, 0.5 s apart) or a **Pro tree** (all ambers, green after 0.4 s). Get graded from `SLEEPY` to `GOD-TIER`, track your lab best and last-10 average. Practice only — it never changes your real race records, cash, or achievements.
- **Harder-to-find secret:** The mystery `???` badge is gone. The Secret Vault Race is now unlocked by a hidden input code, and the code is stored only as a hash in the source.
- **2 new achievements:** `Drag Legend` (reach 2,000 REP) and the hidden `Vault Cracker`.

### 📖 Story Mode: 16 Chapters, 3 Acts
Pick **CAREER** on the menu — a story card shows the chapter, rival, objective and prize before every race. Chapters unlock by REP and use a mix of race types.

| Act | Chapters |
| :--- | :--- |
| **I: The Streets** (REP 0–300) | Novice Night → Launch Control (0–60 mph) → Street Outlaws → Highway Hustle (roll) → Pro Drag Circuit |
| **II: The Circuit** (REP 450–1,250) | Century Sprint → Elite Half-Mile → The Mile Run → Champion's Sprint → Double Century (0–200 km/h) |
| **III: The Legend** (REP 1,500–4,000) | Hypercar Showdown → Terminal Velocity → Rematch (Rusty returns) → World Drag Finals → Legends Night → **Hall of Fame** (`$250,000` finale) |

### 🏎️ Model Upgrades
- **True pixel art:** every car is drawn on a detailed 192×72 pixel grid (Pixel Car Racer style, thin outlines, grey tire-lip rings, red calipers) with hard edges, banded shading and a stepped ground shadow, then scaled up with no smoothing — chunky pixels like a real pixel-art racer.
- **Factory colours:** real-named cars default to their real paint (Hellcat Plum Crazy, C8 Z06 Accelerate Yellow, Huracán Verde Mantis, EK9 Championship White, FD3S Vintage Red, ...) until you repaint them.
- **Ferrari F40** redrawn as a proper pixelated F40: low wedge nose, steep windscreen, louvered Plexiglass engine deck, integrated tail wing, rear-fender extractors, door NACA scoop, yellow prancing-horse badge and centre-lock wheels.
- **Every car** also gets a clearcoat sheen pass and headlight/tail-light glow.
- **6 new real-car replicas:** `'87 Buick Grand National GNX` (hood intercooler scoop, boxy notchback), `Nissan Skyline R32 GT-R` (quad round tail-lights, tall wing), `Toyota Supra MK4` (long fastback, big wing), `'70 Hemi 'Cuda` (shaker scoop, hockey-stick stripe), `Ferrari F40 LM` (louvered engine cover, NACA duct, giant wing) and `Toyota AE86 Trueno` (panda two-tone, flip-up lights). The Barnfind restorations now use them, and they are selectable as Body Styles in the Garage.
- **Engines:** all 85+ engines get a spec badge (`RB26DETT`, `2JZ-GTE`, `HELLCAT`, `K20A`, ...) and ~50 famous engines use their factory colours (Honda red crackle, RB26 black cover, McLaren S70/2 gold heat shielding, silver-top 4A-GE, Hellcat black/orange, Coyote blue, ...).

### 🛒 Parts Shop & Separate-Piece Garage Inventory
- **Dedicated Parts Shop (`ShopScene`):** Visit the **Parts Shop** to purchase any of the **144 standalone performance parts** across 16 slots with **zero forced sequential Stage 1 → 2 → 3 gating** — jump straight to a `MoTeC M150 ECU` or `Top-Fuel Wrinkle Slicks` whenever you can afford them. Also includes full **Engines**, **Turbos (6)**, and **Dealership (25 Cars)** tabs.
- **Garage Workshop (`GarageScene`):** Live pixel-art turntable with real `buildCar()` & simulated 1/4-mile dyno telemetry. Freely **EQUIP**, swap, or **REMOVE** any owned part from your inventory, tune gearing/boost/fuel/tire pressure, and customize paint, liveries, chassis tubs, body styles, wheels, spoilers, and neon underglow.

### 📦 85 Real-World Engines & 15 Crate-Exclusive Legends
- **70 Buyable Real-World Engines:** From `4A-GE 20V`, `B18C5 VTEC`, `K20C1`, `2JZ-GTE`, `RB26DETT`, `13B-REW`, and `B58` up to `Coyote 5.0`, `Hellcat HEMI`, `LT6`, `Mezger Flat-6`, `Carrera GT V10`, and `Ferrari F140 V12`.
- **15 Crate-Exclusive Legends (`crateOnly: true`):** Cannot be purchased with cash — must be pulled from **Street (`$7.5K`)**, **Pro Swap (`$28K`)**, or **Hyper Vault (`$110K`)** Crates, including:
  - *Honda NSX-R C32B Spoon*, *Nismo Z-Tune RB28DETT*, *Castrol Supra GT500 3S-GTE*, *Mazda 787B 4-Rotor*, *McLaren F1 S70/2 V12*, *Dodge Demon 170 1025 HP*, *Ferrari 812 Comp V12*, *LaFerrari F140FE V12*, *F1 3.0L V10 12,000 RPM*, *Pagani Utopia AMG V12*, *Bugatti Chiron W16 (1500 HP)*, *Koenigsegg Jesko TT V8 (1600 HP)*, *Hennessey Venom F5 Fury (1817 HP)*, *Pro-Mod 572ci TT HEMI (2150 HP)*, and *Top Fuel 500ci Nitromethane HEMI (2400 HP)*.

### 🏚️ Barnfinds & 🔧 Multi-Piece Masterwork Workbench
- **Barnfinds (`CARS → BARNFINDS`):** Discover 6 dusty abandoned classic & exotic shells (`'87 GNX`, `'93 R32 GT-R`, `'94 Supra MK4`, `'70 HEMI 'Cuda`, `'92 F40 LM`, `'68 Pro-Mod`), restore each across 4 workshop jobs, and claim custom cars + bonus engines + cash.
- **Masterwork Workbench (`PARTS → WORKBENCH`):** Collect 3–4 individual salvage pieces per kit from race wins, crates, or scrap buys, then complete 3 machining & assembly steps to unlock permanent bonuses (`+HP`, `+TQ`, `+RPM`, `+Grip`, `-120 kg`) across **all** your cars.

---

## 🕵️ The Secret Vault Race (spoilers!)

There is no badge or hint on the menu any more. Open the **main menu** and use either code:

| Platform | Code |
| :--- | :--- |
| **Keyboard** | Type `goldvan` on the main menu (keys must be pressed less than 2.5 s apart) |
| **Touch / Mouse** | Tap the **`STREET RACING: DRAG` title** in this order, splitting the title into thirds (left / middle / right): **middle → left → right → right → middle** (each tap less than 2.5 s after the last) |

A **"SECRET RACE DISCOVERED!"** card appears. Accept it to race Rusty's armored gold van (`$250,000` + `150 REP` + a salvage piece, plus the `Vault Cracker` achievement). After the first discovery, a small **💰 VAULT** shortcut shows in the top-left corner of the menu. Only hashes of the codes live in `secretVault.js`, so reading the source won't give them away.

---

## 🎮 Controls (Desktop & Mobile)

| Action | Keyboard | Mobile / Mouse On-Screen |
| :--- | :--- | :--- |
| **Gas / Throttle** | `↑` or `W` | Hold **GAS** (bottom-right) |
| **Brake / Stage (Transbrake)** | `B` or `S` | Hold **BRAKE** (bottom-left) — hold with **GAS** at staging, release on green! |
| **Shift Up** | `Space`, `E`, `→`, or Mouse Wheel Up | Tap **SHIFT +** (left above Brake) |
| **Shift Down** | `↓`, `Q`, `←`, or Mouse Wheel Down | Tap **SHIFT -** |
| **Burnout (Tire Warming)** | `Shift` | Hold **BURN** (top-right) |
| **2-Step Anti-Lag** | `L` | Hold **2-STEP** (top-right) |
| **Nitrous (NOS)** | `N` | Tap **NOS** |

---

## 💰 Economy & Realistic Pricing Tiers

Pricing scales realistically from street beaters to hypercars and NHRA Top-Fuel hardware:
- **Cars (25):** `$5,000` (Speedster) → `$45,000` (RX-7 FD3S) → `$175,000` (C8 Z06) → `$460,000` (Huracán TT) → `$950,000` (NHRA Top-Fuel Rail)
- **Engines (85):** `$2,500` (entry I4) → `$30,000` (2JZ-GTE) → `$135,000` (C8 Z06 LT6) → `$880,000` (Bugatti W16 value) → `$1,500,000` (Top Fuel 500ci HEMI value)
- **Standalone Parts (144):** `$800` (street mods) → `$15,000–$35,000` (race hardware) → `$68,000` (Pro-Mod carbon/titanium/500-shot fogger)
- **Turbos (6):** `$3,500` (Mini 1.2×) → `$125,000` (Quad-Turbo Hypercharger 2.35×)
- **Chassis Tubs (6):** `$4,500` (Street Aero) → `$195,000` (Pro-Mod Tube Frame)
- **Crates (3):** `$7,500` (Street) / `$28,000` (Pro Swap) / `$110,000` (Hyper Vault)

---

## 📦 Project Structure

```text
Street-Racing-Drag/
├── index.html                  # App shell, fonts, loading screen & error recovery
├── main.js                     # Phaser 4 bootstrap, HiDPI text patch & lazy scene router
├── manifest.json / sw.js       # PWA manifest & Service Worker offline cache
├── data/
│   ├── parts.json              # 25 cars, 85 real engines, 6 turbos, 144 standalone upgrades
│   ├── races.json              # Race mode distances, speed targets & 16 story Career chapters
│   └── translations/           # English (en.json) & German (de.json) localization
├── scenes/
│   ├── BootScene.js            # Asset & JSON loader
│   ├── MenuScene.js            # Main hub, mode selector, wager bar & Secret Vault trigger
│   ├── RaceScene.js            # Drag physics loop, Transbrake staging, AI & all modes
│   ├── ShopScene.js            # Dedicated Parts, Engines, Turbos & Car Dealership shop
│   ├── GarageScene.js          # Turntable showroom, standalone inventory, Workbench & Barnfinds
│   ├── CrateScene.js           # Engine/Turbo/Salvage mystery crates & 85-engine catalog
│   ├── TournamentScene.js      # 3-round elimination bracket
│   ├── PinkSlipScene.js        # 5 Pink Slip Boss battles
│   ├── TuningScene.js          # Gear ratios, boost, fuel, ignition & tire pressure tuning
│   ├── DynoScene.js            # Interactive HP/Torque curve & 1/4-mile simulator
│   ├── SponsorScene.js         # 5 sponsor contracts & milestone payouts
│   ├── StatisticsScene.js      # Career charts, personal bests & CSV export
│   ├── SettingsScene.js        # Audio, weather, track, graphics & accessibility
│   ├── LaunchLabScene.js       # Reaction-time practice tree (Sportsman / Pro)
│   ├── SaveSelectScene.js      # 5 IndexedDB save slots + JSON import/export
│   └── MultiplayerScene.js     # WebSocket room lobby
├── signaturePaint.js           # Factory paint colours for real-named cars
├── carSpritesReal.js           # Real-car replica renderers (GNX, R32, Supra MK4, 'Cuda, F40 LM, AE86)
├── engineSignatures.js         # Per-engine factory colours & badge text
├── secretVault.js / ranks.js   # Hashed secret-code matcher; driver ranks & win-streak bonus
├── physics.js / carBuilder.js  # Vehicle build aggregation & gear/RPM/traction simulation
├── dyno.js / balance.js        # Dyno curve generator & quarter-mile balance simulator
├── aiRivals.js                 # 10 AI rivals & wager difficulty scaling profiles
├── crates.js / pixelArt.js     # Procedural pixel-art cars, engines, turbos & crate rolls
├── barnFinds.js                # 6 Barnfind restoration definitions
├── partsAssembly.js            # 6 Multi-Piece Masterwork workbench kits
├── chassis.js / cosmetics.js   # Chassis upgrades, body styles, spoilers & underglow
├── pinkSlip.js / sponsors.js   # Pink Slip bosses, wheel styles & sponsor contracts
├── raceTrack.js / raceHud.js   # Parallax track renderer, Christmas tree, FX & telemetry HUD
├── touchControls.js            # Mobile-first & mouse pedal/paddle layout
├── engineAudio.js / sfx.js     # Web Audio procedural engine & UI/race SFX synthesis
├── save.js / db.js             # IndexedDB persistence with automatic save validation
├── achievements.js             # Standard & hidden achievements
├── dailyChallenges.js          # Daily rotating challenge system
└── tests/
    └── run-tests.mjs           # Automated Node.js unit & integrity test suite
```

---

## 🚀 Running Locally & Testing

Because the game uses native ES modules, serve it over HTTP (not `file://`):

```bash
# Option 1: Python
python3 -m http.server 8000

# Option 2: Node.js
npx http-server -p 8080
```

Then open `http://localhost:8000` (or `:8080`) in any modern browser.

### Run Automated Tests
```bash
node --test tests/run-tests.mjs
```

### Run Quarter-Mile Balance Simulator
```bash
node balance.js
```

---

## 📄 License

Open source under the **MIT License**.
