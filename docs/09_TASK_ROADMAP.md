# Phased Task Roadmap for AI Agent Execution - Sync-Craft

This roadmap is sequential. An AI coding agent must complete and verify each phase before moving to the next.

## Phase 0: Project Setup & Monorepo Initialization

- [ ] Task 0.1: Create root `package.json` with `concurrently` to link client and server development commands.
- [ ] Task 0.2: Initialize `client/` using Next.js 14+ App Router, TypeScript, and Tailwind CSS. Install the specified editor, CRDT, terminal, icon, ZIP, and testing dependencies.
- [ ] Task 0.3: Initialize `server/` with Node.js, Express, `ws`, Yjs protocol helpers, CORS, dotenv, and Prisma.
- [ ] Task 0.4: Boot the local Piston container and verify `http://localhost:2000/api/v2/runtimes`.
- [ ] Task 0.5: Environment Variable Scaffolding: commit `client/.env.example` and `server/.env.example` with the canonical variable names and local defaults.

## Phase 1: Standalone WebSocket Gateway

- [ ] Task 1.1: Create `server/src/index.js` with an HTTP server and WebSocket upgrade handling.
- [ ] Task 1.2: Create `server/src/websocket/roomManager.js` with Yjs binary synchronization and room management.
- [ ] Task 1.3: Create awareness handling for cursors and presence without durable database writes.
- [ ] Verification: two raw clients can exchange binary Yjs updates and awareness state.

## Phase 2: Dynamic Client Editor Core

- [ ] Task 2.1: Build `client/components/editor/EditorContainer.tsx` using dynamic import and `ssr: false`.
- [ ] Task 2.2: Configure Monaco assets for local/offline worker loading and verify that no CDN is required.
- [ ] Task 2.3: Build `client/components/editor/MonacoWorkspace.tsx` and bind Monaco to Yjs through `MonacoBinding`.
- [ ] Task 2.4: Add comprehensive lifecycle cleanup for Y.Doc, IndexedDB provider, WebSocket provider, and Monaco binding.
- [ ] Task 2.5: Add `Y.UndoManager` scoped to the local client ID.
- [ ] Task 2.6: Add IndexedDB offline persistence and verify that edits survive reload while offline.
- [ ] Task 2.7: Monaco URI Model Caching: reuse stable `file://` models and preserve cursor, selection, scroll, and undo state across tab switches.
- [ ] Task 2.8: Multi-File WebSocket Connection Control: keep one background workspace connection and lazily swap active-file providers; verify opening ten files does not create ten permanent sockets.

## Phase 3: Authentication & Workspace Access

- [ ] Task 3.1: Implement user authentication with the selected lightweight NextAuth/JWT flow and secure server-side session validation.
- [ ] Task 3.2: Create `/dashboard` with separate `My Projects` and `Shared with Me` sections.
- [ ] Task 3.3: Create `/invite/[token]` to validate invite tokens, claim/bind a collaborator to `project_members`, and redirect into the workspace.
- [ ] Task 3.4: Enforce project membership checks in HTTP API routes and WebSocket room joins.

## Phase 4: PostgreSQL Two-Tier Persistence and Prisma

- [ ] Task 4.1: Implement `User`, `Project`, `ProjectMember`, and `WorkspaceFile` in Prisma and run migrations.
- [ ] Task 4.2: Hydrate rooms from `workspace_files.crdt_state` when a room is first opened.
- [ ] Task 4.3: Build a debounced snapshot worker that queues dirty files and flushes every 15 to 30 seconds plus on room shutdown.
- [ ] Verification: restart the backend and confirm document state remains available.

## Phase 5: Virtual File System and Workspace Features

- [ ] Task 5.1: Implement synchronized hierarchical file tree state using a shared Yjs map.
- [ ] Task 5.2: Build the multi-file tab bar and preserve per-file CRDT state.
- [ ] Task 5.3: Implement file create/rename/delete routes and keep PostgreSQL and Yjs file-tree state aligned.
- [ ] Task 5.4: Build the workspace entry/dashboard UI so a user can create a project from a template and open its IDE route.
- [ ] Task 5.5: Implement `Multi-File Piston Payload Bundler` to collect all current workspace files into `{ name, content }` entries and identify the selected entrypoint.
- [ ] Task 5.6: Implement `ZIP Project Downloader` with `JSZip` to package the full synchronized file tree and downloadable project contents.
- [ ] Task 5.7: Implement the full-stack project `Live Web Preview` panel using an isolated iframe URL and a server-managed preview process.

## Phase 6: Code Execution Sandbox and Streaming Terminal

- [ ] Task 6.1: Build `client/components/terminal/TerminalPanel.tsx` with Xterm.js and fit support.
- [ ] Task 6.2: Build `server/src/execution/pistonProxy.js` and `/api/execute` to accept the full multi-file payload and entrypoint.
- [ ] Task 6.3: Validate workspace file paths, payload size, language, and entrypoint before sending the request to Piston.
- [ ] Task 6.4: Connect the Run Code action to the workspace snapshot and render execution output in Xterm.js.
- [ ] Task 6.5: Expose the server through Cloudflare Tunnel and verify remote execution and collaboration.
- [ ] Task 6.6: Stdin Buffer Support: accept `stdin` in the Piston proxy and add a batch-input panel in `TerminalPanel.tsx`; verify Python `input()` and C++ `cin` receive supplied input and terminate.

## Phase 7: Chaos Engineering Simulation Panel

- [ ] Task 7.1: Build `client/components/panels/ChaosPanel.tsx` with latency, packet-drop, and partition controls.
- [ ] Task 7.2: Build `client/lib/crdt/networkInterceptor.ts` to delay/drop outbound frames according to configured parameters.
- [ ] Task 7.3: Verify partition, concurrent edits, reconnection, and deterministic convergence.

## Phase 8: AI as a CRDT Peer Node

- [ ] Task 8.1: `Virtual Peer Client Connection`: Create a server-side AI peer instance that connects to a Yjs room with a dedicated client ID and awareness identity.
- [ ] Task 8.2: `Token-to-CRDT Delta Streaming`: Stream LLM output from the selected provider (OpenAI-compatible API and/or local Ollama) into incremental `yText.insert()` operations rather than document replacement.
- [ ] Task 8.3: `Visual Bot Presence`: Broadcast AI awareness data with a dedicated `AI Assistant` badge and unique cursor color.
- [ ] Task 8.4: Verify human edits can occur concurrently with AI generation without clobbering the document.
- [ ] Task 8.5: Add cancellation and cleanup so a stopped generation leaves no orphaned AI room connection.

## Phase 9: Time-Travel CRDT Replay Engine

- [ ] Task 9.1: Build `client/lib/crdt/historyTracker.ts` and record transaction information with logical clocks and timestamps.
- [ ] Task 9.2: Build `client/components/editor/HistoryScrubber.tsx` to preview historical states read-only.
- [ ] Task 9.3: Build `client/components/editor/AuthorshipHeatmap.tsx` for author/time attribution.

## Phase 10: Keystroke Telemetry and Proctored Interview Module

- [ ] Task 10.1: Build `client/lib/telemetry/keystrokeDynamics.ts` and record keydown interval distributions.
- [ ] Task 10.2: Build `client/lib/telemetry/focusTracker.ts` and record blur/focus events to the interview audit timeline.
- [ ] Task 10.3: Ensure telemetry is scoped to interview mode and does not interfere with normal collaborative editing.

## Phase 11: Automated Stress Benchmarking and Research Validation

- [ ] Task 11.1: Build `server/benchmarks/stress.js` to spawn 10 to 20 headless clients and type concurrently.
- [ ] Task 11.2: Build `server/benchmarks/evaluateMetrics.js` to compare final SHA-256 document hashes and calculate p95/p99 synchronization latency.
- [ ] Task 11.3: Measure offline recovery time, convergence rate, and CRDT memory overhead according to the research plan.
- [ ] Verification: produce a reproducible benchmark summary showing convergence and latency metrics.

## Phase 12: Production Hardening and Cloud Deployment

- [ ] Task 12.1: Verify the production client build and deploy the client with environment variables.
- [ ] Task 12.2: Deploy the Node.js backend and Piston through Docker on the selected cloud host using the supplied low-resource deployment direction and 2 GB swap.
- [ ] Task 12.3: Verify live preview, multi-file execution, WebSocket stability, and authentication in production.
- [ ] Task 12.4: Run C++ compilation under load and verify the backend stays within its memory budget without OOM failure.

## Completion Rule

An AI agent must not mark a phase complete merely because files exist. Every task requires implementation plus the verification condition associated with that task. When an implementation detail conflicts with an architectural invariant in `AGENTS.md`, `AGENTS.md` takes precedence and the conflict must be resolved before continuing.
