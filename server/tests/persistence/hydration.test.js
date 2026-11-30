import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as Y from 'yjs';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { hydrateRoom, SnapshotWorker } from '../../src/features/persistence/index.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

export async function runHydrationTests() {
  console.log(`[Suite] Running tests: features/persistence/hydration.test.js`);

  // Test 1: Hydrates room from binary crdtState preserving text and CRDT state vector
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const projectId = crypto.randomUUID();
    const filePath = 'src/main.js';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    // Build an authoritative Y.Doc with an edit + deletion tombstone
    const sourceDoc = new Y.Doc();
    sourceDoc.clientID = 4242;
    const sourceText = sourceDoc.getText('monaco');
    sourceText.insert(0, 'const x = 100;\nconsole.log(x);');
    sourceText.delete(10, 3); // delete '100'
    sourceText.insert(10, '200');
    const savedState = Buffer.from(Y.encodeStateAsUpdate(sourceDoc));
    const expectedVector = Y.encodeStateVector(sourceDoc);

    await prisma.workspaceFile.create({
      data: {
        projectId,
        name: 'main.js',
        path: filePath,
        content: sourceText.toString(),
        crdtState: savedState,
      },
    });

    const room = manager.getOrCreateRoom(roomName);
    await hydrateRoom(room, prisma);

    assert.equal(room.isHydrated, true);
    assert.equal(room.doc.getText('monaco').toString(), 'const x = 200;\nconsole.log(x);');
    assert.deepEqual(
      Y.encodeStateVector(room.doc),
      expectedVector,
      'Hydrated room must preserve exact Yjs state vector and client clocks'
    );

    manager.clear();
    sourceDoc.destroy();
    console.log(`  ✔ hydrates room from binary crdt_state with exact state vector`);
  }

  // Test 2: Falls back to plain-text content when crdtState is null
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const projectId = crypto.randomUUID();
    const filePath = 'README.md';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    await prisma.workspaceFile.create({
      data: {
        projectId,
        name: 'README.md',
        path: filePath,
        content: '# Sync-Craft Template',
        crdtState: null,
      },
    });

    const room = manager.getOrCreateRoom(roomName);
    await hydrateRoom(room, prisma);

    assert.equal(room.isHydrated, true);
    assert.equal(room.doc.getText('monaco').toString(), '# Sync-Craft Template');

    manager.clear();
    console.log(`  ✔ falls back to plain-text content when crdt_state is null`);
  }

  // Test 3: Concurrent hydrateRoom calls execute only one DB read and never duplicate text
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const projectId = crypto.randomUUID();
    const filePath = 'app.py';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    await prisma.workspaceFile.create({
      data: {
        projectId,
        name: 'app.py',
        path: filePath,
        content: 'print("hello")\n',
        crdtState: null,
      },
    });

    let findCount = 0;
    const originalFindUnique = prisma.workspaceFile.findUnique.bind(prisma.workspaceFile);
    prisma.workspaceFile.findUnique = async (args) => {
      findCount++;
      await new Promise((r) => setTimeout(r, 20));
      return originalFindUnique(args);
    };

    const room = manager.getOrCreateRoom(roomName);
    await Promise.all([
      hydrateRoom(room, prisma),
      hydrateRoom(room, prisma),
      hydrateRoom(room, prisma),
    ]);

    assert.equal(findCount, 1, 'Concurrent hydration must share a single DB lookup');
    assert.equal(
      room.doc.getText('monaco').toString(),
      'print("hello")\n',
      'Concurrent hydration must never duplicate fallback text'
    );

    manager.clear();
    console.log(`  ✔ deduplicates concurrent room hydration without duplicating text`);
  }

  // Test 4: Hydration does not mark an unmodified room dirty in SnapshotWorker
  {
    const prisma = createInMemoryPrisma();
    const manager = new RoomManager();
    const worker = new SnapshotWorker({ prisma, roomManager: manager });
    const projectId = crypto.randomUUID();
    const filePath = 'index.js';
    const roomName = `workspace:${projectId}:file:${filePath}`;

    await prisma.workspaceFile.create({
      data: {
        projectId,
        name: 'index.js',
        path: filePath,
        content: 'export const ok = true;',
        crdtState: null,
      },
    });

    const room = manager.getOrCreateRoom(roomName);
    worker.attachRoom(room);
    await hydrateRoom(room, prisma);

    assert.equal(
      worker.isDirty(roomName),
      false,
      'Hydration transaction must not mark unmodified room dirty'
    );

    // Subsequent real edit MUST mark dirty
    room.doc.getText('monaco').insert(0, '// header\n');
    assert.equal(worker.isDirty(roomName), true);

    worker.stop();
    manager.clear();
    console.log(`  ✔ ignores HYDRATION_ORIGIN while queuing subsequent mutations`);
  }
}
