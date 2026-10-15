// network.js - Online multiplayer client framework (WebSocket)
// Provides connection, room joining, and player state sync.
// Gracefully degrades when no WebSocket server is available (offline mode).

const WS_URL = 'wss://localhost:8081'; // configurable; set to your dedicated server

export class NetworkClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.playerId = null;
    this.roomId = null;
    this.onMessage = null;
    this.onConnect = null;
    this.onDisconnect = null;
    this.onRoomJoined = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect() {
    if (typeof WebSocket === 'undefined') {
      console.warn('WebSocket not supported in this browser');
      return false;
    }
    try {
      this.ws = new WebSocket(WS_URL);
      this.ws.binaryType = 'arraybuffer';
      this.ws.onopen = () => {
        this.connected = true;
        this.reconnectAttempts = 0;
        if (this.onConnect) this.onConnect();
      };
      this.ws.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch (e) {
          data = event.data;
        }
        if (this.onMessage) this.onMessage(data);
      };
      this.ws.onclose = () => {
        this.connected = false;
        if (this.onDisconnect) this.onDisconnect();
        this.attemptReconnect();
      };
      this.ws.onerror = (err) => {
        console.error('WebSocket error', err);
      };
      return true;
    } catch (e) {
      console.error('Failed to create WebSocket', e);
      return false;
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) return;
    this.reconnectAttempts++;
    setTimeout(() => {
      console.log(`Reconnect attempt ${this.reconnectAttempts}`);
      this.connect();
    }, 2000 * this.reconnectAttempts);
  }

  send(data) {
    if (this.ws && this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  joinRoom(playerName, carId, callback) {
    this.roomId = null;
    this.send({ type: 'join_room', player_name: playerName, car_id: carId });
    this.onRoomJoined = callback;
  }

  leaveRoom() {
    this.send({ type: 'leave_room' });
    this.roomId = null;
  }

  sendPlayerState(state) {
    if (!this.roomId) return;
    this.send({ type: 'player_state', room_id: this.roomId, state });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }
}

// Helper: check if online multiplayer is available
export function isMultiplayerAvailable() {
  return typeof WebSocket !== 'undefined';
}