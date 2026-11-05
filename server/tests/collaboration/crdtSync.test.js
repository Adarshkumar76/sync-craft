import assert from 'node:assert/strict';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { setupConnection } from '../../src/features/collaboration/websocketConnection.js';
import { MESSAGE_SYNC } from '../../src/features/collaboration/constants.js';
import { createMockWebSocketPair } from './mockWebSocket.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Creates a test peer connected to the RoomManager via mock socket.
 */
function createTestPeer(manager, roomName, clientId, clientName) {
  const room = manager.getOrCreateRoom(roomName);
  const pair = createMockWebSocketPair();
  const doc = new Y.Doc();
  doc.clientID = clientId;
  const yText = doc.getText('monaco');

  setupConnection(pair.serverSide, { headers: {} }, room);

  // Send client's initial SyncStep1
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MESSAGE_SYNC);
  syncProtocol.writeSyncStep1(encoder, doc);
  pair.clientSide.send(encoding.toUint8Array(encoder));

  // Handle messages from server
  pair.clientSide.on('message', (data) => {
    try {
      const bytes = new Uint8Array(data);
      const decoder = decoding.createDecoder(bytes);
      const messageType = decoding.readVarUint(decoder);

      if (messageType === MESSAGE_SYNC) {
        const replyEncoder = encoding.createEncoder();
        encoding.writeVarUint(replyEncoder, MESSAGE_SYNC);
        syncProtocol.readSyncMessage(decoder, replyEncoder, doc, pair.clientSide);

        if (encoding.length(replyEncoder) > 1) {
          pair.clientSide.send(encoding.toUint8Array(replyEncoder));
        }
      }
    } catch (err) {
      console.error(`[${clientName}] Sync error:`, err);
    }
  });

  // Local mutations broadcast to server
  doc.on('update', (update, origin) => {
    if (origin !== pair.clientSide && pair.clientSide.readyState === 1) {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_SYNC);
      syncProtocol.writeUpdate(encoder, update);
      pair.clientSide.send(encoding.toUint8Array(encoder));
    }
  });

  return { doc, yText, pair, room, name: clientName };
}

export async function runCrdtSyncTests() {
  console.log(`[Suite] Running tests: features/collaboration/crdtSync.test.js`);

  // Test 1: Single peer edit propagates to late-joining peer
  {
    const manager = new RoomManager();
    const peer1 = createTestPeer(manager, 'sync-room-1', 1, 'Peer1');
    peer1.yText.insert(0, 'const initialConfig = { port: 3000 };');
    await sleep(40);

    const peer2 = createTestPeer(manager, 'sync-room-1', 2, 'Peer2');
    await sleep(60);

    assert.equal(
      peer2.yText.toString(),
      'const initialConfig = { port: 3000 };',
      'Late joining peer must receive full historical document state'
    );
    assert.equal(
      peer1.room.doc.getText('monaco').toString(),
      peer2.yText.toString(),
      'Server document must strictly match peer documents'
    );
    peer1.pair.clientSide.close();
    peer2.pair.clientSide.close();
    console.log(`  ✔ late-joining peer receives full document state strictly`);
  }

  // Test 2: Concurrent interleaved edits converge deterministically
  {
    const manager = new RoomManager();
    const peerA = createTestPeer(manager, 'sync-room-2', 10, 'PeerA');
    const peerB = createTestPeer(manager, 'sync-room-2', 20, 'PeerB');
    await sleep(40);

    peerA.yText.insert(0, 'function compute() {\n  return 1;\n}');
    await sleep(40);

    // Both peers type at the exact same logical step concurrently
    peerA.yText.insert(0, '// Header comment\n');
    peerB.yText.insert(peerB.yText.length, '\n// Footer note');

    await sleep(60);

    const textA = peerA.yText.toString();
    const textB = peerB.yText.toString();
    const textServer = peerA.room.doc.getText('monaco').toString();

    assert.equal(textA, textB, 'Concurrent peer edits must converge to identical string');
    assert.equal(textA, textServer, 'Server document must match converged peer strings');
    assert.ok(textA.includes('// Header comment'), 'Buffer must contain Peer A insert');
    assert.ok(textA.includes('// Footer note'), 'Buffer must contain Peer B insert');

    peerA.pair.clientSide.close();
    peerB.pair.clientSide.close();
    console.log(`  ✔ concurrent interleaved edits converge deterministically without data loss`);
  }

  // Test 3: Deletion operations and tombstones converge strictly
  {
    const manager = new RoomManager();
    const peerA = createTestPeer(manager, 'sync-room-3', 101, 'PeerA');
    const peerB = createTestPeer(manager, 'sync-room-3', 102, 'PeerB');
    await sleep(40);

    peerA.yText.insert(0, 'let debug = true; // remove in production');
    await sleep(40);

    // Peer B deletes the comment
    const commentIndex = peerB.yText.toString().indexOf(' // remove in production');
    peerB.yText.delete(commentIndex, ' // remove in production'.length);

    await sleep(50);

    assert.equal(peerA.yText.toString(), 'let debug = true;');
    assert.equal(peerB.yText.toString(), 'let debug = true;');
    assert.equal(peerA.room.doc.getText('monaco').toString(), 'let debug = true;');

    peerA.pair.clientSide.close();
    peerB.pair.clientSide.close();
    console.log(`  ✔ text deletion and tombstones converge cleanly across all peers`);
  }

  // Test 4: Three-peer concurrent editing
  {
    const manager = new RoomManager();
    const p1 = createTestPeer(manager, 'sync-room-4', 1, 'P1');
    const p2 = createTestPeer(manager, 'sync-room-4', 2, 'P2');
    const p3 = createTestPeer(manager, 'sync-room-4', 3, 'P3');
    await sleep(40);

    p1.yText.insert(0, 'Line 1\n');
    p2.yText.insert(0, 'Line 2\n');
    p3.yText.insert(0, 'Line 3\n');

    await sleep(80);

    const s1 = p1.yText.toString();
    const s2 = p2.yText.toString();
    const s3 = p3.yText.toString();
    const sServer = p1.room.doc.getText('monaco').toString();

    assert.equal(s1, s2, 'Peer 1 and Peer 2 must match');
    assert.equal(s2, s3, 'Peer 2 and Peer 3 must match');
    assert.equal(s3, sServer, 'Peer 3 and Server must match');

    p1.pair.clientSide.close();
    p2.pair.clientSide.close();
    p3.pair.clientSide.close();
    console.log(`  ✔ three-way concurrent editing converges strictly`);
  }

  console.log(`✔ All CRDT Sync tests passed!\n`);
}

