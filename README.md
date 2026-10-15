# Street Racing: Drag

 Street Racing: Drag is a lightweight, browser‑based arcade racing game built with
Phaser 3 (no bundler, pure ES modules).  The game includes a garage, a
shop, and a physics‑driven race scene that supports engines, turbos, and a
wide range of upgrade parts.

 This repository contains the game source, a balance simulation script, and a ready‑to‑use upgrade catalogue.

## 📦 Project structure
```
 .
   ├─ scenes/
   │  ├─ GarageScene.js
   │  ├─ RaceScene.js
   │  └─ ...
   ├─ carBuilder.js
   ├─ physics.js
   ├─ save.js
   ├─ index.html
   └─ ...
data/
  └─ parts.json        ← cars, engines, turbos, upgrades
balance.js             ← run a quarter‑mile simulation
index.html
```

## 🎮 Running the game
1. Start a local server from the project root with `python -m http.server 8000`.
2. Open `http://localhost:8000` in a modern browser (Chrome, Edge, Firefox).
3. The game loads the Phaser CDN automatically. Use the UI to buy cars, upgrade parts, and race.

The game uses ES modules and JSON assets, so it must be served over HTTP rather
than opened directly as a `file://` URL. No build step is required.

## 📈 Balance simulation
The `balance.js` script demonstrates how the physics engine behaves for
different car builds.

```bash
node balance.js
```

It prints a table of quarter‑mile times for every car with
*stock* parts and with *all* upgrades installed.

## 🔧 Upgrades & Pricing
The `data/parts.json` file defines a comprehensive upgrade catalogue.
Key points:

* **Intake, Exhaust, ECU, Tires, Weight, Final Drive, Nitrous** – one upgrade per slot.
* Prices are set so that after 2‑3 races a player can afford each upgrade.
* Stat modifiers are expressed as multipliers (e.g., `{"power": 0.05}` for a
  5 % power boost) or absolute changes (`{"weight": -100}`).
* The balance script prints comparative quarter-mile times using the current
  physics parameters; it does not enforce fixed target times.

## 📦 Installation (optional)
The game uses only vanilla JS, so no installation is required.  If you want to
serve it locally:

```bash
# Using Python 3
python -m http.server 8000
# Then visit http://localhost:8000
```

## 🛠️ Extending the game
* **Add new parts** – extend `parts.json` and rebuild the car in the garage.
* **Modify physics** – edit `physics.js`; the `CarPhysics` class is pure math.
* **New UI elements** – add to `GarageScene.js` or create a new Phaser scene.

## 🎉 Credits
* **Phaser** – the game engine.
* **Author** – You (or your dev team).  Feel free to modify and redistribute.

## 📄 License
This project is open source under the MIT License.
