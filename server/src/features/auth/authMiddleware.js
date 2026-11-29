import { parseCookies, SESSION_COOKIE_NAME, verifySessionToken } from './token.js';

/**
 * Extract the raw session token from either the HttpOnly cookie or Authorization header.
 */
export function extractSessionToken(req) {
  const cookies = parseCookies(req.headers?.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }

  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim();
  }

  return null;
}

/**
 * Authenticate the current HTTP request against JWT claims and database user existence.
 */
export async function authenticateRequest(req, prisma) {
  const token = extractSessionToken(req);
  if (!token) {
    return null;
  }

  const claims = verifySessionToken(token);
  if (!claims) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: {
      id: true,
      email: true,
      username: true,
      createdAt: true,
    },
  });

  return user || null;
}

/**
 * Express middleware enforcing a valid authenticated session.
 */
export function createRequireAuth(prisma) {
  return async function requireAuth(req, res, next) {
    try {
      const user = await authenticateRequest(req, prisma);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      req.user = user;
      return next();
    } catch (err) {
      console.error('[Auth] Middleware verification error:', err);
      return res.status(500).json({ error: 'Authentication verification failed' });
    }
  };
}
