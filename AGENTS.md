# AGENTS.md - Master Development Directives for Sync-Craft

## 1. Project Mission & Identity

You are building **Sync-Craft**: an offline-first, browser-based, real-time collaborative IDE featuring multi-file project management, deterministic CRDT conflict resolution, in-browser terminal streaming, and a sandboxed multi-language execution engine.

## 2. Architecture Boundaries (Non-Negotiable)

1. **Monorepo Separation**
   - `client/`: Next.js App Router, React, Tailwind CSS, Monaco Editor, Xterm.js.
   - `server/`: Long-running Node.js process, Express, `ws`, Yjs room manager, Docker/Piston execution proxy.
   - **RULE:** Never place a persistent WebSocket server inside Next.js API routes (`app/api/*`).
2. **SSR Invariant**
   - `window`, `document`, `navigator`, and `indexedDB` do not exist during server rendering.
   - Monaco Editor, `y-monaco`, `y-indexeddb`, and Xterm.js must be loaded dynamically with `{ ssr: false }`.
3. **CRDT Wire Protocol Invariant**
   - Yjs state updates and state vectors are binary `Uint8Array` payloads.
   - Never convert Yjs updates to JSON strings.
   - WebSockets must use `binaryType = 'arraybuffer'` for binary routing.
4. **Isolated Undo/Redo**
   - Do not rely on Monaco's default collaborative undo behavior.
   - Use `Y.UndoManager` with `trackedOrigins: new Set([yDoc.clientID])`.
5. **Zero-Cost Constraint**
   - Code execution must use the self-hosted open-source Piston Docker container or WebAssembly.
   - Do not introduce paid third-party execution APIs.

## 3. Technology Matrix

- Framework: Next.js 14+ (App Router, TypeScript)
- Editor: `@monaco-editor/react`
- CRDT: `yjs`, `y-monaco`, `y-websocket`, `y-indexeddb`, `y-protocols`
- Terminal: `@xterm/xterm`, `@xterm/addon-fit`
- Backend: Node.js, Express, `ws`
- Database: PostgreSQL with Prisma, using `content` TEXT and `crdt_state` BYTEA storage
- Cache/PubSub: Upstash Redis or local Redis
- Sandbox: `ghcr.io/engineer-man/piston`

## 4. Agent Working Rules

- Work one roadmap task at a time.
- Before implementing a task, inspect the relevant architecture and gotcha sections.
- After implementing a task, run the verification stated in `docs/09_TASK_ROADMAP.md`.
- Do not mark a task complete without a reproducible verification result.
- Preserve the client/server boundary.
- Avoid adding a dependency or architectural subsystem unless required by the supplied specifications.
- When source specifications conflict, stop and identify the conflict instead of silently choosing an unrelated architecture.
- Keep changes scoped and traceable to the roadmap phase.
- Prefer small commits that correspond to roadmap tasks.

## 5. Definition of Done

A roadmap task is done when:

1. The requested files/components exist.
2. The behavior described by the task is implemented.
3. The task's verification condition passes.
4. No architectural invariant in this file has been violated.
5. Related documentation is updated when the implementation materially changes a documented interface.

## 6. Additional Non-Negotiable Build Rules

1. **True Offline Monaco**: Monaco worker assets must be served from local application assets. Do not introduce a runtime dependency on a CDN for editor startup.
2. **Whole-Workspace Execution**: `/api/execute` must receive all required workspace files plus an explicit entrypoint. Never reduce a multi-file project to only the active tab.
3. **Authorization Before Collaboration**: A workspace URL alone is not authorization. Validate membership or a valid guest-claim token before allowing durable project access or WebSocket room participation.
4. **Export Completeness**: ZIP export must traverse the full synchronized file tree.
5. **Preview Isolation**: Live web previews must be isolated from editor/API privileges and must not expose authentication or collaboration credentials.
6. **AI Is a Peer**: AI-generated code must enter Yjs through the AI peer identity and incremental CRDT operations. Do not replace whole documents with streamed strings.
7. **Verification Required**: An AI coding agent must run the verification attached to each roadmap task before checking the task off.

## 7. Modular/Feature-Based Architecture & Strict Testing Invariants

1. **Strict Feature-Based Modular Architecture**:
   - The entire codebase across both `client/` and `server/` must be structured modularly by feature/domain.
   - Avoid flat, sprawling folders. Group related controllers, models, services, components, and hooks under their corresponding domain feature directory (e.g., `features/collaboration/`, `features/execution/`, `features/persistence/`, `features/editor/`, `features/terminal/`, `features/chaos/`).
2. **Strict Test Integrity (No Assertion Weakening)**:
   - Tests must be strict, rigorous, and exhaustive.
   - Never weaken, relax, or remove assertions simply to force a test to pass.
   - If a test fails, you must diagnose the root cause, determine why the requirement was violated, and correct the implementation to strictly satisfy the test.
3. **Modular Test Naming & Folder Organization**:
   - Test files must mirror the modular feature structure (e.g., `tests/collaboration/roomManager.test.js`, `tests/collaboration/crdtSync.test.js`, `tests/collaboration/awareness.test.js`).
   - Do not create generic, monolithic test names such as `verify-phase1.js`. Name each test file after the exact feature behavior it validates.
