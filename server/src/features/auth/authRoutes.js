import express from 'express';
import { hashPassword, verifyPassword } from './password.js';
import {
  signSessionToken,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
} from './token.js';
import { createRequireAuth } from './authMiddleware.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_-]{3,32}$/;

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
  };
}

/**
 * Express router providing registration, login, logout, and session inspection.
 */
export function createAuthRouter(prisma) {
  const router = express.Router();
  const requireAuth = createRequireAuth(prisma);

  router.post('/register', async (req, res) => {
    try {
      const rawEmail = req.body?.email;
      const rawUsername = req.body?.username;
      const password = req.body?.password;

      const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
      const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';

      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Valid email address is required' });
      }
      if (!USERNAME_RE.test(username)) {
        return res.status(400).json({
          error: 'Username must be 3-32 characters using letters, numbers, underscores, or hyphens',
        });
      }
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: 'Password must be between 8 and 128 characters' });
      }

      const existing = await prisma.user.findFirst({
        where: {
          OR: [{ email }, { username }],
        },
        select: { id: true, email: true, username: true },
      });

      if (existing) {
        const field = existing.email === email ? 'Email' : 'Username';
        return res.status(409).json({ error: `${field} is already registered` });
      }

      const passwordHash = hashPassword(password);
      const user = await prisma.user.create({
        data: {
          email,
          username,
          passwordHash,
        },
      });

      const token = signSessionToken(user);
      res.setHeader('Set-Cookie', buildSessionCookieHeader(token));
      return res.status(201).json({ user: sanitizeUser(user) });
    } catch (err) {
      if (err?.code === 'P2002') {
        return res.status(409).json({ error: 'Email or username is already registered' });
      }
      console.error('[Auth] Register error:', err);
      return res.status(500).json({ error: 'Failed to register user' });
    }
  });

  router.post('/login', async (req, res) => {
    try {
      const rawEmail = req.body?.email;
      const password = req.body?.password;

      const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(email) || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = signSessionToken(user);
      res.setHeader('Set-Cookie', buildSessionCookieHeader(token));
      return res.status(200).json({ user: sanitizeUser(user) });
    } catch (err) {
      console.error('[Auth] Login error:', err);
      return res.status(500).json({ error: 'Failed to authenticate user' });
    }
  });

  router.post('/logout', (_req, res) => {
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader());
    return res.status(200).json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({ user: req.user });
  });

  return router;
}
