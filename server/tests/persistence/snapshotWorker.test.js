import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import WebSocket from 'ws';
import { createServerApp } from '../../src/app.js';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { setupConnection } from '../../src/features/collaboration/websocketConnection.js';
import { MESSAGE_SYNC } from '../../src/features/collaboration/constants.js';
import { SnapshotWorker } from '../../src/features/persistence/index.js';
import { createMockWebSocketPair } from '../collaboration/mockWebSocket.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';
import { hashPassword, signSessionToken, SESSION_COOKIE_NAME } from '../../src/features/auth/index.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runSnapshotWorkerTests() {
  console.log(`[Suite] Running tests: features/persistence/snapshotWorker.test.js`);

  // Test 1: Debounced periodic timer flushes dirty room to Prisma (two-tier content + binary crdtState)
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const worker = new SnapshotWorker({ prisma, roomManager: manager, flushIntervalMs: 40 });

    const projectId = crypto.randomUUID();
    const filePath = 'src/app.ts';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    const room = manager.getOrCreateRoom(roomName);
    worker.attachRoom(room);
    worker.start();

    room.doc.getText('monaco').insert(0, 'export const version = 1;');
    assert.equal(worker.isDirty(roomName), true);

    await sleep(90);
    worker.stop();

    assert.equal(worker.isDirty(roomName), false, 'Room should no longer be dirty after flush');
    const saved = await prisma.workspaceFile.findUnique({
      where: { projectId_path: { projectId, path: filePath } },
    });

    assert.ok(saved, 'WorkspaceFile record must be persisted');
    assert.equal(saved.content, 'export const version = 1;');
    assert.ok(saved.crdtState && saved.crdtState.length > 0, 'Binary crdtState must be persisted');

    // Verify saved binary crdtState hydrates a fresh Y.Doc identically
    const restoredDoc = new Y.Doc();
    Y.applyUpdate(restoredDoc, new Uint8Array(saved.crdtState));
    assert.equal(restoredDoc.getText('monaco').toString(), 'export const version = 1;');

    restoredDoc.destroy();
    manager.clear();
    console.log(`  ✔ flushes dirty rooms on debounced interval with content + binary crdt_state`);
  }

  // Test 2: Room reaching zero active connections triggers immediate snapshot flush
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const worker = new SnapshotWorker({ prisma, roomManager: manager, flushIntervalMs: 60_000 });
    manager.setOnRoomEmpty((room) => worker.flushRoom(room.name));

    const projectId = crypto.randomUUID();
    const filePath = 'notes.txt';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    const room = manager.getOrCreateRoom(roomName);
    worker.attachRoom(room);

    const pair = createMockWebSocketPair();
    setupConnection(pair.serverSide, { headers: {} }, room, null, manager);

    room.doc.getText('monaco').insert(0, 'Flush on disconnect');
    assert.equal(worker.isDirty(roomName), true);

    // Close last connection
    pair.clientSide.close();
    await sleep(30);

    assert.equal(room.conns.size, 0);
    assert.equal(worker.isDirty(roomName), false, 'Immediate flush must clear dirty flag');

    const saved = await prisma.workspaceFile.findUnique({
      where: { projectId_path: { projectId, path: filePath } },
    });
    assert.equal(saved.content, 'Flush on disconnect');

    worker.stop();
    manager.clear();
    console.log(`  ✔ flushes immediately when room connection count reaches zero`);
  }

  // Test 3: flushAll persists multiple dirty rooms cleanly on shutdown
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const worker = new SnapshotWorker({ prisma, roomManager: manager, flushIntervalMs: 60_000 });
    const projectId = crypto.randomUUID();

    const room1 = manager.getOrCreateRoom(`workspace:${projectId}:file:a.js`);
    const room2 = manager.getOrCreateRoom(`workspace:${projectId}:file:b.js`);
    worker.attachRoom(room1);
    worker.attachRoom(room2);

    room1.doc.getText('monaco').insert(0, 'const a = 1;');
    room2.doc.getText('monaco').insert(0, 'const b = 2;');

    const summary = await worker.flushAll();
    assert.equal(summary.flushed, 2);
    assert.equal(summary.failed, 0);

    const files = await prisma.workspaceFile.findMany({ where: { projectId } });
    assert.equal(files.length, 2);

    worker.stop();
    manager.clear();
    console.log(`  ✔ flushAll persists all dirty rooms on shutdown`);
  }

  // Test 4: End-to-end backend restart simulation (WebSocket edit -> flush -> restart -> hydrate -> sync)
  {
    const prisma = createInMemoryPrisma();
    const user = await prisma.user.create({
      data: {
        email: 'persist@synccraft.dev',
        username: 'persister',
        passwordHash: await hashPassword('StrongPass123!'),
      },
    });
    const project = await prisma.project.create({
      data: {
        name: 'Persistent App',
        templateType: 'PYTHON_PROJECT',
        createdById: user.id,
      },
    });
    await prisma.projectMember.create({
      data: {
        projectId: project.id,
        userId: user.id,
        role: 'OWNER',
      },
    });

    const token = signSessionToken(user);
    const roomName = `workspace:${project.id}:file:main.py`;

    // --- Server Instance 1 ---
    const manager1 = new RoomManager();
    const { server: server1, wss: wss1, snapshotWorker: worker1 } = createServerApp({
      prisma,
      roomManager: manager1,
    });
    await new Promise((resolve) => server1.listen(0, '127.0.0.1', resolve));
    const port1 = server1.address().port;

    // Connect with Cookie header (matches roomAuth.js authenticateRequest)
    const ws1 = new WebSocket(`ws://127.0.0.1:${port1}/ws/${encodeURIComponent(roomName)}`, {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    ws1.binaryType = 'arraybuffer';
    const doc1 = new Y.Doc();
    doc1.clientID = 777;

    await new Promise((resolve, reject) => {
      ws1.on('open', () => {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, MESSAGE_SYNC);
        syncProtocol.writeSyncStep1(enc, doc1);
        ws1.send(encoding.toUint8Array(enc));
        resolve();
      });
      ws1.on('error', reject);
    });

    ws1.on('message', (data) => {
      const dec = decoding.createDecoder(new Uint8Array(data));
      if (decoding.readVarUint(dec) === MESSAGE_SYNC) {
        const rep = encoding.createEncoder();
        encoding.writeVarUint(rep, MESSAGE_SYNC);
        syncProtocol.readSyncMessage(dec, rep, doc1, ws1);
        if (encoding.length(rep) > 1) ws1.send(encoding.toUint8Array(rep));
      }
    });

    doc1.on('update', (update, origin) => {
      if (origin !== ws1 && ws1.readyState === WebSocket.OPEN) {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, MESSAGE_SYNC);
        syncProtocol.writeUpdate(enc, update);
        ws1.send(encoding.toUint8Array(enc));
      }
    });

    await sleep(30);
    doc1.getText('monaco').insert(0, 'print("persisted across restart")\n');
    await sleep(50);

    const expectedVector = Y.encodeStateVector(doc1);

    // Disconnect client1 and shut down Server Instance 1
    ws1.close();
    await sleep(40);
    await worker1.flushAll();
    worker1.stop();
    manager1.clear();
    wss1.close();
    await new Promise((resolve) => server1.close(resolve));
    doc1.destroy();

    // --- Server Instance 2 (Fresh RoomManager, same Prisma store) ---
    const manager2 = new RoomManager();
    const { server: server2, wss: wss2, snapshotWorker: worker2 } = createServerApp({
      prisma,
      roomManager: manager2,
    });
    await new Promise((resolve) => server2.listen(0, '127.0.0.1', resolve));
    const port2 = server2.address().port;

    const ws2 = new WebSocket(`ws://127.0.0.1:${port2}/ws/${encodeURIComponent(roomName)}`, {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    ws2.binaryType = 'arraybuffer';
    const doc2 = new Y.Doc();
    doc2.clientID = 888;

    let step2Received = false;
    await new Promise((resolve, reject) => {
      ws2.on('open', () => {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, MESSAGE_SYNC);
        syncProtocol.writeSyncStep1(enc, doc2);
        ws2.send(encoding.toUint8Array(enc));
      });
      ws2.on('message', (data) => {
        const dec = decoding.createDecoder(new Uint8Array(data));
        if (decoding.readVarUint(dec) === MESSAGE_SYNC) {
          const rep = encoding.createEncoder();
          encoding.writeVarUint(rep, MESSAGE_SYNC);
          const subType = syncProtocol.readSyncMessage(dec, rep, doc2, ws2);
          if (encoding.length(rep) > 1) ws2.send(encoding.toUint8Array(rep));
          if (subType === syncProtocol.messageYjsSyncStep2 && !step2Received) {
            step2Received = true;
            resolve();
          }
        }
      });
      ws2.on('error', reject);
    });

    assert.equal(
      doc2.getText('monaco').toString(),
      'print("persisted across restart")\n',
      'Document text must survive full backend restart'
    );
    assert.deepEqual(
      Y.encodeStateVector(doc2),
      expectedVector,
      'CRDT state vector must survive full backend restart'
    );

    ws2.close();
    await sleep(30);
    worker2.stop();
    manager2.clear();
    wss2.close();
    await new Promise((resolve) => server2.close(resolve));
    doc2.destroy();
    console.log(`  ✔ preserves document text and CRDT state vector across simulated server restart`);
  }
}
