// ShopScene.js
// Dedicated AAA Performance Parts Storefront & Dealership
// Buy ANY standalone part individually (no sequential upgrade locking!), engines, turbos, and cars.
// Owned parts go into your workshop inventory — head to GarageScene to install, swap, or remove them freely!

import * as save from '../save.js';
import {
  registerCorePixelArt,
  getEngineSpriteKey,
  getTurboSpriteKey,
  createPixelCarTexture,
  CAR_TEX_MULT,
  getCarStyleForId,
} from '../pixelArt.js';
import SFX from '../sfx.js';

const SLOT_META = {
  intake:           { label: 'Intake',           group: 'engine',     accent: '#38bdf8' },
  exhaust:          { label: 'Exhaust',          group: 'engine',     accent: '#f97316' },
  ECU:              { label: 'ECU Flash',        group: 'engine',     accent: '#a855f7' },
  engineInternal:   { label: 'Internals',        group: 'engine',     accent: '#facc15' },
  forcedInduction:  { label: 'Boost Kit',        group: 'engine',     accent: '#ec4899' },
  fuelSystem:       { label: 'Fuel System',      group: 'engine',     accent: '#ef4444' },
  engineManagement: { label: 'Engine Mgmt',      group: 'engine',     accent: '#c084fc' },
  flywheel:         { label: 'Flywheel',         group: 'drivetrain', accent: '#38bdf8' },
  transmission:     { label: 'Transmission',     group: 'drivetrain', accent: '#22c55e' },
  finalDrive:       { label: 'Final Drive',      group: 'drivetrain', accent: '#f59e0b' },
  tires:            { label: 'Drag Tires',       group: 'chassis',    accent: '#22c55e' },
  weight:           { label: 'Weight Reduction', group: 'chassis',    accent: '#38bdf8' },
  suspension:       { label: 'Suspension',       group: 'chassis',    accent: '#f59e0b' },
  aero:             { label: 'Aero Kit',         group: 'chassis',    accent: '#a855f7' },
  brakes:           { label: 'Brakes',           group: 'chassis',    accent: '#ef4444' },
  nitrous:          { label: 'Nitrous (NOS)',    group: 'chassis',    accent: '#38bdf8' },
};

const CAR_PALETTE = [
  0xd97706, 0x0284c7, 0xdc2626, 0x10b981, 0x8b5cf6,
  0xf59e0b, 0x06b6d4, 0x64748b, 0xec4899, 0xffffff,
  0x334155, 0x2563eb, 0xb91c1c, 0x14b8a6, 0xfacc15,
  0xea580c, 0x0ea5e9, 0xe11d48, 0x22c55e, 0x6366f1,
  0x9333ea, 0xd946ef, 0xf43f5e, 0x10b981, 0xfacc15,
];

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ShopScene' });
  }

  init(data = {}) {
    this.initialTab = data?.tab || 'parts';
    this.initialSlot = data?.slot || null;
  }

  create() {
    this.cameras.main.fadeIn(180, 4, 7, 17);
    this.parts = this.registry.get('parts');
    registerCorePixelArt(this, this.parts);

    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    this.activeTab = this.initialTab || 'parts';
    this.subTab = {
      parts: this.initialSlot ? `slot:${this.initialSlot}` : 'all',
      engines: 'shop',
      turbos: 'all',
      cars: 'all',
    };
    this.scrollY = 0;
    this.maxScrollY = 0;
    this.isPointerDragging = false;
    this.wasDrag = false;
    this.dragStartY = null;
    this.dragStartScroll = 0;
    this.notifContainer = null;
    this.notifTimer = null;

    this.computeLayout();
    this.createBackdrop();
    this.scrollContainer = this.add.container(0, 0).setDepth(20);
    this.scrollbarGfx = this.add.graphics().setDepth(45);

    this.createHeader();
    this.createTabBar();
    this.createSubTabBar();
    this.createBottomDock();
    this.setupScrollInput();
    this.renderActiveTabContent(true);
    this.refreshHeaderStats();

    this.events.once('shutdown', () => {
      if (this.notifTimer) this.notifTimer.remove();
    });
  }

  computeLayout() {
    const { width, height } = this.cameras.main;
    const isMobile = width < 760;
    const headerH = 54;
    const tabH = 44;
    const subTabH = 38;
    const dockH = 58;
    const vpTop = headerH + tabH + subTabH;
    const vpBottom = height - dockH;
    const contentW = Math.min(920, width);
    const contentX = Math.floor((width - contentW) / 2);

    this.layout = {
      width,
      height,
      isMobile,
      headerH,
      tabH,
      subTabH,
      dockH,
      tabs: { x: contentX, y: headerH, w: contentW, h: tabH },
      subTabs: { x: contentX, y: headerH + tabH, w: contentW, h: subTabH },
      viewport: { x: contentX, y: vpTop, w: contentW, h: Math.max(120, vpBottom - vpTop), bottom: vpBottom },
    };
  }

  createBackdrop() {
    const { width, height } = this.layout;
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x050914, 0x050914, 0x0c1326, 0x070b18, 1);
    bg.fillRect(0, 0, width, height);
  }

  createHeader() {
    const { width, headerH, isMobile } = this.layout;
    const bar = this.add.graphics().setDepth(90);
    bar.fillGradientStyle(0x091020, 0x091020, 0x050914, 0x050914, 0.99);
    bar.fillRect(0, 0, width, headerH);
    bar.lineStyle(1.5, 0x1e293b, 1);
    bar.lineBetween(0, headerH, width, headerH);

    this.makePillButton(10, 10, isMobile ? 86 : 96, 34, '◀ GARAGE', '#facc15', 0x0f172a, 0xfacc15, () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('GarageScene');
    }, 95, '11px');

    this.add.text(width / 2, headerH / 2, isMobile ? 'PARTS SHOP' : 'PERFORMANCE PARTS SHOP & DEALERSHIP', {
      fontSize: isMobile ? '16px' : '18px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#38bdf8',
    }).setOrigin(0.5).setDepth(95);

    this.moneyText = this.add.text(width - 12, 18, '$0', {
      fontSize: '14px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#facc15',
    }).setOrigin(1, 0.5).setDepth(95);

    this.repText = this.add.text(width - 12, 37, '0 REP', {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8',
    }).setOrigin(1, 0.5).setDepth(95);
  }

  refreshHeaderStats() {
    if (this.moneyText) this.moneyText.setText(`$${save.getMoney().toLocaleString()}`);
    if (this.repText) this.repText.setText(`${save.getReputation()} REP`);
  }

  createTabBar() {
    this.tabContainer = this.add.container(0, 0).setDepth(85);
    this.renderTabBar();
  }

  renderTabBar() {
    this.tabContainer.removeAll(true);
    const { width, headerH, tabH, tabs, isMobile } = this.layout;

    const fullBg = this.add.graphics();
    fullBg.fillStyle(0x060b16, 0.99);
    fullBg.fillRect(0, headerH, width, tabH);
    fullBg.lineStyle(1, 0x1e293b, 1);
    fullBg.lineBetween(0, headerH + tabH, width, headerH + tabH);
    this.tabContainer.add(fullBg);

    const items = [
      { id: 'parts',   label: `PARTS (${this.parts.upgrades.length})`, accent: 0x38bdf8, textColor: '#38bdf8' },
      { id: 'engines', label: `ENGINES (${this.parts.engines.length})`, accent: 0xfacc15, textColor: '#facc15' },
      { id: 'turbos',  label: `TURBOS (${this.parts.turbos.length})`,  accent: 0xc084fc, textColor: '#c084fc' },
      { id: 'cars',    label: `CARS (${this.parts.cars.length})`,      accent: 0x22c55e, textColor: '#22c55e' },
    ];

    const pad = 8;
    const gap = 6;
    const btnW = Math.floor((tabs.w - pad * 2 - gap * (items.length - 1)) / items.length);
    const btnH = tabs.h - 10;
    const btnY = tabs.y + 5;

    items.forEach((item, idx) => {
      const bx = tabs.x + pad + idx * (btnW + gap);
      const isActive = this.activeTab === item.id;
      const g = this.add.graphics();
      g.fillStyle(isActive ? item.accent : 0x0e172c, isActive ? 0.96 : 0.95);
      g.fillRoundedRect(bx, btnY, btnW, btnH, 8);
      if (isActive) {
        g.fillStyle(0xffffff, 0.2);
        g.fillRoundedRect(bx + 3, btnY + 2, btnW - 6, 8, 4);
      } else {
        g.lineStyle(1, 0x1e293b, 1);
        g.strokeRoundedRect(bx, btnY, btnW, btnH, 8);
      }

      const hit = this.add.rectangle(bx + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, btnY + btnH / 2, item.label, {
        fontSize: isMobile ? '10.5px' : '12px',
        fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: isActive ? '#050812' : item.textColor,
      }).setOrigin(0.5);

      hit.on('pointerdown', () => {
        if (this.activeTab === item.id) return;
        if (this.sfx) this.sfx.click();
        this.activeTab = item.id;
        this.renderTabBar();
        this.renderSubTabBar();
        this.renderActiveTabContent(true);
      });

      this.tabContainer.add([g, hit, txt]);
    });
  }

  createSubTabBar() {
    this.subTabContainer = this.add.container(0, 0).setDepth(85);
    this.renderSubTabBar();
  }

  getSubTabOptions(tabId) {
    if (tabId === 'parts') {
      const base = [
        { id: 'all',        label: 'ALL PARTS' },
        { id: 'engine',     label: 'ENGINE' },
        { id: 'drivetrain', label: 'DRIVETRAIN' },
        { id: 'chassis',    label: 'GRIP & NOS' },
      ];
      if (this.subTab.parts?.startsWith('slot:')) {
        const slotKey = this.subTab.parts.slice(5);
        const label = (SLOT_META[slotKey]?.label || slotKey).toUpperCase();
        return [{ id: this.subTab.parts, label: `★ ${label}` }, ...base];
      }
      return base;
    }
    if (tabId === 'engines') {
      return [
        { id: 'shop',      label: 'BUYABLE SHOP' },
        { id: 'crateonly', label: 'CRATE ONLY (15)' },
        { id: 'all',       label: `ALL (${this.parts.engines.length})` },
      ];
    }
    if (tabId === 'turbos') {
      return [{ id: 'all', label: 'ALL TURBOCHARGER KITS (6)' }];
    }
    return [
      { id: 'all',     label: `ALL CARS (${this.parts.cars.length})` },
      { id: 'unowned', label: 'NOT OWNED YET' },
    ];
  }

  renderSubTabBar() {
    this.subTabContainer.removeAll(true);
    const { width, subTabs, isMobile } = this.layout;

    const fullBg = this.add.graphics();
    fullBg.fillStyle(0x091020, 0.99);
    fullBg.fillRect(0, subTabs.y, width, subTabs.h);
    fullBg.lineStyle(1, 0x1e293b, 1);
    fullBg.lineBetween(0, subTabs.y + subTabs.h, width, subTabs.y + subTabs.h);
    this.subTabContainer.add(fullBg);

    const opts = this.getSubTabOptions(this.activeTab);
    const activeSub = this.subTab[this.activeTab] || opts[0].id;
    const pad = 8;
    const gap = 5;
    const btnW = Math.floor((subTabs.w - pad * 2 - gap * (opts.length - 1)) / opts.length);
    const btnH = subTabs.h - 10;
    const btnY = subTabs.y + 5;

    opts.forEach((opt, idx) => {
      const bx = subTabs.x + pad + idx * (btnW + gap);
      const selected = activeSub === opt.id;
      const g = this.add.graphics();
      g.fillStyle(selected ? 0x17294a : 0x0b1222, 1);
      g.fillRoundedRect(bx, btnY, btnW, btnH, 6);
      g.lineStyle(1.5, selected ? 0x38bdf8 : 0x1e293b, 1);
      g.strokeRoundedRect(bx, btnY, btnW, btnH, 6);

      const hit = this.add.rectangle(bx + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, btnY + btnH / 2, opt.label, {
        fontSize: isMobile ? (opts.length >= 5 ? '8.5px' : '9.5px') : '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: selected ? '#ffffff' : '#94a3b8',
      }).setOrigin(0.5);

      hit.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.subTab[this.activeTab] = opt.id;
        this.renderSubTabBar();
        this.renderActiveTabContent(true);
      });

      this.subTabContainer.add([g, hit, txt]);
    });
  }

  createBottomDock() {
    const { width, height, dockH, isMobile } = this.layout;
    const dockTop = height - dockH;
    const bg = this.add.graphics().setDepth(90);
    bg.fillGradientStyle(0x080f20, 0x080f20, 0x040711, 0x040711, 0.99);
    bg.fillRect(0, dockTop, width, dockH);
    bg.lineStyle(1.5, 0x1e293b, 1);
    bg.lineBetween(0, dockTop, width, dockTop);

    const actions = [
      { label: '🔧 GARAGE (INSTALL)', color: '#040711', fill: 0xfacc15, border: 0xfef08a, weight: 1.5, fn: () => { if (this.sfx) this.sfx.click(); this.scene.start('GarageScene'); } },
      { label: '📦 CRATES',           color: '#e9d5ff', fill: 0x3b0764, border: 0xa855f7, weight: 1.0, fn: () => { if (this.sfx) this.sfx.click(); this.scene.start('CrateScene'); } },
      { label: '◀ MENU',              color: '#38bdf8', fill: 0x0f172a, border: 0x334155, weight: 0.9, fn: () => { if (this.sfx) this.sfx.click(); this.scene.start('MenuScene'); } },
    ];

    const pad = 10;
    const gap = 8;
    const totalW = actions.reduce((s, a) => s + a.weight, 0);
    const availW = Math.min(900, width) - pad * 2 - gap * (actions.length - 1);
    let curX = Math.floor((width - Math.min(900, width)) / 2) + pad;
    const btnH = dockH - 16;
    const btnY = dockTop + 8;

    actions.forEach((act) => {
      const bw = Math.floor((availW * act.weight) / totalW);
      this.makePillButton(curX, btnY, bw, btnH, act.label, act.color, act.fill, act.border, act.fn, 95, isMobile ? '11.5px' : '13px');
      curX += bw + gap;
    });
  }

  setupScrollInput() {
    this.input.on('wheel', (pointer, _objs, _dx, dy) => {
      if (!this.isInsideViewport(pointer.x, pointer.y)) return;
      this.setScrollY(this.scrollY + dy * 0.6);
    });
    this.input.on('pointerdown', (pointer) => {
      this.wasDrag = false;
      if (this.isInsideViewport(pointer.x, pointer.y)) {
        this.isPointerDragging = true;
        this.dragStartY = pointer.y;
        this.dragStartScroll = this.scrollY;
      } else {
        this.isPointerDragging = false;
        this.dragStartY = null;
      }
    });
    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown || !this.isPointerDragging || this.dragStartY === null) return;
      const dy = this.dragStartY - pointer.y;
      if (Math.abs(dy) > 10) this.wasDrag = true;
      if (this.wasDrag) this.setScrollY(this.dragStartScroll + dy);
    });
    this.input.on('pointerup', () => {
      this.isPointerDragging = false;
      this.dragStartY = null;
    });
  }

  isInsideViewport(x, y) {
    const vp = this.layout.viewport;
    return x >= vp.x && x <= vp.x + vp.w && y >= vp.y && y <= vp.bottom;
  }

  setScrollY(nextY) {
    this.scrollY = Phaser.Math.Clamp(nextY, 0, this.maxScrollY);
    if (this.scrollContainer) this.scrollContainer.setY(-this.scrollY);
    this.drawScrollbar();
  }

  drawScrollbar() {
    if (!this.scrollbarGfx) return;
    this.scrollbarGfx.clear();
    if (this.maxScrollY <= 4) return;
    const vp = this.layout.viewport;
    const trackX = vp.x + vp.w - 6;
    const trackY = vp.y + 6;
    const trackH = vp.h - 12;
    const thumbH = Math.max(28, Math.round((vp.h / (vp.h + this.maxScrollY)) * trackH));
    const thumbY = trackY + Math.round((this.scrollY / this.maxScrollY) * (trackH - thumbH));
    this.scrollbarGfx.fillStyle(0x1e293b, 0.55);
    this.scrollbarGfx.fillRoundedRect(trackX, trackY, 4, trackH, 2);
    this.scrollbarGfx.fillStyle(0x38bdf8, 0.85);
    this.scrollbarGfx.fillRoundedRect(trackX, thumbY, 4, thumbH, 2);
  }

  bindScrollTap(gameObject, callback) {
    gameObject.setInteractive({ useHandCursor: true });
    gameObject.on('pointerup', (pointer) => {
      if (this.wasDrag) return;
      if (!this.isInsideViewport(pointer.x, pointer.y)) return;
      callback();
    });
    return gameObject;
  }

  formatModifierBadges(upgrade) {
    const m = upgrade?.modifiers || {};
    const badges = [];
    if (m.power) badges.push(`+${Math.round(m.power * 100)}% HP`);
    if (m.torque) badges.push(`+${Math.round(m.torque * 100)}% TQ`);
    if (m.redline) badges.push(Math.abs(m.redline) <= 2 ? `+${Math.round(m.redline * 100)}% RPM` : `+${m.redline} RPM`);
    if (m.traction) badges.push(`+${Math.round(m.traction * 100)}% GRIP`);
    if (m.weight) badges.push(`${m.weight > 0 ? '+' : ''}${m.weight} KG`);
    if (m.gearRatio) badges.push(`${m.gearRatio > 0 ? '+' : ''}${Math.round(m.gearRatio * 100)}% GEARING`);
    if (m.powerMultiplier) badges.push(m.duration ? `${m.powerMultiplier}x NOS (${m.duration}s)` : `${m.powerMultiplier}x BOOST`);
    return badges.length > 0 ? badges.join('  •  ') : 'Performance Part';
  }

  renderActiveTabContent(resetScroll = false) {
    const prevScroll = resetScroll ? 0 : this.scrollY;
    this.scrollContainer.removeAll(true);

    const vp = this.layout.viewport;
    const padX = 12;
    const x = vp.x + padX;
    const w = vp.w - padX * 2 - 6;
    let endY = vp.y + 10;

    if (this.activeTab === 'parts') endY = this.renderPartsShop(x, endY, w);
    else if (this.activeTab === 'engines') endY = this.renderEnginesShop(x, endY, w);
    else if (this.activeTab === 'turbos') endY = this.renderTurbosShop(x, endY, w);
    else if (this.activeTab === 'cars') endY = this.renderCarsShop(x, endY, w);

    const totalH = (endY + 14) - vp.y;
    this.maxScrollY = Math.max(0, totalH - vp.h);
    this.setScrollY(prevScroll);
  }

  // --- STANDALONE PERFORMANCE PARTS (BUY ANY PIECE DIRECTLY — NO SEQUENTIAL LOCK!) ---
  renderPartsShop(x, startY, w) {
    const filter = this.subTab.parts || 'all';
    const ownedIds = save.getOwnedUpgradeIds();
    const money = save.getMoney();
    let y = startY;

    // Storefront Info Banner
    const bannerH = 46;
    const bgB = this.add.graphics();
    bgB.fillGradientStyle(0x0f172a, 0x172554, 0x0b1222, 0x0f172a, 0.96);
    bgB.fillRoundedRect(x, y, w, bannerH, 9);
    bgB.lineStyle(1.2, 0x38bdf8, 0.75);
    bgB.strokeRoundedRect(x, y, w, bannerH, 9);
    this.scrollContainer.add(bgB);

    this.scrollContainer.add(this.add.text(x + 12, y + 15, '🛒 BUY ANY SEPARATE PART DIRECTLY — NO STAGE LOCKING!', {
      fontSize: '10.5px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0, 0.5));
    this.scrollContainer.add(this.add.text(x + 12, y + 32, 'Purchased parts go to your Garage inventory so you can equip or swap anytime.', {
      fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1',
    }).setOrigin(0, 0.5));
    y += bannerH + 10;

    let items = this.parts.upgrades.slice();
    if (filter.startsWith('slot:')) {
      const targetSlot = filter.slice(5);
      items = items.filter((u) => u.slot === targetSlot);
    } else if (filter !== 'all') {
      items = items.filter((u) => SLOT_META[u.slot]?.group === filter);
    }
    items.sort((a, b) => {
      if (a.slot !== b.slot) return a.slot.localeCompare(b.slot);
      return a.price - b.price;
    });

    const cardH = 66;
    const gap = 8;
    const btnW = 110;

    items.forEach((part) => {
      const meta = SLOT_META[part.slot] || { label: part.slot, accent: '#38bdf8' };
      const owned = ownedIds.includes(part.id);
      const canAfford = money >= part.price;

      const g = this.add.graphics();
      g.fillStyle(owned ? 0x091d17 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.2, owned ? 0x22c55e : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      g.fillStyle(Phaser.Display.Color.HexStringToColor(meta.accent).color, 0.92);
      g.fillRoundedRect(x + 2, y + 8, 4, cardH - 16, 2);
      this.scrollContainer.add(g);

      this.scrollContainer.add(this.add.text(x + 14, y + 14, meta.label.toUpperCase(), {
        fontSize: '9.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: meta.accent,
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 14, y + 34, part.name, {
        fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
        wordWrap: { width: w - btnW - 30 },
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 14, y + 52, this.formatModifierBadges(part), {
        fontSize: '9.5px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8',
      }).setOrigin(0, 0.5));

      if (owned) {
        this.addScrollActionButton(x + w - btnW - 10, y + 11, btnW, 44, '✓ OWNED\nGARAGE', '#86efac', 0x14532d, 0x22c55e, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('GarageScene');
        });
      } else {
        const fill = canAfford ? 0x047857 : 0x1e293b;
        const border = canAfford ? 0x22c55e : 0x475569;
        this.addScrollActionButton(x + w - btnW - 10, y + 11, btnW, 44, `BUY\n$${part.price.toLocaleString()}`, canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < part.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${part.price.toLocaleString()} for ${part.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - part.price);
          save.addOwnedUpgrade(part.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Bought ${part.name}! Head to Garage to install.`, '#22c55e');
          this.refreshHeaderStats();
          this.renderActiveTabContent(false);
        });
      }

      y += cardH + gap;
    });

    return y;
  }

  // --- ENGINE BLOCKS SHOP (85 REAL ENGINES, 15 CRATE-EXCLUSIVES) ---
  renderEnginesShop(x, startY, w) {
    const sub = this.subTab.engines || 'shop';
    const ownedEngines = save.getOwnedEngineIds();
    const money = save.getMoney();
    let y = startY;

    let engines = this.parts.engines.slice();
    if (sub === 'shop') engines = engines.filter((e) => !e.crateOnly);
    else if (sub === 'crateonly') engines = engines.filter((e) => e.crateOnly);
    engines.sort((a, b) => a.power - b.power);

    engines.forEach((eng) => {
      const cardH = eng.crateOnly ? 78 : 70;
      const owned = ownedEngines.includes(eng.id);
      const isCrateLocked = Boolean(eng.crateOnly && !owned);
      const canAfford = money >= eng.price;

      const g = this.add.graphics();
      g.fillStyle(owned ? 0x091d17 : (eng.crateOnly ? 0x1a1033 : 0x0c1428), 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.4, owned ? 0x22c55e : (eng.crateOnly ? 0xa855f7 : 0x1e293b), 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      this.scrollContainer.add(g);

      const iconKey = getEngineSpriteKey(eng);
      if (this.textures.exists(iconKey)) {
        this.scrollContainer.add(this.add.image(x + 36, y + cardH / 2, iconKey).setScale(0.46));
      }

      if (eng.crateOnly) {
        this.scrollContainer.add(this.add.text(x + 70, y + 13, owned ? '★ CRATE EXCLUSIVE • OWNED' : '★ CRATE EXCLUSIVE • DROP ONLY', {
          fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
          color: owned ? '#22c55e' : '#facc15',
        }).setOrigin(0, 0.5));
      }

      const typeBadge = eng.type ? `[${eng.type}] ` : '';
      this.scrollContainer.add(this.add.text(x + 70, eng.crateOnly ? y + 32 : y + 21, `${typeBadge}${eng.name}`, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
        wordWrap: { width: w - 196 },
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 70, eng.crateOnly ? y + 57 : y + 48, `${eng.power} HP  •  ${eng.torque} Nm  •  ${eng.redline} RPM`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      if (isCrateLocked) {
        this.addScrollActionButton(x + w - 116, y + 17, 106, 44, '🔒 CRATE\nONLY', '#facc15', 0x3b0764, 0xc084fc, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('CrateScene');
        });
      } else if (owned) {
        this.addScrollActionButton(x + w - 116, y + (eng.crateOnly ? 17 : 13), 106, 44, '✓ OWNED\nGARAGE', '#86efac', 0x14532d, 0x22c55e, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('GarageScene');
        });
      } else {
        const fill = canAfford ? 0x047857 : 0x1e293b;
        const border = canAfford ? 0x22c55e : 0x475569;
        this.addScrollActionButton(x + w - 116, y + 13, 106, 44, `BUY\n$${eng.price.toLocaleString()}`, canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < eng.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${eng.price.toLocaleString()} for ${eng.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - eng.price);
          save.addOwnedEngine(eng.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Bought ${eng.name}! Swap it in Garage.`, '#22c55e');
          this.refreshHeaderStats();
          this.renderActiveTabContent(false);
        });
      }

      y += cardH + 8;
    });

    return y;
  }

  // --- TURBOCHARGER SHOP ---
  renderTurbosShop(x, startY, w) {
    const ownedTurbos = save.getOwnedTurboIds();
    const money = save.getMoney();
    let y = startY;

    (this.parts.turbos || []).forEach((turbo) => {
      const cardH = 70;
      const owned = ownedTurbos.includes(turbo.id);
      const canAfford = money >= turbo.price;

      const g = this.add.graphics();
      g.fillStyle(owned ? 0x091d17 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.4, owned ? 0x22c55e : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      this.scrollContainer.add(g);

      const tKey = getTurboSpriteKey(turbo);
      if (this.textures.exists(tKey)) {
        this.scrollContainer.add(this.add.image(x + 36, y + cardH / 2, tKey).setScale(0.95));
      }

      this.scrollContainer.add(this.add.text(x + 70, y + 22, turbo.name, {
        fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 70, y + 46, `${turbo.powerMultiplier}x BOOST   •   ${turbo.lag}s SPOOL LAG`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#c084fc',
      }).setOrigin(0, 0.5));

      if (owned) {
        this.addScrollActionButton(x + w - 116, y + 13, 106, 44, '✓ OWNED\nGARAGE', '#86efac', 0x14532d, 0x22c55e, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('GarageScene');
        });
      } else {
        const fill = canAfford ? 0x7e22ce : 0x1e293b;
        const border = canAfford ? 0xc084fc : 0x475569;
        this.addScrollActionButton(x + w - 116, y + 13, 106, 44, `BUY\n$${turbo.price.toLocaleString()}`, canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < turbo.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${turbo.price.toLocaleString()} for ${turbo.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - turbo.price);
          save.addOwnedTurbo(turbo.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Bought ${turbo.name}! Equip it in Garage.`, '#c084fc');
          this.refreshHeaderStats();
          this.renderActiveTabContent(false);
        });
      }

      y += cardH + 8;
    });

    return y;
  }

  // --- CAR DEALERSHIP (ALL 25 CARS) ---
  renderCarsShop(x, startY, w) {
    const ownedCars = save.getOwnedCarIds();
    const money = save.getMoney();
    const sub = this.subTab.cars || 'all';
    const cars = sub === 'unowned'
      ? this.parts.cars.filter((c) => !ownedCars.includes(c.id))
      : this.parts.cars;

    let y = startY;
    const cardH = 82;

    cars.forEach((car) => {
      const owned = ownedCars.includes(car.id);
      const defEng = this.parts.engines.find((e) => e.id === car.defaultEngine);
      const canAfford = money >= car.price;

      const g = this.add.graphics();
      g.fillStyle(owned ? 0x091d17 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.4, owned ? 0x22c55e : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      this.scrollContainer.add(g);

      const style = getCarStyleForId(car.id);
      const paint = CAR_PALETTE[(car.id - 1) % CAR_PALETTE.length];
      const texKey = createPixelCarTexture(this, style, paint, 2, '#94a3b8', 'none');
      if (texKey) {
        this.scrollContainer.add(this.add.image(x + 56, y + cardH / 2, texKey).setScale((0.95) / CAR_TEX_MULT));
      }

      this.scrollContainer.add(this.add.text(x + 112, y + 22, car.name, {
        fontSize: '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: owned ? '#22c55e' : '#ffffff',
      }).setOrigin(0, 0.5));

      const specLine = defEng
        ? `${defEng.power} HP STOCK  •  ${car.weight} KG  •  ${car.drivetrain || 'RWD'}`
        : `${car.weight} KG`;
      this.scrollContainer.add(this.add.text(x + 112, y + 44, specLine, {
        fontSize: '9.5px', fontFamily: '"JetBrains Mono", monospace', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 112, y + 63, defEng ? `STOCK: ${defEng.name}` : 'CUSTOM DEALERSHIP BUILD', {
        fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
        wordWrap: { width: w - 235 },
      }).setOrigin(0, 0.5));

      if (owned) {
        this.addScrollActionButton(x + w - 116, y + 19, 106, 44, '✓ OWNED\nGARAGE', '#86efac', 0x14532d, 0x22c55e, () => {
          if (this.sfx) this.sfx.click();
          save.setCurrentCarId(car.id);
          this.scene.start('GarageScene');
        });
      } else {
        const fill = canAfford ? 0x047857 : 0x1e293b;
        const border = canAfford ? 0x22c55e : 0x475569;
        this.addScrollActionButton(x + w - 116, y + 19, 106, 44, `BUY\n$${car.price.toLocaleString()}`, canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < car.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${car.price.toLocaleString()} for ${car.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - car.price);
          save.addOwnedCar(car.id);
          if (car.defaultEngine) {
            save.addOwnedEngine(car.defaultEngine);
            save.setInstalledEngineForCar(car.id, car.defaultEngine);
          }
          save.setEngineHealth(car.id, 100);
          save.setCurrentCarId(car.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Purchased ${car.name}! Ready in your Garage!`, '#22c55e');
          this.refreshHeaderStats();
          this.renderActiveTabContent(false);
        });
      }

      y += cardH + 8;
    });

    return y;
  }

  makePillButton(x, y, w, h, label, textColor, fillColor, borderColor, onClick, depth = 95, fontSize = '12px') {
    const container = this.add.container(x, y).setDepth(depth);
    const g = this.add.graphics();
    const draw = (pressed) => {
      g.clear();
      g.fillStyle(0x02040a, 0.55);
      g.fillRoundedRect(0, pressed ? 1 : 3, w, h, 9);
      g.fillStyle(fillColor, 0.96);
      g.fillRoundedRect(0, 0, w, h, 9);
      g.fillStyle(0xffffff, pressed ? 0.16 : 0.1);
      g.fillRoundedRect(3, 2, w - 6, Math.max(7, Math.floor(h * 0.28)), 5);
      g.lineStyle(1.5, borderColor, 0.95);
      g.strokeRoundedRect(0, 0, w, h, 9);
    };
    draw(false);

    const hit = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    const txt = this.add.text(w / 2, h / 2, label, {
      fontSize, fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: textColor, align: 'center',
    }).setOrigin(0.5);

    hit.on('pointerdown', () => draw(true));
    hit.on('pointerup', () => { draw(false); onClick(); });
    hit.on('pointerout', () => draw(false));

    container.add([g, hit, txt]);
    return container;
  }

  addScrollActionButton(x, y, w, h, label, textColor, fillColor, borderColor, onTap) {
    const g = this.add.graphics();
    g.fillStyle(fillColor, 0.96);
    g.fillRoundedRect(x, y, w, h, 8);
    g.fillStyle(0xffffff, 0.1);
    g.fillRoundedRect(x + 3, y + 2, w - 6, Math.max(6, Math.floor(h * 0.28)), 4);
    g.lineStyle(1.4, borderColor, 0.95);
    g.strokeRoundedRect(x, y, w, h, 8);

    const hit = this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0);
    this.bindScrollTap(hit, onTap);
    hit.on('pointerover', () => g.setAlpha(0.84));
    hit.on('pointerout', () => g.setAlpha(1));

    const txt = this.add.text(x + w / 2, y + h / 2, label, {
      fontSize: label.includes('\n') ? '10.5px' : '11.5px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: textColor, align: 'center', lineSpacing: 1,
    }).setOrigin(0.5);

    this.scrollContainer.add([g, hit, txt]);
    return hit;
  }

  showNotification(text, color = '#22c55e') {
    if (this.notifTimer) { this.notifTimer.remove(); this.notifTimer = null; }
    if (this.notifContainer) { this.notifContainer.destroy(true); this.notifContainer = null; }
    const { width } = this.cameras.main;
    const toast = this.add.container(width / 2, 68).setDepth(500);
    this.notifContainer = toast;

    const txt = this.add.text(0, 0, text, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color,
    }).setOrigin(0.5);

    const bw = Math.min(width - 24, Math.max(180, txt.width + 28));
    const bh = 32;
    const bg = this.add.graphics();
    bg.fillStyle(0x040711, 0.96);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    bg.lineStyle(1.5, Phaser.Display.Color.HexStringToColor(color).color, 0.9);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);

    toast.add([bg, txt]);
    toast.setAlpha(0);
    this.tweens.add({ targets: toast, alpha: 1, y: 74, duration: 140, ease: 'Cubic.easeOut' });

    this.notifTimer = this.time.delayedCall(2200, () => {
      if (!this.notifContainer) return;
      this.tweens.add({
        targets: this.notifContainer, alpha: 0, duration: 200,
        onComplete: () => {
          if (this.notifContainer) { this.notifContainer.destroy(true); this.notifContainer = null; }
        },
      });
    });
  }
}
