import assert from 'node:assert/strict';
import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { setupConnection } from '../../src/features/collaboration/websocketConnection.js';
import { MESSAGE_AWARENESS } from '../../src/features/collaboration/constants.js';
import { createMockWebSocketPair } from './mockWebSocket.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function createAwarenessPeer(manager, roomName, clientId, clientName) {
  const room = manager.getOrCreateRoom(roomName);
  const pair = createMockWebSocketPair();
  const doc = new Y.Doc();
  doc.clientID = clientId;
  const awareness = new awarenessProtocol.Awareness(doc);

  setupConnection(pair.serverSide, { headers: {} }, room);

  pair.clientSide.on('message', (data) => {
    try {
      const bytes = new Uint8Array(data);
      const decoder = decoding.createDecoder(bytes);
      const messageType = decoding.readVarUint(decoder);

      if (messageType === MESSAGE_AWARENESS) {
        const rawAwareness = decoding.readVarUint8Array(decoder);
        awarenessProtocol.applyAwarenessUpdate(awareness, rawAwareness, pair.clientSide);
      }
    } catch (err) {
      console.error(`[${clientName}] Awareness error:`, err);
    }
  });

  awareness.on('update', ({ added, updated, removed }, origin) => {
    if (origin !== pair.clientSide && pair.clientSide.readyState === 1) {
      const changedClients = added.concat(updated, removed);
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
      );
      pair.clientSide.send(encoding.toUint8Array(encoder));
    }
  });

  return { doc, awareness, pair, room, name: clientName, clientId };
}

export async function runAwarenessTests() {
  console.log(`[Suite] Running tests: features/collaboration/awareness.test.js`);

  // Test 1: Cursor and presence broadcast to peers
  {
    const manager = new RoomManager();
    const peerA = createAwarenessPeer(manager, 'aware-room-1', 501, 'Adarsh');
    const peerB = createAwarenessPeer(manager, 'aware-room-1', 502, 'Riya');
    await sleep(40);

    // Peer A sets cursor and user profile
    peerA.awareness.setLocalState({
      user: { name: 'Adarsh', role: 'OWNER' },
      cursor: { line: 12, ch: 4 }
    });

    await sleep(60);

    const statesOnB = peerB.awareness.getStates();
    assert.ok(statesOnB.has(501), 'Peer B must observe Peer A client ID in awareness table');

    const stateA = statesOnB.get(501);
    assert.deepEqual(
      stateA.user,
      { name: 'Adarsh', role: 'OWNER' },
      'User metadata must match Peer A broadcast exactly'
    );
    assert.deepEqual(
      stateA.cursor,
      { line: 12, ch: 4 },
      'Cursor position must match Peer A broadcast exactly'
    );

    peerA.pair.clientSide.close();
    peerB.pair.clientSide.close();
    console.log(`  ✔ cursor and user presence propagate to peer with exact equality`);
  }

  // Test 2: Dynamic cursor updates track in real time
  {
    const manager = new RoomManager();
    const peerA = createAwarenessPeer(manager, 'aware-room-2', 601, 'Adarsh');
    const peerB = createAwarenessPeer(manager, 'aware-room-2', 602, 'Riya');
    await sleep(40);

    peerA.awareness.setLocalStateField('cursor', { line: 1, ch: 0 });
    await sleep(40);
    assert.equal(peerB.awareness.getStates().get(601).cursor.line, 1);

    peerA.awareness.setLocalStateField('cursor', { line: 42, ch: 18 });
    await sleep(40);
    assert.equal(peerB.awareness.getStates().get(601).cursor.line, 42);
    assert.equal(peerB.awareness.getStates().get(601).cursor.ch, 18);

    peerA.pair.clientSide.close();
    peerB.pair.clientSide.close();
    console.log(`  ✔ dynamic cursor movement updates track with zero lag`);
  }

  // Test 3: Disconnect immediately clears awareness state without phantom cursors
  {
    const manager = new RoomManager();
    const peerA = createAwarenessPeer(manager, 'aware-room-3', 701, 'Adarsh');
    const peerB = createAwarenessPeer(manager, 'aware-room-3', 702, 'Riya');
    await sleep(40);

    peerA.awareness.setLocalState({
      user: { name: 'Adarsh' },
      cursor: { line: 5, ch: 5 }
    });
    await sleep(40);
    assert.ok(peerB.awareness.getStates().has(701), 'Peer B should see Peer A before disconnect');

    // Peer A abruptly closes connection
    peerA.pair.clientSide.close();
    await sleep(50);

    const remainingStates = peerB.awareness.getStates();
    assert.equal(
      remainingStates.has(701),
      false,
      'Disconnected client ID must be removed from peer awareness table'
    );
    assert.equal(
      peerA.room.awareness.getStates().has(701),
      false,
      'Disconnected client ID must be removed from server room awareness'
    );

    peerB.pair.clientSide.close();
    console.log(`  ✔ client disconnect cleanly removes awareness without phantom cursors`);
  }

  console.log(`✔ All Awareness tests passed!\n`);
}

