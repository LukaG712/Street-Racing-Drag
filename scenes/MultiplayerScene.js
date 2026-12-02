// MultiplayerScene.js
// Online multiplayer lobby using WebSocket client (network.js).
// Connects to a dedicated server, lists rooms, and allows joining/creating.
// Falls back gracefully to offline mode if no server is available.

import * as save from '../save.js';
import { NetworkClient, isMultiplayerAvailable } from '../network.js';

export default class MultiplayerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MultiplayerScene' });
  }

  create() {
    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    bg.fillStyle(0x090d16, 0.88);
    bg.fillRect(0, 0, width, 48);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 48, width, 48);

    const backBtn = this.add.text(70, 24, '◀ MENU', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.add.text(cx, 24, 'ONLINE MULTIPLAYER', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);

    // Check WebSocket availability
    if (!isMultiplayerAvailable()) {
      this.add.text(cx, height / 2 - 40, 'WebSocket not supported', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#ef4444'
      }).setOrigin(0.5);
      this.add.text(cx, height / 2 + 10, 'Use a modern browser', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(0.5);
      return;
    }

    // Connection status
    this.statusText = this.add.text(cx, 70, 'Connecting...', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5);

    // Room list
    this.add.text(cx, 110, 'ACTIVE LOBBIES', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8'
    }).setOrigin(0.5);

    this.roomList = this.add.container(0, 0);
    this.add.existing(this.roomList);

    // Network client
    this.network = new NetworkClient();
    this.network.onConnect = () => {
      this.statusText.setText('Connected to server');
      this.statusText.setColor('#22c55e');
      this.refreshRoomList();
    };
    this.network.onDisconnect = () => {
      this.statusText.setText('Disconnected');
      this.statusText.setColor('#ef4444');
    };
    this.network.onMessage = (data) => {
      if (data.type === 'room_list') {
        this.renderRoomList(data.rooms);
      } else if (data.type === 'joined_room') {
        this.statusText.setText(`Joined room: ${data.room_id}`);
        this.statusText.setColor('#22c55e');
        // Transition to race with multiplayer flag
        this.registry.set('raceMode', 'quartermile');
        this.registry.set('isSecretVaultRace', false);
        this.registry.set('isTournamentRace', false);
        this.registry.set('pinkSlipBossId', null);
        this.registry.set('raceWager', 0);
        this.registry.set('multiplayer', true);
        this.registry.set('multiplayerRoom', data.room_id);
        this.registry.set('multiplayerOpponent', data.opponent || 'Remote Player');
        this.scene.start('RaceScene');
      } else if (data.type === 'error') {
        this.statusText.setText(data.message);
        this.statusText.setColor('#ef4444');
      }
    };
    this.network.connect();

    // Create Room button
    const createBtn = this.add.text(cx, height - 110, 'CREATE LOBBY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 16, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    createBtn.on('pointerdown', () => {
      const playerName = 'Player_' + Math.floor(Math.random() * 10000);
      const carId = save.getCurrentCarId();
      this.network.send({ type: 'create_room', player_name: playerName, car_id: carId });
    });

    // Join Room button (placeholder - needs room selection)
    const joinBtn = this.add.text(cx, height - 60, 'JOIN SELECTED LOBBY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#38bdf8', padding: { x: 16, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    joinBtn.on('pointerdown', () => {
      const playerName = 'Player_' + Math.floor(Math.random() * 10000);
      const carId = save.getCurrentCarId();
      this.network.joinRoom(playerName, carId, (data) => {
        // Callback when joined
      });
    });

    // Offline fallback notice
    this.add.text(cx, height - 20, 'No server running? Host one at ' + 'wss://your-server:8081', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
    }).setOrigin(0.5);
  }

  refreshRoomList() {
    if (this.network && this.network.connected) {
      this.network.send({ type: 'list_rooms' });
    }
  }

  renderRoomList(rooms) {
    this.roomList.removeAll(true);
    if (!rooms || rooms.length === 0) {
      this.add.text(0, 0, 'No active lobbies', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
      }).setOrigin(0.5);
      this.roomList.setPosition(this.cameras.main.width / 2, 150);
      return;
    }
    rooms.forEach((room, idx) => {
      const y = idx * 30;
      const bg = this.add.rectangle(0, y, 400, 24, 0x0f172a).setOrigin(0.5);
      bg.setStrokeStyle(1, 0x334155);
      this.roomList.add(bg);
      const txt = this.add.text(-180, y, `${room.name} (${room.player_count}/${room.max_players})`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0'
      }).setOrigin(0, 0.5);
      this.roomList.add(txt);
      const btn = this.add.text(180, y, 'JOIN', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#22c55e'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        const playerName = 'Player_' + Math.floor(Math.random() * 10000);
        const carId = save.getCurrentCarId();
        this.network.send({ type: 'join_room', room_id: room.id, player_name: playerName, car_id: carId });
      });
      this.roomList.add(btn);
    });
    this.roomList.setPosition(this.cameras.main.width / 2, 150);
  }
}