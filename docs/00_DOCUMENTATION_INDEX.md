# Sync-Craft Development Documentation Index

This folder contains development-critical specifications, architecture designs, data schemas, and UI design assets for Sync-Craft.

## Core Technical Specifications

| File | Purpose |
|---|---|
| [`01_PRD.md`](01_PRD.md) | Product problem, solution, personas, and functional requirements |
| [`02_ARCHITECTURE.md`](02_ARCHITECTURE.md) | Monorepo layout, system boundaries, data flow, synchronization flow |
| [`03_TECH_STACK.md`](03_TECH_STACK.md) | Required technologies, package versions, and rationale |
| [`04_DATABASE_SCHEMA.md`](04_DATABASE_SCHEMA.md) | Prisma schema, invite tokens, and two-tier persistence strategy |
| [`05_SYSTEM_DESIGN_AND_GOTCHAS.md`](05_SYSTEM_DESIGN_AND_GOTCHAS.md) | Critical implementation hazards and invariants |
| [`06_EXECUTION_SANDBOX.md`](06_EXECUTION_SANDBOX.md) | Piston container setup, execution controller, and tunnel setup |
| [`07_STANDOUT_FEATURES.md`](07_STANDOUT_FEATURES.md) | Chaos testing, time travel, authorship, AI peer, and interview telemetry |
| [`08_BENCHMARKING_AND_RESEARCH.md`](08_BENCHMARKING_AND_RESEARCH.md) | Research metrics and stress-test plan |
| [`09_TASK_ROADMAP.md`](09_TASK_ROADMAP.md) | Sequential implementation plan from setup through deployment |
| [`10_UI_UX_DESIGN_SYSTEM.md`](10_UI_UX_DESIGN_SYSTEM.md) | Minimalist monochrome design tokens, Urbanist typography, and asset catalog |
| [`../user/01_USER_ROLES_AND_WORKFLOWS.md`](../user/01_USER_ROLES_AND_WORKFLOWS.md) | User personas, role capabilities, and journey specs |
| [`../user/02_USER_FLOWS.md`](../user/02_USER_FLOWS.md) | End-to-end visual user journeys with Mermaid diagrams & UI mockups |

## Repository Governance & Open Source Guidelines

| File | Purpose |
|---|---|
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Contribution guidelines, branching model, and definition of done |
| [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) | Contributor Covenant standards and community pledge |
| [`../SECURITY.md`](../SECURITY.md) | Vulnerability disclosure policy and execution isolation architecture |
| [`../LICENSE`](../LICENSE) | MIT open-source license |

## Reading Order for an AI Agent / Engineer

1. `AGENTS.md` (Master Directives & Invariants)
2. `01_PRD.md` (Product Requirements)
3. `02_ARCHITECTURE.md` (System Boundaries & Dataflow)
4. `03_TECH_STACK.md` (Dependencies & Tech Stack)
5. `04_DATABASE_SCHEMA.md` (Prisma & Storage Tier)
6. `05_SYSTEM_DESIGN_AND_GOTCHAS.md` (Edge Cases & Invariants)
7. `06_EXECUTION_SANDBOX.md` (Piston Docker Runner)
8. `07_STANDOUT_FEATURES.md` (Chaos, Time-Travel, AI Peer, Telemetry)
9. `10_UI_UX_DESIGN_SYSTEM.md` (Design System & Monochrome Guidelines)
10. `09_TASK_ROADMAP.md` (Sequential Implementation Checklist)

## UI Mockups & Visual Assets (`docs/image/`)

> **Design System Note**: The assets in `docs/image/` illustrate functional layout, component hierarchy, and panel docking. In accordance with `10_UI_UX_DESIGN_SYSTEM.md`, the production runtime interface follows a strict high-density monochrome palette (pure black, shades of charcoal, pure white) without purple, indigo, or glowing neon gradients.

- `sync-craft-logo.png`: Official SyncCraft branding
- `auth-landing.png`: Landing & authentication page (Light & Dark)
- `dashboard-dark.png`: Project dashboard & activity center
- `create-workspace-modal.png`: Create workspace modal & template selector
- `workspace-ide-dark.png`: Collaborative Monaco editor, file tree & Xterm
- `workspace-invite.png`: Workspace invitation & membership claim
- `live-web-preview.png`: Dual-pane split view with live web preview iframe
- `chaos-simulation-panel.png`: Network chaos simulator dock & convergence graph
- `time-travel-replay.png`: Historical session scrubber & author heatmap
- `ai-crdt-peer.png`: AI assistant active as native Yjs CRDT peer
- `interview-mode-telemetry.png`: Proctored technical interview & telemetry

## Added Implementation-Critical Areas

- Authentication, dashboard, and invite access
- Local Monaco worker assets for true offline startup
- Multi-file Piston execution and entrypoint handling
- Full workspace ZIP export
- Isolated live web preview
- AI assistant as a first-class Yjs peer
- Workspace invitation model (`WorkspaceInvite`)

## Environment Templates

- `client/.env.example`
- `server/.env.example`
