import dotenv from 'dotenv';
import { createServerApp } from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const { app, server, wss, roomManager } = createServerApp();

server.listen(PORT, () => {
  console.log(`[Sync-Craft Server] HTTP & WebSocket gateway running on port ${PORT}`);
});

export { app, server, wss, roomManager };
