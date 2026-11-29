import assert from 'node:assert/strict';
import { createServerApp } from '../../src/app.js';
import { RoomManager } from '../../src/features/collaboration/roomManager.js';
import { createInMemoryPrisma } from '../helpers/inMemoryPrisma.js';

async function startTestServer() {
  const prisma = createInMemoryPrisma();
  const roomManager = new RoomManager();
  const { server } = createServerApp({ prisma, roomManager });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    prisma,
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export async function runAuthRoutesTests() {
  console.log('[Suite] Running tests: auth/authRoutes.test.js');
  const ctx = await startTestServer();

  try {
    // Test 1: Unauthenticated /api/auth/me returns 401
    {
      const res = await fetch(`${ctx.baseUrl}/api/auth/me`);
      assert.equal(res.status, 401);
      console.log('  ✔ rejects unauthenticated /api/auth/me with 401');
    }

    // Test 2: Register sets HttpOnly cookie and strips passwordHash
    let sessionCookie = '';
    let userId = '';
    {
      const res = await fetch(`${ctx.baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'Alice@Example.com',
          username: 'alice_dev',
          password: 'Password123!',
        }),
      });
      assert.equal(res.status, 201);
      const setCookie = res.headers.get('set-cookie');
      assert.ok(setCookie?.includes('sc_session='), 'Expected sc_session Set-Cookie');
      assert.ok(setCookie?.includes('HttpOnly'), 'Session cookie must be HttpOnly');
      assert.ok(setCookie?.includes('SameSite=Lax'), 'Session cookie must set SameSite=Lax');

      sessionCookie = setCookie.split(';')[0];
      const body = await res.json();
      assert.equal(body.user.email, 'alice@example.com');
      assert.equal(body.user.username, 'alice_dev');
      assert.equal(body.user.passwordHash, undefined, 'passwordHash must never be exposed');
      userId = body.user.id;
      console.log('  ✔ registers user with HttpOnly cookie and normalized email');
    }

    // Test 3: Duplicate email or username fails with 409
    {
      const dupEmail = await fetch(`${ctx.baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'alice@example.com',
          username: 'other_name',
          password: 'Password123!',
        }),
      });
      assert.equal(dupEmail.status, 409);

      const dupUser = await fetch(`${ctx.baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'other@example.com',
          username: 'alice_dev',
          password: 'Password123!',
        }),
      });
      assert.equal(dupUser.status, 409);
      console.log('  ✔ rejects duplicate email and username with 409');
    }

    // Test 4: Wrong password login fails with 401; valid login returns 200
    {
      const bad = await fetch(`${ctx.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alice@example.com', password: 'WrongPassword!' }),
      });
      assert.equal(bad.status, 401);

      const good = await fetch(`${ctx.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alice@example.com', password: 'Password123!' }),
      });
      assert.equal(good.status, 200);
      sessionCookie = good.headers.get('set-cookie').split(';')[0];
      console.log('  ✔ rejects bad password (401) and authenticates valid login (200)');
    }

    // Test 5: /api/auth/me works with cookie, fails if user is deleted, and logout clears cookie
    {
      const meRes = await fetch(`${ctx.baseUrl}/api/auth/me`, {
        headers: { Cookie: sessionCookie },
      });
      assert.equal(meRes.status, 200);
      const meBody = await meRes.json();
      assert.equal(meBody.user.id, userId);

      const logoutRes = await fetch(`${ctx.baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: sessionCookie },
      });
      assert.equal(logoutRes.status, 200);
      assert.ok(logoutRes.headers.get('set-cookie')?.includes('Max-Age=0'));

      // Deleted user cannot reuse an older JWT
      await ctx.prisma.user.delete({ where: { id: userId } });
      const deletedRes = await fetch(`${ctx.baseUrl}/api/auth/me`, {
        headers: { Cookie: sessionCookie },
      });
      assert.equal(deletedRes.status, 401);
      console.log('  ✔ verifies /api/auth/me, logout cookie clear, and deleted-user rejection');
    }
  } finally {
    await ctx.close();
  }

  console.log('✔ All authRoutes tests passed!\n');
}
