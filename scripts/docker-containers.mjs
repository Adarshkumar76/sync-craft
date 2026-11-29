import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/**
 * Declarative definition of local Docker containers required by Sync-Craft.
 * Matches server/.env.example defaults and existing container/volume names.
 */
const CONTAINERS = [
  {
    name: 'sync-craft-postgres',
    label: 'PostgreSQL',
    image: 'postgres:16-alpine',
    runArgs: [
      '-p', '5432:5432',
      '-e', 'POSTGRES_USER=user',
      '-e', 'POSTGRES_PASSWORD=password',
      '-e', 'POSTGRES_DB=sync_craft',
      '-v', 'sync_craft_pgdata:/var/lib/postgresql/data',
    ],
    checkReady: () => runDocker(['exec', 'sync-craft-postgres', 'pg_isready', '-U', 'user', '-d', 'sync_craft']),
  },
  {
    name: 'sync-craft-redis',
    label: 'Redis',
    image: 'redis:7-alpine',
    runArgs: [
      '-p', '6379:6379',
      '-v', 'sync_craft_redisdata:/data',
    ],
    checkReady: () => {
      const out = runDocker(['exec', 'sync-craft-redis', 'redis-cli', 'ping']);
      return out.trim() === 'PONG';
    },
  },
  {
    name: 'sync-craft-runner',
    label: 'Piston Sandbox',
    image: 'ghcr.io/engineer-man/piston',
    runArgs: [
      '-p', '2000:2000',
      '--privileged',
      '--restart', 'unless-stopped',
      '--dns', '8.8.8.8',
      '--add-host', 'release-assets.githubusercontent.com:185.199.110.133',
      '-v', 'sync_craft_piston:/piston',
      '--memory=1g',
      '--cpus=0.5',
      '--pids-limit=64',
    ],
    checkReady: async () => {
      const res = await fetch('http://localhost:2000/api/v2/runtimes');
      return res.ok;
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

async function waitForReady(container, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const ok = await container.checkReady();
      if (ok !== false) return;
    } catch {
      // Container service still booting; retry until deadline.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${container.label} (${container.name}) did not become ready within ${timeoutMs / 1000}s.`);
}

/**
 * Ensures all Sync-Craft Docker containers are created, running, and ready.
 */
export async function ensureContainersRunning() {
  assertDockerRunning();

  for (const container of CONTAINERS) {
    const state = getContainerState(container.name);

    if (state === 'running') {
      console.log(`[docker] ${container.label} (${container.name}) already running.`);
    } else if (state === 'paused') {
      console.log(`[docker] Unpausing ${container.label} (${container.name})...`);
      runDocker(['unpause', container.name], { capture: false });
    } else if (state !== null) {
      console.log(`[docker] Starting existing ${container.label} (${container.name})...`);
      runDocker(['start', container.name], { capture: false });
    } else {
      console.log(`[docker] Creating and starting ${container.label} (${container.name})...`);
      runDocker(
        ['run', '-d', '--name', container.name, ...container.runArgs, container.image],
        { capture: false }
      );
    }
  }

  console.log('[docker] Waiting for PostgreSQL, Redis, and Piston to become ready...');
  await Promise.all(CONTAINERS.map((container) => waitForReady(container)));
  console.log('[docker] All containers are healthy and ready.');
}

/**
 * Stops any running Sync-Craft Docker containers without removing their data volumes.
 */
export function stopContainers() {
  assertDockerRunning();

  const runningNames = CONTAINERS
    .map((c) => c.name)
    .filter((name) => getContainerState(name) === 'running');

  if (runningNames.length === 0) {
    console.log('[docker] No Sync-Craft containers are currently running.');
    return;
  }

  console.log(`[docker] Stopping: ${runningNames.join(', ')}...`);
  runDocker(['stop', ...runningNames], { capture: false });
  console.log('[docker] Containers stopped.');
}

/**
 * Prints the current Docker status for all Sync-Craft containers.
 */
export function printContainerStatus() {
  assertDockerRunning();
  runDocker(['ps', '-a', '--filter', 'name=sync-craft-'], { capture: false });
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
