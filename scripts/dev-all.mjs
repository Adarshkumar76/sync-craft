import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ensureContainersRunning } from './docker-containers.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONCURRENTLY_BIN = path.join(
  ROOT_DIR,
  'node_modules',
  'concurrently',
  'dist',
  'bin',
  'concurrently.js'
);

async function main() {
  await ensureContainersRunning();

  console.log('[sync-craft] Starting backend (server) and frontend (client)...');

  const child = spawn(
    process.execPath,
    [
      CONCURRENTLY_BIN,
      '-n',
      'SERVER,CLIENT',
      '-c',
      'blue,green',
      'npm run dev --prefix server',
      'npm run dev --prefix client',
    ],
    {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    }
  );

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      if (!child.killed) {
        child.kill(signal);
      }
    });
  }

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(`[sync-craft] Startup failed: ${err.message}`);
  process.exit(1);
});
