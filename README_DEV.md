# Sync-Craft

Sync-Craft is an offline-first, browser-based, real-time collaborative IDE for distributed development and technical interviews.

The project combines a Next.js client, a dedicated Node.js/Express/WebSocket server, Yjs CRDT synchronization, IndexedDB offline persistence, PostgreSQL/Prisma persistence, Xterm.js terminal output, and a self-hosted Piston execution sandbox.

## Repository intent

This repository bundle is designed to be handed to an AI coding agent such as Cursor, Windsurf, or Claude Code. The root `AGENTS.md` contains the non-negotiable implementation rules, while `docs/` contains the development specifications and phased build roadmap.

## Start here

1. Read `AGENTS.md` completely.
2. Read `docs/00_DOCUMENTATION_INDEX.md`.
3. Read `docs/01_PRD.md`, `docs/02_ARCHITECTURE.md`, and `docs/03_TECH_STACK.md`.
4. Follow `docs/09_TASK_ROADMAP.md` sequentially from Phase 0.
5. Do not skip verification criteria in the roadmap.

## Intended top-level structure

```text
sync-craft/
├── client/                 # Next.js application, port 3000
├── server/                 # Node.js + Express + WebSocket server, port 5000
├── docs/                   # Development specifications
├── user/                   # User roles and workflows
├── AGENTS.md               # AI coding-agent directives
└── package.json            # Root workspace automation
```

## Core constraints

- Persistent WebSocket handling belongs in the standalone Node.js server, not in Next.js API routes.
- Browser-only editor and terminal integrations are loaded without SSR.
- Yjs synchronization remains binary over WebSockets.
- Undo/redo is scoped to the local Yjs client.
- Code execution uses self-hosted Piston or WebAssembly rather than paid execution APIs.


## Important implementation additions

This bundle includes the complete implementation path for authentication and workspace access, local Monaco worker assets, multi-file sandbox execution, full-project ZIP export, live web preview, and AI-as-CRDT-peer behavior.
