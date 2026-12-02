import assert from 'node:assert/strict';
import * as Y from 'yjs';
import { createServerApp } from '../../src/app.js';
import {
  RoomManager,
  getWorkspaceTreeRoomName,
  getWorkspaceFileRoomName,
} from '../../src/features/collaboration/index.js';
import { hydrateRoom } from '../../src/features/persistence/index.js';
import { hashPassword, signSessionToken, SESSION_COOKIE_NAME } from '../../src/features/auth/index.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

export async function runFileCrudTests() {
  console.log(`[Suite] Running tests: projects/fileCrud.test.js`);

  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { app } = createServerApp({ prisma, roomManager });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const owner = await prisma.user.create({
      data: {
        email: 'owner-files@synccraft.dev',
        username: 'fileowner',
        passwordHash: await hashPassword('StrongPass123!'),
      },
    });
    const viewer = await prisma.user.create({
      data: {
        email: 'viewer-files@synccraft.dev',
        username: 'fileviewer',
        passwordHash: await hashPassword('StrongPass123!'),
      },
    });

    const project = await prisma.project.create({
      data: {
        name: 'Tree Sync Project',
        templateType: 'PYTHON_PROJECT',
        createdById: owner.id,
      },
    });
    await prisma.projectMember.create({
      data: { projectId: project.id, userId: owner.id, role: 'OWNER' },
    });
    await prisma.projectMember.create({
      data: { projectId: project.id, userId: viewer.id, role: 'VIEWER' },
    });
    await prisma.workspaceFile.create({
      data: {
        projectId: project.id,
        name: 'main.py',
        path: 'main.py',
        content: 'print("initial")\n',
      },
    });

    const ownerCookie = `${SESSION_COOKIE_NAME}=${signSessionToken(owner)}`;
    const viewerCookie = `${SESSION_COOKIE_NAME}=${signSessionToken(viewer)}`;

    // Hydrate tree room so we can observe live Y.Map sync
    const treeRoom = roomManager.getOrCreateRoom(getWorkspaceTreeRoomName(project.id));
    await hydrateRoom(treeRoom, prisma);
    const yFiles = treeRoom.doc.getMap('files');
    assert.equal(yFiles.has('main.py'), true, 'Tree room must hydrate existing DB files');

    // Test 1: VIEWER cannot create, rename, or delete files (403)
    {
      const createRes = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: viewerCookie },
        body: JSON.stringify({ path: 'hack.py', content: 'x' }),
      });
      assert.equal(createRes.status, 403);

      const renameRes = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: viewerCookie },
        body: JSON.stringify({ oldPath: 'main.py', newPath: 'hack.py' }),
      });
      assert.equal(renameRes.status, 403);

      const deleteRes = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Cookie: viewerCookie },
        body: JSON.stringify({ path: 'main.py' }),
      });
      assert.equal(deleteRes.status, 403);
      console.log(`  ✔ blocks VIEWER from creating, renaming, or deleting files (403)`);
    }

    // Test 2: Rejects path traversal and invalid paths (400)
    {
      for (const badPath of ['../secret.txt', 'src\\bad.js', '/../../etc/passwd', '']) {
        const res = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
          body: JSON.stringify({ path: badPath }),
        });
        assert.equal(res.status, 400, `Path "${badPath}" must be rejected with 400`);
      }
      console.log(`  ✔ rejects path traversal and malformed file paths (400)`);
    }

    // Test 3: Create file updates PostgreSQL and shared Y.Map tree room
    {
      const res = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ path: 'src/utils.py', content: 'def helper(): pass\n' }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.file.path, 'src/utils.py');
      assert.equal(yFiles.has('src/utils.py'), true, 'Y.Map tree must reflect newly created file');
      console.log(`  ✔ creates file in PostgreSQL and syncs Y.Map tree room`);
    }

    // Test 4: Rename preserves live Y.Text edits and updates Y.Map tree room
    {
      const fileRoomName = getWorkspaceFileRoomName(project.id, 'src/utils.py');
      const fileRoom = roomManager.getOrCreateRoom(fileRoomName);
      await hydrateRoom(fileRoom, prisma);
      fileRoom.doc.getText('monaco').insert(0, '# live edit\n');

      const res = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ oldPath: 'src/utils.py', newPath: 'src/helpers.py' }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.file.path, 'src/helpers.py');
      assert.equal(
        body.file.content,
        '# live edit\ndef helper(): pass\n',
        'Rename must preserve unflushed Y.Text edits'
      );
      assert.equal(yFiles.has('src/utils.py'), false);
      assert.equal(yFiles.has('src/helpers.py'), true);
      assert.equal(roomManager.hasRoom(fileRoomName), false, 'Old room must be cleaned up on rename');
      console.log(`  ✔ renames file, preserves live Y.Text edits, and updates Y.Map`);
    }

    // Test 5: Delete removes file from PostgreSQL and Y.Map tree room
    {
      const res = await fetch(`${baseUrl}/api/projects/${project.id}/files`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ path: 'src/helpers.py' }),
      });
      assert.equal(res.status, 200);
      assert.equal(yFiles.has('src/helpers.py'), false);

      const dbRow = await prisma.workspaceFile.findUnique({
        where: { projectId_path: { projectId: project.id, path: 'src/helpers.py' } },
      });
      assert.equal(dbRow, null);
      console.log(`  ✔ deletes file from PostgreSQL and Y.Map tree room`);
    }

    console.log(`✔ All File CRUD & Y.Map Sync tests passed!`);
  } finally {
    roomManager.clear();
    await new Promise((resolve) => server.close(resolve));
  }
}
