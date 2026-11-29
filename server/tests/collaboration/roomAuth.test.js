import assert from 'node:assert/strict';
import WebSocket from 'ws';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { createServerApp } from '../../src/app.js';
import { RoomManager, MESSAGE_SYNC } from '../../src/features/collaboration/index.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

async function registerAndGetCookie(baseUrl, email, username) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, username, password: 'Password123!' }),
  });
  assert.equal(res.status, 201);
  return {
    user: (await res.json()).user,
    cookie: res.headers.get('set-cookie').split(';')[0],
  };
}

function expectUpgradeRejection(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.once('open', () => {
      ws.close();
      reject(new Error(`Expected WebSocket upgrade rejection for ${wsUrl}, but it opened`));
    });
    ws.once('unexpected-response', (_req, res) => {
      resolve(res.statusCode);
    });
    ws.once('error', (err) => {
      reject(err);
    });
  });
}

function connectClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.binaryType = 'arraybuffer';
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

function sendYjsUpdate(ws, yUpdate) {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MESSAGE_SYNC);
  syncProtocol.writeUpdate(encoder, yUpdate);
  ws.send(encoding.toUint8Array(encoder));
}

export async function runRoomAuthTests() {
  console.log('[Suite] Running tests: collaboration/roomAuth.test.js');
  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { server } = createServerApp({ prisma, roomManager });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsBase = `ws://127.0.0.1:${port}`;

  try {
    const owner = await registerAndGetCookie(baseUrl, 'ws-owner@test.dev', 'ws_owner');
    const outsider = await registerAndGetCookie(baseUrl, 'ws-outsider@test.dev', 'ws_outsider');
    const viewer = await registerAndGetCookie(baseUrl, 'ws-viewer@test.dev', 'ws_viewer');

    const projectA = (
      await (
        await fetch(`${baseUrl}/api/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
          body: JSON.stringify({ name: 'WS Auth Project A', templateType: 'BLANK' }),
        })
      ).json()
    ).project;

    const projectB = (
      await (
        await fetch(`${baseUrl}/api/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: outsider.cookie },
          body: JSON.stringify({ name: 'WS Auth Project B', templateType: 'BLANK' }),
        })
      ).json()
    ).project;

    await prisma.projectMember.create({
      data: { projectId: projectA.id, userId: viewer.user.id, role: 'VIEWER' },
    });

    const roomA = `workspace:${projectA.id}:file:main.py`;

    // 1. Unauthenticated WS upgrade rejected (401)
    {
      const status = await expectUpgradeRejection(`${wsBase}/${encodeURIComponent(roomA)}`);
      assert.equal(status, 401);
      console.log('  ✔ rejects unauthenticated WebSocket upgrade with 401');
    }

    // 2. Malformed room or path traversal rejected (400)
    {
      const badRoom = `workspace:${projectA.id}:file:../etc/passwd`;
      const ticketRes = await (
        await fetch(`${baseUrl}/api/projects/${projectA.id}/ws-ticket`, {
          method: 'POST',
          headers: { Cookie: owner.cookie },
        })
      ).json();
      const status = await expectUpgradeRejection(
        `${wsBase}/${encodeURIComponent(badRoom)}?ticket=${encodeURIComponent(ticketRes.ticket)}`
      );
      assert.equal(status, 400);
      console.log('  ✔ rejects path traversal room names with 400');
    }

    // 3. Cross-project ticket rejected (403)
    {
      const outsiderTicket = (
        await (
          await fetch(`${baseUrl}/api/projects/${projectB.id}/ws-ticket`, {
            method: 'POST',
            headers: { Cookie: outsider.cookie },
          })
        ).json()
      ).ticket;

      const status = await expectUpgradeRejection(
        `${wsBase}/${encodeURIComponent(roomA)}?ticket=${encodeURIComponent(outsiderTicket)}`
      );
      assert.equal(status, 403);
      console.log('  ✔ rejects cross-project WebSocket ticket with 403');
    }

    // 4. Owner can write binary Yjs updates; VIEWER receives updates but cannot mutate room.doc
    {
      const ownerTicket = (
        await (
          await fetch(`${baseUrl}/api/projects/${projectA.id}/ws-ticket`, {
            method: 'POST',
            headers: { Cookie: owner.cookie },
          })
        ).json()
      ).ticket;

      const viewerTicket = (
        await (
          await fetch(`${baseUrl}/api/projects/${projectA.id}/ws-ticket`, {
            method: 'POST',
            headers: { Cookie: viewer.cookie },
          })
        ).json()
      ).ticket;

      const ownerWs = await connectClient(
        `${wsBase}/${encodeURIComponent(roomA)}?ticket=${encodeURIComponent(ownerTicket)}`
      );
      const viewerWs = await connectClient(
        `${wsBase}/${encodeURIComponent(roomA)}?ticket=${encodeURIComponent(viewerTicket)}`
      );

      // Owner writes legitimate update
      const ownerDoc = new Y.Doc();
      const receivedByViewer = new Promise((resolve) => {
        const viewerDoc = new Y.Doc();
        viewerWs.on('message', (raw) => {
          const decoder = decoding.createDecoder(new Uint8Array(raw));
          const msgType = decoding.readVarUint(decoder);
          if (msgType === MESSAGE_SYNC) {
            const encoder = encoding.createEncoder();
            encoding.writeVarUint(encoder, MESSAGE_SYNC);
            syncProtocol.readSyncMessage(decoder, encoder, viewerDoc, null);
            if (viewerDoc.getText('monaco').toString() === 'owner-content') {
              resolve();
            }
          }
        });
      });

      const ownerUpdate = await new Promise((resolve) => {
        ownerDoc.on('update', (u) => resolve(u));
        ownerDoc.getText('monaco').insert(0, 'owner-content');
      });
      sendYjsUpdate(ownerWs, ownerUpdate);
      await receivedByViewer;

      // Malicious VIEWER attempts to inject an edit via raw binary frame
      const maliciousDoc = new Y.Doc();
      const evilUpdate = await new Promise((resolve) => {
        maliciousDoc.on('update', (u) => resolve(u));
        maliciousDoc.getText('monaco').insert(0, 'HACKED_BY_VIEWER');
      });
      sendYjsUpdate(viewerWs, evilUpdate);

      await new Promise((r) => setTimeout(r, 80));
      const serverRoom = roomManager.getRoom(roomA);
      assert.equal(
        serverRoom.doc.getText('monaco').toString(),
        'owner-content',
        'VIEWER binary updates must be blocked at the server protocol boundary'
      );

      ownerWs.close();
      viewerWs.close();
      console.log('  ✔ allows OWNER binary Yjs sync while blocking VIEWER write mutations');
    }
  } finally {
    roomManager.clear();
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('✔ All roomAuth tests passed!\n');
}
