import assert from 'node:assert/strict';
import { RoomManager, Room } from '../../src/features/collaboration/roomManager.js';
import { createMockWebSocketPair } from './mockWebSocket.js';

export async function runRoomManagerTests() {
  console.log(`[Suite] Running tests: features/collaboration/roomManager.test.js`);

  // Test 1: RoomManager rejects invalid room names
  {
    const manager = new RoomManager();
    assert.throws(() => manager.getOrCreateRoom(''), /Valid roomName string is required/);
    assert.throws(() => manager.getOrCreateRoom(null), /Valid roomName string is required/);
    assert.throws(() => manager.getOrCreateRoom(undefined), /Valid roomName string is required/);
    console.log(`  ✔ rejects invalid room names strictly`);
  }

  // Test 2: Singleton per room name
  {
    const manager = new RoomManager();
    const roomA1 = manager.getOrCreateRoom('project-alpha');
    const roomA2 = manager.getOrCreateRoom('project-alpha');
    assert.equal(roomA1, roomA2, 'Subsequent getOrCreateRoom calls must return identical room instance');
    assert.equal(manager.hasRoom('project-alpha'), true);
    console.log(`  ✔ returns identical room instance for same room name`);
  }

  // Test 3: Complete isolation between separate rooms
  {
    const manager = new RoomManager();
    const roomA = manager.getOrCreateRoom('room-a');
    const roomB = manager.getOrCreateRoom('room-b');

    assert.notEqual(roomA, roomB, 'Different room names must produce isolated room instances');
    assert.notEqual(roomA.doc, roomB.doc, 'Different rooms must have isolated Y.Doc instances');

    roomA.doc.getText('monaco').insert(0, 'Code for room A');
    roomB.doc.getText('monaco').insert(0, 'Code for room B');

    assert.equal(roomA.doc.getText('monaco').toString(), 'Code for room A');
    assert.equal(roomB.doc.getText('monaco').toString(), 'Code for room B');
    console.log(`  ✔ isolates document state strictly between distinct rooms`);
  }

  // Test 4: Tracks and reports connection counts accurately
  {
    const manager = new RoomManager();
    const room = manager.getOrCreateRoom('project-beta');
    const pair1 = createMockWebSocketPair();
    const pair2 = createMockWebSocketPair();

    room.conns.set(pair1.serverSide, new Set([101]));
    assert.equal(room.getConnectionCount(), 1);

    room.conns.set(pair2.serverSide, new Set([102]));
    assert.equal(room.getConnectionCount(), 2);

    manager.removeConnection(room, pair1.serverSide);
    assert.equal(room.getConnectionCount(), 1);

    manager.removeConnection(room, pair2.serverSide);
    assert.equal(room.getConnectionCount(), 0);
    console.log(`  ✔ tracks connection additions and removals strictly`);
  }

  // Test 5: Clean deletion and memory teardown
  {
    const manager = new RoomManager();
    const room = manager.getOrCreateRoom('project-gamma');
    assert.equal(manager.hasRoom('project-gamma'), true);

    const deleted = manager.deleteRoom('project-gamma');
    assert.equal(deleted, true);
    assert.equal(manager.hasRoom('project-gamma'), false);
    assert.equal(manager.getRoom('project-gamma'), null);
    console.log(`  ✔ cleans up and tears down rooms without leaving stale references`);
  }

  console.log(`✔ All RoomManager tests passed!\n`);
}

