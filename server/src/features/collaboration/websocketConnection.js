import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import {
  MESSAGE_SYNC,
  MESSAGE_AWARENESS,
  MESSAGE_QUERY_AWARENESS,
  PING_INTERVAL_MS
} from './constants.js';
import { sendBinary, roomManager } from './roomManager.js';

/**
 * Configure and register an active WebSocket connection within a collaborative room.
 */
export function setupConnection(conn, req, room, authContext = null, manager = roomManager) {
  // CRDT Wire Protocol Invariant: enforce binary arraybuffer
  conn.binaryType = 'arraybuffer';
  conn.isAlive = true;
  conn.auth = authContext;

  // Track controlled client IDs for clean awareness teardown
  const controlledIds = new Set();
  room.conns.set(conn, controlledIds);

  // Heartbeat pong listener
  conn.on('pong', () => {
    conn.isAlive = true;
  });

  // Step 1: Send server's SyncStep1 (state vector) to client
  const syncStep1Encoder = encoding.createEncoder();
  encoding.writeVarUint(syncStep1Encoder, MESSAGE_SYNC);
  syncProtocol.writeSyncStep1(syncStep1Encoder, room.doc);
  sendBinary(conn, encoding.toUint8Array(syncStep1Encoder));

  // Step 2: Send current awareness states to newly connected client
  const awarenessStates = room.awareness.getStates();
  if (awarenessStates.size > 0) {
    const awarenessEncoder = encoding.createEncoder();
    encoding.writeVarUint(awarenessEncoder, MESSAGE_AWARENESS);
    encoding.writeVarUint8Array(
      awarenessEncoder,
      awarenessProtocol.encodeAwarenessUpdate(
        room.awareness,
        Array.from(awarenessStates.keys())
      )
    );
    sendBinary(conn, encoding.toUint8Array(awarenessEncoder));
  }

  // Handle incoming binary messages from peer
  conn.on('message', (message) => {
    try {
      const data = new Uint8Array(message);
      const decoder = decoding.createDecoder(data);
      const messageType = decoding.readVarUint(decoder);

      switch (messageType) {
        case MESSAGE_SYNC: {
          // Enforce read-only protection for VIEWER role at the binary protocol boundary
          if (authContext?.role === 'VIEWER') {
            const peekDecoder = decoding.createDecoder(data);
            decoding.readVarUint(peekDecoder); // skip MESSAGE_SYNC
            const syncSubType = decoding.readVarUint(peekDecoder);
            if (
              syncSubType === syncProtocol.messageYjsSyncStep2 ||
              syncSubType === syncProtocol.messageYjsUpdate
            ) {
              break;
            }
          }

          const encoder = encoding.createEncoder();
          encoding.writeVarUint(encoder, MESSAGE_SYNC);
          syncProtocol.readSyncMessage(decoder, encoder, room.doc, conn);

          // If readSyncMessage wrote a response (SyncStep2 reply), transmit back
          if (encoding.length(encoder) > 1) {
            sendBinary(conn, encoding.toUint8Array(encoder));
          }
          break;
        }

        case MESSAGE_AWARENESS: {
          const rawUpdate = decoding.readVarUint8Array(decoder);
          
          // Track client IDs associated with this connection for cleanup on disconnect
          try {
            const updateDecoder = decoding.createDecoder(rawUpdate);
            const clientsLength = decoding.readVarUint(updateDecoder);
            for (let i = 0; i < clientsLength; i++) {
              const clientId = decoding.readVarUint(updateDecoder);
              controlledIds.add(clientId);
              decoding.readVarUint(updateDecoder); // skip clock
              decoding.readVarString(updateDecoder); // skip state string
            }
          } catch (e) {
            // Non-critical decoding error for id tracking
          }

          awarenessProtocol.applyAwarenessUpdate(room.awareness, rawUpdate, conn);
          break;
        }

        case MESSAGE_QUERY_AWARENESS: {
          const states = room.awareness.getStates();
          if (states.size > 0) {
            const encoder = encoding.createEncoder();
            encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
            encoding.writeVarUint8Array(
              encoder,
              awarenessProtocol.encodeAwarenessUpdate(
                room.awareness,
                Array.from(states.keys())
              )
            );
            sendBinary(conn, encoding.toUint8Array(encoder));
          }
          break;
        }

        default:
          console.warn(`[Connection] Unknown binary message type: ${messageType}`);
      }
    } catch (err) {
      console.error(`[Connection] Error handling message in room "${room.name}":`, err);
    }
  });

  // Handle connection closure
  const cleanup = () => {
    clearInterval(pingInterval);
    manager.removeConnection(room, conn);
  };

  conn.on('close', cleanup);
  conn.on('error', (err) => {
    console.error(`[Connection] Socket error in room "${room.name}":`, err.message);
    cleanup();
  });

  // Periodic heartbeat to terminate unresponsive connections
  const pingInterval = setInterval(() => {
    if (!conn.isAlive) {
      clearInterval(pingInterval);
      conn.terminate();
      return;
    }
    conn.isAlive = false;
    try {
      conn.ping();
    } catch (err) {
      clearInterval(pingInterval);
      conn.terminate();
    }
  }, PING_INTERVAL_MS);
}

