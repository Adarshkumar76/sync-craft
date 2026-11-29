import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'sc_session';
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const DEFAULT_WS_TICKET_TTL_SECONDS = 60; // 60 seconds

const TOKEN_ISSUER = 'sync-craft-server';
let ephemeralDevSecret = null;
let warnedMissingSecret = false;

/**
 * Resolve the HMAC signing secret. Fails closed in production if JWT_SECRET is missing/weak.
 */
export function getJwtSecret() {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable (min 32 chars) is required in production');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn('[Auth] JWT_SECRET not set (or < 32 chars); using ephemeral dev secret for this process.');
  }
  return ephemeralDevSecret;
}

function base64UrlEncode(input) {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : Buffer.from(input);
  return buf.toString('base64url');
}

function base64UrlDecodeJson(segment) {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json);
}

function signJwt(payload, ttlSeconds, secret = getJwtSecret()) {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iss: TOKEN_ISSUER,
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigB64 = crypto.createHmac('sha256', secret).update(signingInput).digest('base64url');
  return `${signingInput}.${sigB64}`;
}

function verifyJwt(token, expectedTyp, secret = getJwtSecret()) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  let header;
  let payload;
  try {
    header = base64UrlDecodeJson(headerB64);
    payload = base64UrlDecodeJson(payloadB64);
  } catch {
    return null;
  }

  if (header?.alg !== 'HS256' || header?.typ !== 'JWT') {
    return null;
  }

  const signingInput = `${headerB64}.${payloadB64}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(signingInput).digest();
  let actualSig;
  try {
    actualSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload?.iss !== TOKEN_ISSUER || payload?.typ !== expectedTyp) {
    return null;
  }
  if (typeof payload.exp !== 'number' || payload.exp <= now) {
    return null;
  }

  return payload;
}

/**
 * Sign a user session JWT for HttpOnly cookie storage.
 */
export function signSessionToken({ id, email, username }, ttlSeconds = DEFAULT_SESSION_TTL_SECONDS) {
  return signJwt(
    {
      typ: 'session',
      sub: id,
      email,
      username,
    },
    ttlSeconds
  );
}

/**
 * Verify a session JWT and return the claims, or null if invalid/expired.
 */
export function verifySessionToken(token) {
  const payload = verifyJwt(token, 'session');
  if (!payload || typeof payload.sub !== 'string') {
    return null;
  }
  return payload;
}

/**
 * Sign a short-lived, project-scoped WebSocket authorization ticket.
 */
export function signWsTicket({ userId, username, projectId, role }, ttlSeconds = DEFAULT_WS_TICKET_TTL_SECONDS) {
  return signJwt(
    {
      typ: 'ws-ticket',
      sub: userId,
      username,
      projectId,
      role,
    },
    ttlSeconds
  );
}

/**
 * Verify a WebSocket authorization ticket and return its scoped claims, or null.
 */
export function verifyWsTicket(ticket) {
  const payload = verifyJwt(ticket, 'ws-ticket');
  if (
    !payload ||
    typeof payload.sub !== 'string' ||
    typeof payload.projectId !== 'string' ||
    typeof payload.role !== 'string'
  ) {
    return null;
  }
  return payload;
}

/**
 * Parse an HTTP Cookie header string into a key-value map.
 */
export function parseCookies(cookieHeader) {
  const cookies = {};
  if (typeof cookieHeader !== 'string' || !cookieHeader.trim()) {
    return cookies;
  }

  for (const pair of cookieHeader.split(';')) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const rawVal = pair.slice(eqIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }

  return cookies;
}

/**
 * Build Set-Cookie header value for an HttpOnly session cookie.
 */
export function buildSessionCookieHeader(token, maxAgeSeconds = DEFAULT_SESSION_TTL_SECONDS) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

/**
 * Build Set-Cookie header value that immediately clears the session cookie.
 */
export function buildClearSessionCookieHeader() {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}
