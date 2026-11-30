# Sync-Craft

<div align="center">
  <img src="docs/image/logo.svg" alt="Sync-Craft Logo" width="80" height="80" />
  <p><strong>Offline-first, browser-based collaborative development environment with deterministic CRDT conflict resolution and sandboxed multi-language execution.</strong></p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-black.svg?style=flat-square" alt="License: MIT" /></a>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-14.2-black.svg?style=flat-square" alt="Next.js" /></a>
    <a href="https://github.com/yjs/yjs"><img src="https://img.shields.io/badge/CRDT-Yjs-black.svg?style=flat-square" alt="Yjs" /></a>
    <a href="https://microsoft.github.io/monaco-editor/"><img src="https://img.shields.io/badge/Editor-Monaco-black.svg?style=flat-square" alt="Monaco" /></a>
    <a href="https://github.com/engineer-man/piston"><img src="https://img.shields.io/badge/Sandbox-Piston-black.svg?style=flat-square" alt="Piston" /></a>
  </p>
</div>

---

## About Sync-Craft

Sync-Craft is a zero-install cloud IDE engineered for distributed software development, paired programming sessions, and proctored technical evaluations.

Centralized collaborative editors frequently fail under network instability: host disconnections terminate peer sessions in peer-to-host systems, and Operational Transformation (OT) backends degrade into text interleaving or cursor locking under jitter and packet drop.

Sync-Craft resolves this with a strictly client-resilient, offline-first architecture:

1. **Deterministic CRDT Synchronization**: Document state is modeled as Yjs conflict-free replicated data types. Edits converge mathematically across peers without central lock contention.
2. **Local-First Durability**: All workspace mutations persist immediately into browser IndexedDB before network dispatch. Workspaces remain editable without an internet connection and synchronize upon reconnect.
3. **Multi-File Virtual File System**: File creation, deletion, rename operations, and directory hierarchies synchronize across peers via a distributed Y.Map.
4. **Sandboxed Code Execution**: Projects are executed in a containerized environment (self-hosted Piston engine), supporting multi-file workspaces across Python, JavaScript, TypeScript, C++, and Go.
5. **Two-Tier Persistence Boundary**: Ephemeral collaborative operations stream through binary WebSockets (`Uint8Array`). Durable snapshots are persisted periodically into PostgreSQL using a debounced write queue.

---

## Technology Stack

### Frontend Client (`client/`)
| Component | Technology | Version | Purpose |
|---|---|---|---|
| Framework | Next.js (App Router) | `^14.2.0` | Client routing, server rendering boundary |
| Code Editor | `@monaco-editor/react` | `^4.6.0` | Syntax highlighting, language features, local assets |
| CRDT Framework | `yjs` | `^13.6.14` | In-memory conflict-free replicated data structures |
| Editor Binding | `y-monaco` | `^0.1.5` | Binds Monaco text model to `yText` CRDT |
| Local Storage | `y-indexeddb` | `^9.0.12` | Offline document persistence in browser IndexedDB |
| Terminal | `@xterm/xterm` | `^5.5.0` | In-browser ANSI terminal emulation |
| Terminal Addon | `@xterm/addon-fit` | `^0.8.0` | Responsive terminal viewport dimension scaling |
| UI & Styling | Tailwind CSS | `^3.4.0` | Minimalist monochrome layout and interface styling |
| Icons | `lucide-react` | `^0.378.0` | Functional navigation and status icons |

### Backend Service (`server/`)
| Component | Technology | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js | `>=18.17.0` | Standalone backend server process |
| HTTP Engine | Express | `^4.19.2` | REST endpoints for execution, export, and auth |
| WebSocket Gateway | `ws` | `^8.17.0` | Binary WebSocket routing for collaborative rooms |
| Yjs Protocol Helpers | `y-protocols` | `^1.0.6` | Binary sync step 1, sync step 2, and awareness |
| Database ORM | `@prisma/client` | `^5.14.0` | Relational project metadata and snapshot storage |
| Database | PostgreSQL | `>=14.0` | Two-tier persistence (`content` text + `crdt_state` bytea) |

### Sandbox Infrastructure
| Component | Technology | Specification |
|---|---|---|
| Execution Engine | Piston (`ghcr.io/engineer-man/piston`) | Local container on `localhost:2000` |
| Runtimes Supported | Node.js, Python 3, GCC (C/C++) | Installed via `piston-cli` |
| Resource Constraints | Memory: `256m`, CPU: `0.5`, PIDs: `64` | Process explosion and loop containment |

---

## Architectural Invariants

Contributors and developers must adhere to the following architectural boundaries:

* **No WebSockets in Next.js Routes**: The persistent WebSocket gateway runs exclusively inside the standalone Node.js server (`server/src/index.js`), not in Next.js API routes.
* **SSR Isolation**: Monaco Editor, `y-monaco`, `y-indexeddb`, and Xterm.js depend on browser globals (`window`, `indexedDB`). They must be loaded dynamically with `{ ssr: false }`.
* **Binary Wire Protocol**: Yjs messages are transferred as raw `Uint8Array` payloads with `ws.binaryType = 'arraybuffer'`. Yjs deltas are never serialized to JSON strings.
* **Isolated Undo History**: Monaco's native undo manager is bypassed in favor of `Y.UndoManager` configured with `trackedOrigins: new Set([yDoc.clientID])` to prevent undoing peer operations.
* **Local Monaco Assets**: Worker bundles are served from the local application path (`/monaco-editor/min/vs`) to guarantee offline startup without CDN dependencies.
* **Monochrome Minimalist Interface**: The user interface follows a strict high-density monochrome palette (black, charcoal, white) without decorative neon gradients or saturated brand colors.

---

## Getting Started

### Prerequisites
* **Node.js**: v18.17.0 or later (v20+ recommended)
* **npm**: v9.0.0 or later
* **Docker Desktop**: Running locally (for PostgreSQL, Redis, and Piston execution sandbox)

---

### Quick Start (Automated One-Command Setup)

Get the entire development environment running in **two simple commands**:

```bash
# 1. Clone the repository
git clone https://github.com/Adarshkumar76/sync-craft.git
cd sync-craft

# 2. Run automated setup
npm run setup

# 3. Start the complete application (Frontend + Backend + Sandbox)
npm start
```

#### What `npm run setup` Does Automatically:
1. **Environment Configuration**: Generates `server/.env` with a secure 64-character `JWT_SECRET` and `client/.env.local` if not already present.
2. **Monorepo Dependencies**: Installs root, server, and client npm packages.
3. **Offline Monaco Assets**: Copies Monaco Editor workers to `client/public/monaco-editor` for 100% offline-first editing (zero CDN runtime dependency).
4. **Database & Cache Containers**: Checks and launches universal **`postgres`** and **`redis`** containers (or reuses your existing local instances if already active on ports 5432 / 6379).
5. **Execution Sandbox & Language Runtimes**: Spins up the **`piston`** sandbox and automatically provisions core execution toolchains:
   * **C / C++** (`gcc` 10.2.0)
   * **Python** (3.10.0)
   * **JavaScript** (`node` 20.11.1)
   * **TypeScript** (5.0.3)
   * **Java** (15.0.2)
6. **Prisma ORM**: Generates the Prisma Client and synchronizes the PostgreSQL database schema.

---

### Accessing the Services

Once started via `npm start`:
* **Frontend Web IDE**: [http://localhost:3000](http://localhost:3000)
* **Collaboration & REST API Gateway**: [http://localhost:5000](http://localhost:5000)
* **Piston Code Execution Sandbox**: [http://localhost:2000](http://localhost:2000)

---

### Manual Setup (Advanced / Custom Workflows)

<details>
<summary>Click to view manual step-by-step setup commands</summary>

#### 1. Install Dependencies
```bash
npm install
npm install --prefix server
npm install --prefix client
node client/scripts/copy-monaco.mjs
npm run prisma:generate --prefix server
```

#### 2. Environment Files
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

#### 3. Start Docker Containers
```bash
npm run docker:up
```

#### 4. Run Development Servers
```bash
npm start
```

#### 5. Verify Setup & Test Suites
```bash
npm run verify
```
</details>

---

## Project Structure

```text
sync-craft/
├── client/                     # Next.js 14 App Router (Port 3000)
│   ├── app/                    # Application routes (dashboard, workspace)
│   ├── components/             # Editor, terminal, sidebar, and panels
│   ├── lib/                    # CRDT bindings, network interceptor, telemetry
│   └── public/                 # Static assets and local Monaco workers
├── server/                     # Standalone Node.js server (Port 5000)
│   ├── src/                    # WebSocket gateway, execution proxy, persistence
│   ├── prisma/                 # PostgreSQL schema and migration definitions
│   └── benchmarks/             # Stress testing and convergence evaluation
├── docs/                       # Technical specifications and architecture
├── user/                       # User workflows and role definitions
├── AGENTS.md                   # Machine directives and architectural rules
├── CONTRIBUTING.md             # Contribution guidelines and development workflow
├── CODE_OF_CONDUCT.md          # Community standards
├── SECURITY.md                 # Vulnerability disclosure policy
├── LICENSE                     # MIT License
└── package.json                # Monorepo root workspace configuration
```

---

## Documentation

Comprehensive engineering documentation is maintained in the [`docs/`](docs/00_DOCUMENTATION_INDEX.md) directory:

* [`01_PRD.md`](docs/01_PRD.md): Product scope, user personas, and functional requirements.
* [`02_ARCHITECTURE.md`](docs/02_ARCHITECTURE.md): System boundaries, wire protocol, and data flow.
* [`03_TECH_STACK.md`](docs/03_TECH_STACK.md): Package specifications and library rationale.
* [`04_DATABASE_SCHEMA.md`](docs/04_DATABASE_SCHEMA.md): Prisma models, project invites, and persistence strategy.
* [`05_SYSTEM_DESIGN_AND_GOTCHAS.md`](docs/05_SYSTEM_DESIGN_AND_GOTCHAS.md): Critical implementation gotchas and invariants.
* [`06_EXECUTION_SANDBOX.md`](docs/06_EXECUTION_SANDBOX.md): Multi-file Piston runner and container security.
* [`07_STANDOUT_FEATURES.md`](docs/07_STANDOUT_FEATURES.md): Chaos simulation, time travel, AI peer, and interview telemetry.
* [`08_BENCHMARKING_AND_RESEARCH.md`](docs/08_BENCHMARKING_AND_RESEARCH.md): Convergence metrics and Puppeteer stress tests.
* [`09_TASK_ROADMAP.md`](docs/09_TASK_ROADMAP.md): Sequential implementation phases and verification gates.
* [`10_UI_UX_DESIGN_SYSTEM.md`](docs/10_UI_UX_DESIGN_SYSTEM.md): Minimalist monochrome design tokens and layout rules.

---

## Contributing

We welcome contributions to Sync-Craft. Please review [`CONTRIBUTING.md`](CONTRIBUTING.md) for details on our coding standards, branch conventions, and pull request verification requirements.

All participants are expected to adhere to our [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

---

## Security

For security vulnerabilities and responsible disclosure guidelines, consult [`SECURITY.md`](SECURITY.md). Never report security issues via public GitHub issues.

---

## License

Sync-Craft is open-source software licensed under the [MIT License](LICENSE).
