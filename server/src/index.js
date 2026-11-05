import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import { roomManager, setupConnection } from './features/collaboration/index.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

// Server health endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'sync-craft-server',
    activeRooms: roomManager.rooms.size
  });
});

// Diagnostic endpoint to inspect active collaborative rooms
app.get('/api/rooms', (req, res) => {
  res.json({
    rooms: roomManager.getStats()
  });
});

app.get('/api/rooms/:name', (req, res) => {
  const room = roomManager.getRoom(req.params.name);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  return res.json({
    name: room.name,
    connections: room.conns.size,
    awarenessClients: Array.from(room.awareness.getStates().keys())
  });
});

const server = http.createServer(app);

// Standalone WebSocket server with manual HTTP upgrade handling
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  try {
    const host = request.headers.host || `localhost:${PORT}`;
    const url = new URL(request.url, `http://${host}`);

    // Extract room name from query param (?room=...) or path (/ws/:room or /:room)
    let roomName = url.searchParams.get('room');
    if (!roomName) {
      const cleanPath = url.pathname.replace(/^\/ws\/?/, '').replace(/^\//, '');
      if (cleanPath && cleanPath !== 'health') {
        roomName = decodeURIComponent(cleanPath);
      }
    }

    if (!roomName) {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\nMissing room identifier');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request, roomName);
    });
  } catch (err) {
    console.error('[WebSocket Upgrade] Error during upgrade:', err);
    socket.destroy();
  }
});

wss.on('connection', (ws, request, roomName) => {
  const room = roomManager.getOrCreateRoom(roomName);
  setupConnection(ws, request, room);
});

server.listen(PORT, () => {
  console.log(`[Sync-Craft Server] HTTP & WebSocket gateway running on port ${PORT}`);
});

export { app, server, wss, roomManager };
