import dotenv from 'dotenv';
import { createServerApp } from './app.js';
import { getPrismaClient } from './features/persistence/index.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const { app, server, wss, roomManager, snapshotWorker, previewManager } = createServerApp();

snapshotWorker.start();

server.listen(PORT, () => {
  console.log(`[Sync-Craft Server] HTTP & WebSocket gateway running on port ${PORT}`);
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[Sync-Craft Server] Received ${signal}. Flushing dirty rooms...`);
  snapshotWorker.stop();

  try {
    const result = await snapshotWorker.flushAll();
    console.log(
      `[Sync-Craft Server] Snapshot flush complete (flushed: ${result.flushed}, failed: ${result.failed}).`
    );
  } catch (err) {
    console.error('[Sync-Craft Server] Error during shutdown snapshot flush:', err);
  }

  try {
    await previewManager.stopAll();
    wss.close();
    await new Promise((resolve) => server.close(resolve));
    const prisma = getPrismaClient();
    await prisma.$disconnect();
  } catch (err) {
    console.error('[Sync-Craft Server] Error closing server resources:', err);
  }

  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export { app, server, wss, roomManager, snapshotWorker, previewManager };
