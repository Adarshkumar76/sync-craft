import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import { MESSAGE_SYNC, MESSAGE_AWARENESS } from './constants.js';

/**
 * Encapsulates an active collaborative room instance.
 */
export class Room {
  constructor(name) {
    if (!name || typeof name !== 'string') {
      throw new Error('Room name must be a non-empty string');
    }
    this.name = name;
    this.doc = new Y.Doc();
    this.awareness = new awarenessProtocol.Awareness(this.doc);
    this.conns = new Map(); // ws -> Set<number> (controlled client IDs)
    this.isHydrated = false;
    this.hydrationPromise = null;

    // Broadcast incremental binary document updates to all connected peers in this room
    this.doc.on('update', (update, origin) => {
      this.broadcastUpdate(update, origin);
    });

    // Broadcast awareness updates to all connected peers in this room
    this.awareness.on('update', ({ added, updated, removed }, origin) => {
      const changedClients = added.concat(updated, removed);
      if (changedClients.length === 0) return;

      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(this.awareness, changedClients)
      );
      const message = encoding.toUint8Array(encoder);

      for (const [conn] of this.conns) {
        if (conn !== origin && conn.readyState === 1 /* WebSocket.OPEN */) {
          sendBinary(conn, message);
        }
      }
    });
  }

  /**
   * Broadcast an incremental binary Yjs update to peers.
   */
  broadcastUpdate(update, origin) {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);

    for (const [conn] of this.conns) {
      if (conn !== origin && conn.readyState === 1 /* WebSocket.OPEN */) {
        sendBinary(conn, message);
      }
    }
  }

  /**
   * Get active connection count.
   */
  getConnectionCount() {
    return this.conns.size;
  }

  /**
   * Destroy the room and release all listeners and CRDT memory.
   */
  destroy() {
    this.awareness.destroy();
    this.doc.destroy();
    this.conns.clear();
  }
}

/**
 * Safely send a binary Uint8Array payload over WebSocket.
 */
export function sendBinary(conn, message) {
  if (conn.readyState !== 1 /* WebSocket.OPEN */) {
    return;
  }
  try {
    conn.send(message, { binary: true });
  } catch (err) {
    console.error(`[WebSocket] Error sending binary message:`, err.message);
  }
}

/**
 * Manages active collaborative rooms across the server instance.
 */
export class RoomManager {
  constructor({ onRoomEmpty } = {}) {
    this.rooms = new Map();
    this.onRoomEmpty = typeof onRoomEmpty === 'function' ? onRoomEmpty : null;
  }

  /**
   * Register a callback invoked when a room's active connection count drops to zero.
   */
  setOnRoomEmpty(handler) {
    this.onRoomEmpty = typeof handler === 'function' ? handler : null;
  }

  /**
   * Get an existing room or initialize a new room instance.
   */
  getOrCreateRoom(roomName) {
    if (!roomName || typeof roomName !== 'string') {
      throw new Error('Valid roomName string is required');
    }
    let room = this.rooms.get(roomName);
    if (!room) {
      room = new Room(roomName);
      this.rooms.set(roomName, room);
    }
    return room;
  }

  /**
   * Retrieve a room by name if it exists.
   */
  getRoom(roomName) {
    return this.rooms.get(roomName) || null;
  }

  /**
   * Check if a room exists.
   */
  hasRoom(roomName) {
    return this.rooms.has(roomName);
  }

  /**
   * Remove a connection from a room and clean up awareness state.
   */
  removeConnection(room, conn) {
    if (!room || !room.conns.has(conn)) {
      return;
    }

    const controlledIds = room.conns.get(conn);
    room.conns.delete(conn);

    if (controlledIds && controlledIds.size > 0) {
      awarenessProtocol.removeAwarenessStates(
        room.awareness,
        Array.from(controlledIds),
        null
      );
    }

    if (room.conns.size === 0 && this.onRoomEmpty) {
      Promise.resolve(this.onRoomEmpty(room)).catch((err) => {
        console.error(`[RoomManager] Error in onRoomEmpty hook for "${room.name}":`, err);
      });
    }
  }

  /**
   * Destroy and unregister a room.
   */
  deleteRoom(roomName) {
    const room = this.rooms.get(roomName);
    if (room) {
      room.destroy();
      this.rooms.delete(roomName);
      return true;
    }
    return false;
  }

  /**
   * Clear all rooms (primarily for test teardown).
   */
  clear() {
    for (const [, room] of this.rooms) {
      room.destroy();
    }
    this.rooms.clear();
  }

  /**
   * Diagnostic statistics for all rooms.
   */
  getStats() {
    const stats = [];
    for (const [name, room] of this.rooms) {
      stats.push({
        room: name,
        connections: room.conns.size,
        awarenessClients: room.awareness.getStates().size
      });
    }
    return stats;
  }
}

export const roomManager = new RoomManager();

