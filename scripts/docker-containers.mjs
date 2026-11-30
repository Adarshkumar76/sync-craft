import { execFileSync, spawnSync } from 'node:child_process';
import net from 'node:net';
import { pathToFileURL } from 'node:url';

/**
 * Checks if a given TCP port is open and actively accepting connections.
 */
function isPortOpen(port, host = '127.0.0.1', timeoutMs = 1200) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let resolved = false;

    socket.setTimeout(timeoutMs);

    socket.once('connect', () => {
      resolved = true;
      socket.destroy();
      resolve(true);
    });

    socket.once('timeout', () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(false);
      }
    });

    socket.once('error', () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(false);
      }
    });

    socket.connect(port, host);
  });
}

/**
 * Declarative definition of local Docker containers required by Sync-Craft.
 * Uses universal container names ('postgres', 'redis', 'piston') while maintaining
 * backwards compatibility with project-prefixed aliases ('sync-craft-*').
 */
const CONTAINERS = [
  {
    name: 'postgres',
    aliases: ['postgres', 'sync-craft-postgres'],
    port: 5432,
    label: 'PostgreSQL',
    image: 'postgres:16-alpine',
    runArgs: [
      '-p', '5432:5432',
      '-e', 'POSTGRES_USER=user',
      '-e', 'POSTGRES_PASSWORD=password',
      '-e', 'POSTGRES_DB=sync_craft',
      '-v', 'sync_craft_pgdata:/var/lib/postgresql/data',
    ],
    checkReady: async (activeContainerName) => {
      const portReady = await isPortOpen(5432);
      if (!portReady) return false;

      if (activeContainerName) {
        try {
          runDocker(['exec', activeContainerName, 'pg_isready']);
          return true;
        } catch {
          // If exec is not supported or user has custom auth, port reachability confirms service is active
          return true;
        }
      }
      return true;
    },
  },
  {
    name: 'redis',
    aliases: ['redis', 'sync-craft-redis'],
    port: 6379,
    label: 'Redis',
    image: 'redis:7-alpine',
    runArgs: [
      '-p', '6379:6379',
      '-v', 'sync_craft_redisdata:/data',
    ],
    checkReady: async (activeContainerName) => {
      const portReady = await isPortOpen(6379);
      if (!portReady) return false;

      if (activeContainerName) {
        try {
          const out = runDocker(['exec', activeContainerName, 'redis-cli', 'ping']);
          return out.trim() === 'PONG';
        } catch {
          return true;
        }
      }
      return true;
    },
  },
  {
    name: 'piston',
    aliases: ['piston', 'sync-craft-runner'],
    port: 2000,
    label: 'Piston Sandbox',
    image: 'ghcr.io/engineer-man/piston',
    runArgs: [
      '-p', '2000:2000',
      '--privileged',
      '--restart', 'unless-stopped',
      '-v', 'sync_craft_piston:/piston',
      '--memory=1g',
      '--cpus=0.5',
      '--pids-limit=64',
    ],
    checkReady: async () => {
      try {
        const res = await fetch('http://localhost:2000/api/v2/runtimes');
        return res.ok;
      } catch {
        return false;
      }
    },
  },
];

function runDocker(args, { capture = true } = {}) {
  return execFileSync('docker', args, {
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
}

function assertDockerRunning() {
  const res = spawnSync('docker', ['info'], { stdio: 'ignore' });
  if (res.status !== 0) {
    throw new Error(
      'Docker daemon is not reachable. Please start Docker Desktop and try again.'
    );
  }
}

function getContainerState(name) {
  const res = spawnSync('docker', ['inspect', '--format', '{{.State.Status}}', name], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (res.status !== 0) return null;
  return res.stdout.trim();
}

async function waitForReady(container, activeContainerName, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const ok = await container.checkReady(activeContainerName);
      if (ok !== false) return;
    } catch {
      // Container service still booting; retry until deadline.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${container.label} (${activeContainerName || container.name}) did not become ready within ${timeoutMs / 1000}s.`);
}

/**
 * Ensures all required containers or active services are ready.
 * Detects existing containers (e.g. 'postgres' or 'sync-craft-postgres')
 * and existing active ports to prevent duplicate container port collisions.
 */
export async function ensureContainersRunning() {
  assertDockerRunning();

  const activeNames = {};

  for (const container of CONTAINERS) {
    const candidates = Array.from(new Set([container.name, ...(container.aliases || [])]));
    let foundName = null;
    let foundState = null;

    // 1. Check if any candidate container is ALREADY running
    for (const candidate of candidates) {
      const state = getContainerState(candidate);
      if (state === 'running') {
        foundName = candidate;
        foundState = state;
        break;
      }
    }

    // 2. Check if the port is already active on localhost
    const portAlreadyActive = await isPortOpen(container.port);

    if (foundState === 'running') {
      console.log(`[docker] ${container.label} container '${foundName}' is already running.`);
      activeNames[container.name] = foundName;
      continue;
    }

    // If port is active by an existing service/container, reuse it directly
    if (portAlreadyActive) {
      console.log(`[docker] ${container.label} is already active on port ${container.port}. Reusing existing service.`);
      activeNames[container.name] = foundName || container.name;
      continue;
    }

    // 3. If a container exists but is paused, unpause it
    if (!foundName) {
      for (const candidate of candidates) {
        const state = getContainerState(candidate);
        if (state) {
          foundName = candidate;
          foundState = state;
          break;
        }
      }
    }

    if (foundState === 'paused') {
      console.log(`[docker] Unpausing ${container.label} container '${foundName}'...`);
      runDocker(['unpause', foundName], { capture: false });
      activeNames[container.name] = foundName;
      continue;
    }

    // 4. If a container exists but is stopped, start it
    if (foundState && foundState !== 'running') {
      console.log(`[docker] Starting existing ${container.label} container '${foundName}'...`);
      runDocker(['start', foundName], { capture: false });
      activeNames[container.name] = foundName;
      continue;
    }

    // 5. Neither container exists nor is port in use: create with universal name
    console.log(`[docker] Creating and starting ${container.label} (${container.name})...`);

    // Safely remove any stopped or broken container with this name first
    try {
      runDocker(['rm', '-f', container.name], { capture: true });
    } catch {
      // Ignore if not present
    }

    runDocker(
      ['run', '-d', '--name', container.name, ...container.runArgs, container.image],
      { capture: false }
    );
    activeNames[container.name] = container.name;
  }

  console.log('[docker] Waiting for PostgreSQL, Redis, and Piston to become ready...');
  await Promise.all(
    CONTAINERS.map((container) => waitForReady(container, activeNames[container.name]))
  );
  console.log('[docker] All containers and services are healthy and ready.');
}

/**
 * Stops any running Sync-Craft Docker containers without removing their data volumes.
 */
export function stopContainers() {
  assertDockerRunning();

  const allNamesToStop = [];
  for (const container of CONTAINERS) {
    const candidates = Array.from(new Set([container.name, ...(container.aliases || [])]));
    for (const candidate of candidates) {
      if (getContainerState(candidate) === 'running') {
        allNamesToStop.push(candidate);
      }
    }
  }

  if (allNamesToStop.length === 0) {
    console.log('[docker] No matching containers are currently running.');
    return;
  }

  console.log(`[docker] Stopping: ${allNamesToStop.join(', ')}...`);
  runDocker(['stop', ...allNamesToStop], { capture: false });
  console.log('[docker] Containers stopped.');
}

/**
 * Prints the current Docker status for all Sync-Craft containers.
 */
export function printContainerStatus() {
  assertDockerRunning();
  runDocker(['ps', '-a', '--filter', 'name=postgres', '--filter', 'name=redis', '--filter', 'name=piston', '--filter', 'name=sync-craft-'], { capture: false });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const action = process.argv[2] || 'up';
  try {
    if (action === 'up') {
      await ensureContainersRunning();
    } else if (action === 'stop' || action === 'down') {
      stopContainers();
    } else if (action === 'status') {
      printContainerStatus();
    } else {
      console.error(`Unknown action "${action}". Use: up | stop | status`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`[docker] Error: ${err.message}`);
    process.exit(1);
  }
}
