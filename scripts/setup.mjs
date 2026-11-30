import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ensureContainersRunning } from './docker-containers.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_DIR = path.join(ROOT_DIR, 'server');
const CLIENT_DIR = path.join(ROOT_DIR, 'client');

/**
 * Standard languages provisioned for Sync-Craft execution sandbox.
 */
const REQUIRED_RUNTIMES = [
  { lang: 'gcc', ver: '10.2.0', label: 'C / C++ (GCC 10.2.0)', checkAlias: 'gcc' },
  { lang: 'python', ver: '3.10.0', label: 'Python (3.10.0)', checkAlias: 'python' },
  { lang: 'node', ver: '20.11.1', label: 'JavaScript / Node.js (20.11.1)', checkAlias: 'javascript' },
  { lang: 'typescript', ver: '5.0.3', label: 'TypeScript (5.0.3)', checkAlias: 'typescript' },
  { lang: 'java', ver: '15.0.2', label: 'Java (OpenJDK 15.0.2)', checkAlias: 'java' },
];

function log(step, msg) {
  console.log(`[setup] [${step}] ${msg}`);
}

function run(cmd, cwd = ROOT_DIR) {
  return execSync(cmd, { cwd, stdio: 'inherit' });
}

function runSilent(cmd, cwd = ROOT_DIR) {
  try {
    return execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  } catch {
    return null;
  }
}

/**
 * 1. Environment files scaffolding.
 */
function ensureEnvFiles() {
  log('1/5', 'Checking environment configuration files...');

  // server/.env
  const serverEnv = path.join(SERVER_DIR, '.env');
  const serverEnvExample = path.join(SERVER_DIR, '.env.example');
  if (!fs.existsSync(serverEnv)) {
    if (fs.existsSync(serverEnvExample)) {
      let content = fs.readFileSync(serverEnvExample, 'utf8');
      const secret = crypto.randomBytes(32).toString('hex');
      content = content.replace(/JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
      if (!content.includes('JWT_SECRET=')) {
        content += `\nJWT_SECRET=${secret}\n`;
      }
      fs.writeFileSync(serverEnv, content, 'utf8');
      log('1/5', 'Created server/.env with generated secure JWT_SECRET.');
    }
  } else {
    // Ensure JWT_SECRET is present and at least 32 chars
    let content = fs.readFileSync(serverEnv, 'utf8');
    const match = content.match(/JWT_SECRET=(.+)/);
    if (!match || match[1].trim().length < 32) {
      const secret = crypto.randomBytes(32).toString('hex');
      if (match) {
        content = content.replace(/JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
      } else {
        content += `\nJWT_SECRET=${secret}\n`;
      }
      fs.writeFileSync(serverEnv, content, 'utf8');
      log('1/5', 'Updated server/.env with secure 64-character JWT_SECRET.');
    }
  }

  // client/.env.local
  const clientEnv = path.join(CLIENT_DIR, '.env.local');
  const clientEnvExample = path.join(CLIENT_DIR, '.env.example');
  if (!fs.existsSync(clientEnv) && fs.existsSync(clientEnvExample)) {
    fs.copyFileSync(clientEnvExample, clientEnv);
    log('1/5', 'Created client/.env.local from .env.example.');
  }

  log('1/5', '✔ Environment files verified.');
}

/**
 * 2. Dependencies installation & asset preparation.
 */
function installDependencies() {
  log('2/5', 'Installing workspace dependencies...');

  log('2/5', 'Installing root dependencies...');
  run('npm install', ROOT_DIR);

  log('2/5', 'Installing server dependencies & generating Prisma Client...');
  run('npm install --prefix server', ROOT_DIR);
  run('npm run prisma:generate --prefix server', ROOT_DIR);

  log('2/5', 'Installing client dependencies & copying offline Monaco assets...');
  run('npm install --prefix client', ROOT_DIR);
  run('node client/scripts/copy-monaco.mjs', ROOT_DIR);

  log('2/5', '✔ Dependencies and offline Monaco assets ready.');
}

/**
 * 3. Docker containers verification & launch.
 */
async function setupDockerContainers() {
  log('3/5', 'Verifying Docker daemon & spinning up containers...');
  await ensureContainersRunning();
  log('3/5', '✔ PostgreSQL, Redis, and Piston containers are healthy.');
}

/**
 * Detects the active Piston container name (piston or sync-craft-runner).
 */
function getActivePistonContainer() {
  const candidates = ['piston', 'sync-craft-runner'];
  for (const name of candidates) {
    const res = spawnSync('docker', ['inspect', '--format', '{{.State.Status}}', name], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (res.status === 0 && res.stdout.trim() === 'running') {
      return name;
    }
  }
  return 'piston';
}

/**
 * Downloads a file to a destination using curl or Node fetch.
 */
async function downloadFile(url, destPath) {
  try {
    // Try curl first (handles large redirects smoothly)
    const res = spawnSync('curl.exe', ['-L', '-s', '-o', destPath, url], { stdio: 'inherit' });
    if (res.status === 0 && fs.existsSync(destPath) && fs.statSync(destPath).size > 1000) {
      return true;
    }
  } catch {
    // Fallback to fetch below
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(destPath, buffer);
  return true;
}

/**
 * 4. Provision language runtimes in Piston sandbox.
 */
async function setupSandboxRuntimes() {
  log('4/5', 'Checking sandbox language runtimes...');

  const pistonContainer = getActivePistonContainer();
  let installed = [];
  try {
    const res = await fetch('http://localhost:2000/api/v2/runtimes');
    if (res.ok) {
      installed = await res.json();
    }
  } catch {
    // Container might still be initializing
  }

  const hasRuntime = (checkAlias) => {
    return installed.some((r) => {
      const aliases = r.aliases || [];
      return r.language === checkAlias || aliases.includes(checkAlias) || r.runtime === checkAlias;
    });
  };

  const missing = REQUIRED_RUNTIMES.filter((r) => !hasRuntime(r.checkAlias));

  if (missing.length === 0) {
    log('4/5', '✔ All required language runtimes are already installed in Piston.');
    return;
  }

  log('4/5', `Installing ${missing.length} runtime(s): ${missing.map((m) => m.label).join(', ')}...`);

  for (const target of missing) {
    const filename = `${target.lang}-${target.ver}.pkg.tar.gz`;
    const url = `https://github.com/engineer-man/piston/releases/download/pkgs/${filename}`;
    const tmpFile = path.join(os.tmpdir(), filename);

    try {
      log('4/5', `Downloading ${target.label}...`);
      await downloadFile(url, tmpFile);

      log('4/5', `Extracting ${target.label} into ${pistonContainer}...`);
      run(`docker cp "${tmpFile}" ${pistonContainer}:/tmp/${filename}`);
      run(`docker exec ${pistonContainer} mkdir -p /piston/packages/${target.lang}/${target.ver}`);
      run(`docker exec ${pistonContainer} tar -xzf /tmp/${filename} -C /piston/packages/${target.lang}/${target.ver}`);
      run(`docker exec ${pistonContainer} touch /piston/packages/${target.lang}/${target.ver}/.ppman-installed`);
      runSilent(`docker exec ${pistonContainer} rm -f /tmp/${filename}`);
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
      log('4/5', `✔ ${target.label} installed successfully.`);
    } catch (err) {
      log('4/5', `⚠ Could not install ${target.label}: ${err.message}`);
    }
  }

  log('4/5', `Reloading ${pistonContainer} to register new runtimes...`);
  runSilent(`docker restart ${pistonContainer}`);

  // Brief pause for Piston to boot
  await new Promise((r) => setTimeout(r, 2000));
  log('4/5', '✔ Sandbox execution runtimes verified.');
}

/**
 * 5. Database Schema push (best-effort).
 */
function syncDatabaseSchema() {
  log('5/5', 'Synchronizing PostgreSQL database schema...');
  try {
    run('npm run prisma:push --prefix server', ROOT_DIR);
    log('5/5', '✔ Database schema synchronized with PostgreSQL.');
  } catch {
    log('5/5', 'ℹ Note: Database tables could not be automatically synced (verify DATABASE_URL in server/.env).');
  }
}

async function main() {
  console.log('\n==================================================');
  console.log('   Sync-Craft Complete Workspace Setup');
  console.log('==================================================\n');

  ensureEnvFiles();
  installDependencies();
  await setupDockerContainers();
  await setupSandboxRuntimes();
  syncDatabaseSchema();

  console.log('\n==================================================');
  console.log('   ✔ Sync-Craft Setup Completed Successfully!');
  console.log('==================================================\n');
  console.log('To start the entire application (Backend + Frontend + Sandbox):');
  console.log('   npm start\n');
  console.log('Frontend: http://localhost:3000');
  console.log('Backend:  http://localhost:5000');
  console.log('Sandbox:  http://localhost:2000\n');
}

main().catch((err) => {
  console.error(`\n[setup] Setup failed: ${err.message}`);
  process.exit(1);
});
