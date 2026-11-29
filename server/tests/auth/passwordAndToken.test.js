import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  signWsTicket,
  verifyWsTicket,
  parseCookies,
} from '../../src/features/auth/index.js';

export async function runPasswordAndTokenTests() {
  console.log('[Suite] Running tests: auth/passwordAndToken.test.js');

  // Test 1: Scrypt hashing uses random salt and verifies strictly
  {
    const h1 = hashPassword('StrongPassword123!');
    const h2 = hashPassword('StrongPassword123!');
    assert.notEqual(h1, h2, 'Distinct random salts must yield different password hashes');
    assert.equal(verifyPassword('StrongPassword123!', h1), true);
    assert.equal(verifyPassword('WrongPassword123!', h1), false);
    assert.equal(verifyPassword('StrongPassword123!', 'malformed-hash'), false);
    assert.throws(() => hashPassword('short'), /at least 8 characters/);
    console.log('  ✔ hashes and verifies passwords with per-user salts strictly');
  }

  // Test 2: Session JWT rejects tampering, expiration, and wrong token type
  {
    const user = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com', username: 'alice' };
    const token = signSessionToken(user, 120);
    const claims = verifySessionToken(token);
    assert.equal(claims.sub, user.id);
    assert.equal(claims.username, 'alice');

    const parts = token.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({ typ: 'session', sub: '22222222-2222-2222-2222-222222222222', iss: 'sync-craft-server', exp: Math.floor(Date.now() / 1000) + 999 })
    ).toString('base64url');
    assert.equal(verifySessionToken(`${parts[0]}.${tamperedPayload}.${parts[2]}`), null);

    // Reject alg=none attack
    const algNoneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    assert.equal(verifySessionToken(`${algNoneHeader}.${parts[1]}.`), null);

    // Reject expired token
    const expired = signSessionToken(user, -10);
    assert.equal(verifySessionToken(expired), null);

    // Reject WS ticket presented as session token
    const ticket = signWsTicket({
      userId: user.id,
      username: 'alice',
      projectId: '33333333-3333-3333-3333-333333333333',
      role: 'OWNER',
    });
    assert.equal(verifySessionToken(ticket), null);
    assert.equal(verifyWsTicket(token), null);

    const verifiedTicket = verifyWsTicket(ticket);
    assert.equal(verifiedTicket.projectId, '33333333-3333-3333-3333-333333333333');
    assert.equal(verifiedTicket.role, 'OWNER');
    console.log('  ✔ verifies session JWTs & WS tickets and rejects tampering/expiration/cross-type');
  }

  // Test 3: Cookie parser
  {
    const cookies = parseCookies('foo=bar; sc_session=abc%2Edef; empty=');
    assert.equal(cookies.foo, 'bar');
    assert.equal(cookies.sc_session, 'abc.def');
    assert.deepEqual(parseCookies(''), {});
    console.log('  ✔ parses Cookie headers cleanly');
  }

  console.log('✔ All passwordAndToken tests passed!\n');
}
