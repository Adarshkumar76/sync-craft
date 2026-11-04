# Contributing to Sync-Craft

Thank you for your interest in contributing to Sync-Craft. This document outlines our development process, architectural rules, code quality standards, and pull request workflow.

---

## Code of Conduct

All contributors and maintainers are expected to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). Please read it before participating in discussions or submitting code.

---

## Non-Negotiable Architectural Invariants

Before writing code, review the core invariants established in `AGENTS.md` and `docs/02_ARCHITECTURE.md`:

1. **Client / Server Monorepo Separation**:
   - `client/`: Next.js App Router, React, Tailwind CSS, Monaco Editor, Xterm.js.
   - `server/`: Standalone Node.js process, Express, `ws`, Yjs room manager, Piston proxy, Prisma.
   - **Rule**: Never place a persistent WebSocket server or stateful room manager inside Next.js API routes (`app/api/*`).
2. **SSR Invariant**:
   - Browser globals (`window`, `document`, `navigator`, `indexedDB`) do not exist during Next.js server rendering.
   - Monaco Editor, `y-monaco`, `y-indexeddb`, and Xterm.js must be loaded dynamically using `{ ssr: false }`.
3. **CRDT Binary Wire Protocol**:
   - Yjs state updates and state vectors are binary `Uint8Array` payloads.
   - Never serialize Yjs updates to JSON strings or parse them back.
   - WebSocket client connections must enforce `ws.binaryType = 'arraybuffer'`.
4. **Isolated Undo/Redo**:
   - Do not use Monaco's default collaborative undo stack.
   - Use `Y.UndoManager` configured with `trackedOrigins: new Set([yDoc.clientID])` so a user only reverses their own edits.
5. **Zero-Cost Local Execution**:
   - Code execution is powered strictly by the self-hosted open-source Piston Docker container (`localhost:2000`).
   - Do not introduce paid third-party execution APIs.
6. **Strict Monochrome Minimalist UI**:
   - The user interface must use a distraction-free monochrome palette: white and neutral shades of white for light mode, black and dark charcoal for dark mode.
   - No purple, indigo, or glowing neon gradients.
   - Typography uses **Urbanist** for display/UI and **IBM Plex Mono** or **JetBrains Mono** for code. Do not introduce generic Inter or Roboto defaults.
   - Avoid generic 3-column feature cards with floating icons. Use asymmetric grids, overlapping panes, and clean functional typography.

---

## Development Workflow

### 1. Fork & Clone
Fork the repository on GitHub, then clone your fork locally:

```bash
git clone https://github.com/<your-username>/sync-craft.git
cd sync-craft
```

### 2. Install Dependencies
Install dependencies across all workspaces using npm:

```bash
npm run install:all
```

### 3. Configure Local Environments
Copy the canonical `.env.example` templates:

```bash
cp client/.env.example client/.env.local
cp server/.env.example server/.env
```

### 4. Boot Local Infrastructure
Run the Piston sandbox container and verify language runtimes:

```bash
docker run -d \
  --name sync-craft-runner \
  -p 2000:2000 \
  --privileged \
  --memory="256m" \
  --cpus="0.5" \
  --pids-limit=64 \
  ghcr.io/engineer-man/piston

docker exec -it sync-craft-runner piston-cli install python
docker exec -it sync-craft-runner piston-cli install node
docker exec -it sync-craft-runner piston-cli install gcc
```

Run database migrations:
```bash
cd server
npx prisma migrate dev --name init
cd ..
```

### 5. Create a Feature Branch
Use descriptive branch prefixes:

* `feat/` for new features (e.g. `feat/websocket-room-manager`)
* `fix/` for bug fixes (e.g. `fix/indexeddb-reconnection-buffer`)
* `docs/` for documentation updates (e.g. `docs/api-specifications`)
* `refactor/` for code refactoring without behavior change

```bash
git checkout -b feat/your-feature-name
```

---

## Verification Before Submitting

Every pull request must pass the following checks locally:

```bash
# Check client TypeScript types and lint
cd client
npm run lint
npm run build
cd ..

# Verify server boots cleanly
cd server
npm test # if tests are defined
cd ..
```

### Definition of Done
A pull request will only be merged when:
1. The requested files and components exist in their respective directories.
2. The behavior matches the roadmap specification in `docs/09_TASK_ROADMAP.md`.
3. No architectural boundary in `AGENTS.md` is violated.
4. Changes are verified with a reproducible test result.
5. Related documentation in `docs/` is updated if any interface or model was modified.

---

## Pull Request Guidelines

1. **Title**: Follow conventional commit conventions:
   - `feat: add debounced snapshot worker for PostgreSQL`
   - `fix: resolve Monaco URI model cache leak on tab close`
   - `docs: update database schema for workspace invites`
2. **Description**:
   - Clearly explain the problem addressed and the technical solution.
   - Reference any related issue number (`Fixes #123`).
   - Include reproduction or verification steps.
3. **Commit Scope**: Keep commits small, logical, and focused on a single task. Avoid mixing refactors with feature changes.

Thank you for helping build an offline-first collaborative future!

