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
  return {
    user: (await res.json()).user,
    cookie: res.headers.get('set-cookie').split(';')[0],
  };
}

export async function runInvitesTests() {
  console.log('[Suite] Running tests: projects/invites.test.js');
  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { server } = createServerApp({ prisma, roomManager });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const owner = await registerAndGetCookie(baseUrl, 'owner@test.dev', 'owner_user');
    const peer1 = await registerAndGetCookie(baseUrl, 'peer1@test.dev', 'peer_one');
    const peer2 = await registerAndGetCookie(baseUrl, 'peer2@test.dev', 'peer_two');

    const project = (
      await (
        await fetch(`${baseUrl}/api/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
          body: JSON.stringify({ name: 'Invite Lab', templateType: 'SINGLE_SCRIPT' }),
        })
      ).json()
    ).project;

    // Create single-use EDITOR invite
    const inviteRes = await fetch(`${baseUrl}/api/projects/${project.id}/invites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({ role: 'EDITOR', maxUses: 1 }),
    });
    assert.equal(inviteRes.status, 201);
    const { invite } = await inviteRes.json();

    // Preview does not require auth and exposes no file content
    {
      const previewRes = await fetch(`${baseUrl}/api/invites/${invite.token}`);
      assert.equal(previewRes.status, 200);
      const body = await previewRes.json();
      assert.equal(body.invite.projectName, 'Invite Lab');
      assert.equal(body.invite.role, 'EDITOR');
      assert.equal(body.invite.files, undefined);
      console.log('  ✔ previews invite metadata safely without exposing workspace files');
    }

    // Unauthenticated claim fails with 401
    {
      const res = await fetch(`${baseUrl}/api/invites/${invite.token}/claim`, {
        method: 'POST',
      });
      assert.equal(res.status, 401);
      console.log('  ✔ requires authentication before claiming an invite (401)');
    }

    // Owner claiming a VIEWER invite keeps OWNER role and does NOT consume a claim
    {
      const viewerInvite = (
        await (
          await fetch(`${baseUrl}/api/projects/${project.id}/invites`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
            body: JSON.stringify({ role: 'VIEWER', maxUses: 1 }),
          })
        ).json()
      ).invite;

      const ownerClaim = await fetch(`${baseUrl}/api/invites/${viewerInvite.token}/claim`, {
        method: 'POST',
        headers: { Cookie: owner.cookie },
      });
      assert.equal(ownerClaim.status, 200);
      const claimData = await ownerClaim.json();
      assert.equal(claimData.role, 'OWNER');
      assert.equal(claimData.alreadyMember, true);
      console.log('  ✔ preserves OWNER role when owner opens a lower-privilege invite');
    }

    // Concurrent claims against maxUses=1 allow exactly one peer to succeed (200) and one to fail (409)
    {
      const [c1, c2] = await Promise.all([
        fetch(`${baseUrl}/api/invites/${invite.token}/claim`, {
          method: 'POST',
          headers: { Cookie: peer1.cookie },
        }),
        fetch(`${baseUrl}/api/invites/${invite.token}/claim`, {
          method: 'POST',
          headers: { Cookie: peer2.cookie },
        }),
      ]);

      const statuses = [c1.status, c2.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [200, 409], 'Single-use invite must allow exactly 1 concurrent claim');

      const winnerCookie = c1.status === 200 ? peer1.cookie : peer2.cookie;
      const loserCookie = c1.status === 200 ? peer2.cookie : peer1.cookie;

      const winnerDash = await (await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: winnerCookie } })).json();
      assert.equal(winnerDash.shared.length, 1);
      assert.equal(winnerDash.shared[0].id, project.id);
      assert.equal(winnerDash.shared[0].role, 'EDITOR');

      const loserProject = await fetch(`${baseUrl}/api/projects/${project.id}`, {
        headers: { Cookie: loserCookie },
      });
      assert.equal(loserProject.status, 403);
      console.log('  ✔ enforces atomic maxUses under concurrent claims and updates Shared with Me');
    }

    // Expired invite fails with 410 Gone
    {
      const expiredToken = 'expired-test-token-123';
      await prisma.projectInvite.create({
        data: {
          token: expiredToken,
          projectId: project.id,
          role: 'EDITOR',
          createdById: owner.user.id,
          expiresAt: new Date(Date.now() - 60_000),
        },
      });
      const res = await fetch(`${baseUrl}/api/invites/${expiredToken}/claim`, {
        method: 'POST',
        headers: { Cookie: peer2.cookie },
      });
      assert.equal(res.status, 410);
      console.log('  ✔ rejects expired invite claims with 410 Gone');
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('✔ All invites tests passed!\n');
}
