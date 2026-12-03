# Changelog

All notable changes to Street Racing: Drag will be documented in this file.

## [1.3.0] - 2026-12-03

### Added

- **Staging system**: races start with PRE-STAGE -> STAGED -> 3-2-1 tree, with a STAGE button (touch), Enter/Space (keyboard) or tap-to-stage
- **Mobile cockpit**: new portrait thumb layout (left: shift + brake, centre: stage / NOS / burn / 2-step, right: one huge gas pedal), haptic taps, bigger menu buttons, safe-area padding

### Changed

- **Desktop**: on-screen pedal buttons removed; a fading keyboard cheat-sheet is shown instead
- Menu buttons fire on release and ignore scroll drags (no accidental taps on phones)

## [1.2.0] - 2026-12-03

### Added


- **Story Mode**: Career expanded from 7 to 16 chapters in 3 acts, each with a named rival, story card, objective and prize
- **New race modes**: 1 Mile High-Speed and 0-60 MPH Launch

### Changed

- Menu: rank progress strip, all mode cards stay scrollable, story card before every career race

## [1.1.0] - 2026-12-03

### Added

- **Driver Ranks**: 7 ranks from Rookie to Hall of Famer, shown on the main menu
- **Win-Streak Bonus**: +5% cash per consecutive win from the 3rd win, capped at +25%
- **Launch Lab**: practice Christmas tree (Sportsman and Pro trees) with grades and lab-best tracking
- **Achievements**: `Drag Legend` and the hidden `Vault Cracker`

### Changed

- **Secret Vault Race** is now unlocked by a hidden code (hashed in source) instead of a visible `???` badge and triple-tap; the code is documented in the README
- Service worker cache bumped to v35

## [1.0.0] - 2026-10-21

### Added

- **AI Rivals**: 8 named opponents with unique personalities and driving styles
- **Weather System**: Clear, Rain, Fog, and Night conditions affecting grip and visibility
- **Difficulty Settings**: Easy, Normal, Hard, Expert scaling AI power
- **Realistic Physics**: Gear-based transmission with RPM, torque curves, and shift timing
- **Multiple Race Modes**: 1/8 Mile, 1/4 Mile, 1/2 Mile, Top Speed, 0-100, 0-200, Roll Race, Career Mode
- **Visual Effects**: Speed lines, stars, screen shake, exhaust flames, tire smoke, weather overlays
- **Garage System**: Buy and own multiple cars with parts shop and tuning
- **Parts Wear**: Components degrade after racing and need replacement
- **Build Presets**: Save, load, and share engine builds as encoded strings
- **Achievements**: 25+ unlockable achievements including hidden ones
- **Race Replay**: Auto-recorded races with ghost car playback
- **Daily Challenges**: Rotating challenges with streak bonuses
- **Statistics Dashboard**: Win/loss charts, race times, per-mode stats, CSV export
- **Social Sharing**: Share race results via Web Share API or PNG download
- **Multi-Language**: English and German translations
- **PWA Support**: Install as standalone app for offline play
- **Accessibility**: Colorblind mode, reduced motion, text scaling
- **Konami Code**: Secret golden car paint unlock

### Technical

- Phaser 4 game engine with pure ES modules (no bundler)
- IndexedDB save system with 5 slots
- Service Worker for offline caching
- Custom engine audio synthesis

