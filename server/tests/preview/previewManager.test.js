import assert from 'node:assert/strict';
import { createServerApp } from '../../src/app.js';
import { RoomManager, getWorkspaceFileRoomName } from '../../src/features/collaboration/index.js';
import { hashPassword, signSessionToken, SESSION_COOKIE_NAME } from '../../src/features/auth/index.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

export async function runPreviewManagerTests() {
  console.log(`[Suite] Running tests: preview/previewManager.test.js`);

  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { app, previewManager } = createServerApp({ prisma, roomManager });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const apiPort = server.address().port;
  const baseUrl = `http://127.0.0.1:${apiPort}`;

  try {
    const owner = await prisma.user.create({
      data: {
        email: 'preview-owner@synccraft.dev',
        username: 'previewowner',
        passwordHash: await hashPassword('StrongPass123!'),
      },
    });
    const outsider = await prisma.user.create({
      data: {
        email: 'preview-outsider@synccraft.dev',
        username: 'previewoutsider',
        passwordHash: await hashPassword('StrongPass123!'),
      },
    });

    const project = await prisma.project.create({
      data: {
        name: 'Preview Web App',
        templateType: 'NODE_FULLSTACK',
        createdById: owner.id,
      },
    });
    await prisma.projectMember.create({
      data: { projectId: project.id, userId: owner.id, role: 'OWNER' },
    });
    await prisma.workspaceFile.create({
      data: {
        projectId: project.id,
        name: 'index.html',
        path: 'index.html',
        content: '<h1>Saved Preview</h1>',
      },
    });

    const ownerCookie = `${SESSION_COOKIE_NAME}=${signSessionToken(owner)}`;
    const outsiderCookie = `${SESSION_COOKIE_NAME}=${signSessionToken(outsider)}`;

    // Test 1: Outsider cannot start preview (403)
    {
      const res = await fetch(`${baseUrl}/api/projects/${project.id}/preview/start`, {
        method: 'POST',
        headers: { Cookie: outsiderCookie },
      });
      assert.equal(res.status, 403);
      console.log(`  ✔ blocks non-members from starting project preview (403)`);
    }

    // Test 2: Member starts isolated preview on a separate port with live Y.Text support
    let previewPort = 0;
    {
      const startRes = await fetch(`${baseUrl}/api/projects/${project.id}/preview/start`, {
        method: 'POST',
        headers: { Cookie: ownerCookie },
      });
      assert.equal(startRes.status, 200);
      const { preview } = await startRes.json();

      assert.equal(preview.status, 'running');
      assert.notEqual(preview.port, apiPort, 'Preview must run on an isolated port');
      previewPort = preview.port;

      // Verify live in-memory Y.Doc override is served without leaking cookies/credentials
      const room = roomManager.getOrCreateRoom(getWorkspaceFileRoomName(project.id, 'index.html'));
      room.doc.getText('monaco').insert(0, '<h1>Live CRDT Preview</h1>');

      const previewRes = await fetch(`http://127.0.0.1:${previewPort}/`);
      assert.equal(previewRes.status, 200);
      assert.equal(previewRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(previewRes.headers.get('referrer-policy'), 'no-referrer');
      const html = await previewRes.text();
      assert.equal(html, '<h1>Live CRDT Preview</h1>');
      console.log(`  ✔ serves live CRDT preview on isolated port with security headers`);
    }

    // Test 3: Stop preview shuts down the isolated HTTP server
    {
      const stopRes = await fetch(`${baseUrl}/api/projects/${project.id}/preview/stop`, {
        method: 'POST',
        headers: { Cookie: ownerCookie },
      });
      assert.equal(stopRes.status, 200);
      assert.equal(previewManager.getPreview(project.id), null);
      console.log(`  ✔ stops isolated preview server cleanly`);
    }

    console.log(`✔ All PreviewManager tests passed!`);
  } finally {
    await previewManager.stopAll();
    roomManager.clear();
    await new Promise((resolve) => server.close(resolve));
  }
}
