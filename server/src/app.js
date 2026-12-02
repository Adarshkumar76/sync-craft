import express from 'express';
import http from 'node:http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { WebSocketServer } from 'ws';
import {
  roomManager as defaultRoomManager,
  setupConnection,
  parseWorkspaceRoomName,
  authorizeRoomUpgrade,
} from './features/collaboration/index.js';
import { createAuthRouter, createRequireAuth } from './features/auth/index.js';
import {
  createProjectRouter,
  createInviteRouter,
  findProjectMembership,
} from './features/projects/index.js';
import {
  getPrismaClient,
  hydrateRoom,
  SnapshotWorker,
} from './features/persistence/index.js';
import { PreviewManager, createPreviewRouter } from './features/preview/index.js';

function rejectUpgrade(socket, statusCode, reason) {
  const statusText =
    statusCode === 401
      ? 'Unauthorized'
      : statusCode === 403
        ? 'Forbidden'
        : statusCode === 500
          ? 'Internal Server Error'
          : 'Bad Request';
  socket.write(`HTTP/1.1 ${statusCode} ${statusText}\r\nConnection: close\r\n\r\n${reason}`);
  socket.destroy();
}

/**
 * Create the configured Express + HTTP + WebSocket server instance.
 * Supports dependency injection of prisma, roomManager, and snapshotWorker for isolated test suites.
 */
export function createServerApp({
  prisma = getPrismaClient(),
  roomManager = defaultRoomManager,
  snapshotWorker = null,
  previewManager = null,
  corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000',
} = {}) {
  const app = express();
  const requireAuth = createRequireAuth(prisma);
  const worker = snapshotWorker || new SnapshotWorker({ prisma, roomManager });
  const preview = previewManager || new PreviewManager({ prisma, roomManager });

  roomManager.setOnRoomEmpty((room) => worker.flushRoom(room.name));

  // ── Security headers (helmet) ──────────────────────────────────────────────
  // Disable contentSecurityPolicy here; Next.js client sets its own CSP via
  // next.config.mjs. Only the API server headers need to be set.
  app.use(
    helmet({
      contentSecurityPolicy: false, // API-only server; no HTML to protect
      crossOriginEmbedderPolicy: false, // Not embedding resources
    })
  );

  // ── CORS ──────────────────────────────────────────────────────────────────
  app.use(cors({ origin: corsOrigin, credentials: true }));

  // ── Body parsing – explicit 16 KB limit prevents memory-exhaustion via
  //    oversized JSON payloads ─────────────────────────────────────────────
  app.use(express.json({ limit: '16kb' }));

  // ── Rate limiting ─────────────────────────────────────────────────────────
  // Auth endpoints: 20 requests / 15 min per IP to slow brute-force
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later' },
  });

  // General API: 300 requests / minute per IP
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later' },
  });

  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/', apiLimiter);

  // Public health endpoint (exposes service liveness only)
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'sync-craft-server',
    });
  });

  // Feature-scoped REST APIs
  app.use('/api/auth', createAuthRouter(prisma));
  app.use('/api/projects', createProjectRouter(prisma, { roomManager }));
  app.use('/api/projects/:id/preview', createPreviewRouter(prisma, preview));
  app.use('/api/invites', createInviteRouter(prisma));

  // Protected diagnostic room endpoints filtered strictly to caller's projects
  app.get('/api/rooms', requireAuth, async (req, res) => {
    try {
      const stats = roomManager.getStats();
      const accessible = [];

      for (const entry of stats) {
        const parsed = parseWorkspaceRoomName(entry.room);
        if (!parsed) continue;
        const membership = await findProjectMembership(prisma, parsed.projectId, req.user.id);
        if (membership) {
          accessible.push(entry);
        }
      }

      return res.json({ rooms: accessible });
    } catch (err) {
      console.error('[Rooms] Failed to inspect rooms:', err);
      return res.status(500).json({ error: 'Failed to inspect rooms' });
    }
  });

  app.get('/api/rooms/:name', requireAuth, async (req, res) => {
    try {
      const parsed = parseWorkspaceRoomName(req.params.name);
      if (!parsed) {
        return res.status(400).json({ error: 'Invalid room identifier' });
      }

      const membership = await findProjectMembership(prisma, parsed.projectId, req.user.id);
      if (!membership) {
        return res.status(403).json({ error: 'Workspace access denied' });
      }

      const room = roomManager.getRoom(req.params.name);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      return res.json({
        name: room.name,
        connections: room.conns.size,
        awarenessClients: Array.from(room.awareness.getStates().keys()),
      });
    } catch (err) {
      console.error('[Rooms] Failed to inspect room:', err);
      return res.status(500).json({ error: 'Failed to inspect room' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', async (request, socket, head) => {
    try {
      const host = request.headers.host || 'localhost:5000';
      const url = new URL(request.url, `http://${host}`);

      let roomName = url.searchParams.get('room');
      if (!roomName) {
        const cleanPath = url.pathname.replace(/^\/ws\/?/, '').replace(/^\//, '');
        if (cleanPath && cleanPath !== 'health') {
          roomName = decodeURIComponent(cleanPath);
        }
      }

      if (!roomName) {
        rejectUpgrade(socket, 400, 'Missing room identifier');
        return;
      }

      const authResult = await authorizeRoomUpgrade(request, url, roomName, prisma);
      if (!authResult.ok) {
        rejectUpgrade(socket, authResult.status, authResult.reason);
        return;
      }

      const room = roomManager.getOrCreateRoom(roomName);
      worker.attachRoom(room);
      await hydrateRoom(room, prisma);

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, room, authResult.authContext);
      });
    } catch (err) {
      console.error('[WebSocket Upgrade] Error during upgrade:', err);
      if (!socket.destroyed) {
        socket.destroy();
      }
    }
  });

  wss.on('connection', (ws, request, room, authContext) => {
    setupConnection(ws, request, room, authContext, roomManager);
  });

  return { app, server, wss, roomManager, snapshotWorker: worker, previewManager: preview };
}
