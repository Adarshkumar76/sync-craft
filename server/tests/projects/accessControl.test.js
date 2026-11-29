import assert from 'node:assert/strict';
import { createServerApp } from '../../src/app.js';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

async function registerAndGetCookie(baseUrl, email, username) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, username, password: 'Password123!' }),
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  return {
    user: body.user,
    cookie: res.headers.get('set-cookie').split(';')[0],
  };
}

export async function runAccessControlTests() {
  console.log('[Suite] Running tests: projects/accessControl.test.js');
  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { server } = createServerApp({ prisma, roomManager });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Unauthenticated project access must fail with 401
    {
      const res = await fetch(`${baseUrl}/api/projects`);
      assert.equal(res.status, 401);
      const roomsRes = await fetch(`${baseUrl}/api/rooms`);
      assert.equal(roomsRes.status, 401);
      console.log('  ✔ blocks unauthenticated project & room listing (401)');
    }

    const alice = await registerAndGetCookie(baseUrl, 'alice@test.dev', 'alice');
    const bob = await registerAndGetCookie(baseUrl, 'bob@test.dev', 'bob');

    // Alice creates project A; Bob creates project B
    const createA = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: alice.cookie },
      body: JSON.stringify({ name: 'Alice Secret Lab', templateType: 'PYTHON_PROJECT' }),
    });
    assert.equal(createA.status, 201);
    const projectA = (await createA.json()).project;

    const createB = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: bob.cookie },
      body: JSON.stringify({ name: 'Bob Node App', templateType: 'NODE_FULLSTACK' }),
    });
    assert.equal(createB.status, 201);
    const projectB = (await createB.json()).project;

    // Listing isolates owned vs shared strictly per user
    {
      const aliceList = await (await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: alice.cookie } })).json();
      assert.equal(aliceList.owned.length, 1);
      assert.equal(aliceList.owned[0].id, projectA.id);
      assert.equal(aliceList.shared.length, 0);

      const bobList = await (await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: bob.cookie } })).json();
      assert.equal(bobList.owned.length, 1);
      assert.equal(bobList.owned[0].id, projectB.id);
      assert.equal(bobList.shared.length, 0);
      console.log('  ✔ isolates GET /api/projects strictly to user-owned workspaces');
    }

    // Bob cannot view, delete, mint WS ticket, or create invites for Alice's project
    {
      const getRes = await fetch(`${baseUrl}/api/projects/${projectA.id}`, {
        headers: { Cookie: bob.cookie },
      });
      assert.equal(getRes.status, 403);

      const ticketRes = await fetch(`${baseUrl}/api/projects/${projectA.id}/ws-ticket`, {
        method: 'POST',
        headers: { Cookie: bob.cookie },
      });
      assert.equal(ticketRes.status, 403);

      const inviteRes = await fetch(`${baseUrl}/api/projects/${projectA.id}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: bob.cookie },
        body: JSON.stringify({ role: 'EDITOR' }),
      });
      assert.equal(inviteRes.status, 403);

      const delRes = await fetch(`${baseUrl}/api/projects/${projectA.id}`, {
        method: 'DELETE',
        headers: { Cookie: bob.cookie },
      });
      assert.equal(delRes.status, 403);
      console.log('  ✔ blocks non-member access, WS tickets, invites, and deletion with 403');
    }

    // Owner cannot mint an OWNER invite; EDITOR cannot delete project or mint invites
    {
      const badRoleInvite = await fetch(`${baseUrl}/api/projects/${projectA.id}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: alice.cookie },
        body: JSON.stringify({ role: 'OWNER' }),
      });
      assert.equal(badRoleInvite.status, 400);

      // Add Bob as EDITOR directly to verify role-level restrictions
      await prisma.projectMember.create({
        data: { projectId: projectA.id, userId: bob.user.id, role: 'EDITOR' },
      });

      const bobGet = await fetch(`${baseUrl}/api/projects/${projectA.id}`, {
        headers: { Cookie: bob.cookie },
      });
      assert.equal(bobGet.status, 200);

      const bobCreateInvite = await fetch(`${baseUrl}/api/projects/${projectA.id}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: bob.cookie },
        body: JSON.stringify({ role: 'VIEWER' }),
      });
      assert.equal(bobCreateInvite.status, 403);

      const bobDelete = await fetch(`${baseUrl}/api/projects/${projectA.id}`, {
        method: 'DELETE',
        headers: { Cookie: bob.cookie },
      });
      assert.equal(bobDelete.status, 403);
      console.log('  ✔ enforces OWNER-only permissions for invites and project deletion');
    }

    // /api/rooms filters active rooms strictly by project membership
    {
      roomManager.getOrCreateRoom(`workspace:${projectA.id}:file:main.py`);
      roomManager.getOrCreateRoom(`workspace:${projectB.id}:file:index.js`);

      const aliceRooms = await (await fetch(`${baseUrl}/api/rooms`, { headers: { Cookie: alice.cookie } })).json();
      assert.equal(aliceRooms.rooms.length, 1);
      assert.ok(aliceRooms.rooms[0].room.includes(projectA.id));

      const aliceInspectB = await fetch(
        `${baseUrl}/api/rooms/${encodeURIComponent(`workspace:${projectB.id}:file:index.js`)}`,
        { headers: { Cookie: alice.cookie } }
      );
      assert.equal(aliceInspectB.status, 403);
      console.log('  ✔ filters /api/rooms strictly to member workspaces');
    }
  } finally {
    roomManager.clear();
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('✔ All accessControl tests passed!\n');
}
