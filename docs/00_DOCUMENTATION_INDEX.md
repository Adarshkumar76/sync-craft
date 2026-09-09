# Sync-Craft Development Documentation Index

This folder intentionally contains development-critical specifications rather than general product prose.

| File | Purpose |
|---|---|
| `01_PRD.md` | Product problem, solution, personas, and functional requirements |
| `02_ARCHITECTURE.md` | Monorepo layout, system boundaries, data flow, synchronization flow |
| `03_TECH_STACK.md` | Required technologies, package versions, and rationale |
| `04_DATABASE_SCHEMA.md` | Prisma schema and two-tier persistence strategy |
| `05_SYSTEM_DESIGN_AND_GOTCHAS.md` | Critical implementation hazards and invariants |
| `06_EXECUTION_SANDBOX.md` | Piston container setup, execution controller, and tunnel setup |
| `07_STANDOUT_FEATURES.md` | Chaos testing, time travel, authorship, AI peer, and interview telemetry |
| `08_BENCHMARKING_AND_RESEARCH.md` | Research metrics and stress-test plan |
| `09_TASK_ROADMAP.md` | Sequential implementation plan from setup through deployment |

## Reading order for an AI agent

`AGENTS.md` -> `01_PRD.md` -> `02_ARCHITECTURE.md` -> `03_TECH_STACK.md` -> `04_DATABASE_SCHEMA.md` -> `05_SYSTEM_DESIGN_AND_GOTCHAS.md` -> `06_EXECUTION_SANDBOX.md` -> `07_STANDOUT_FEATURES.md` -> `08_BENCHMARKING_AND_RESEARCH.md` -> `09_TASK_ROADMAP.md`


## Added implementation-critical areas

- Authentication, dashboard, and invite access
- Local Monaco worker assets for true offline startup
- Multi-file Piston execution and entrypoint handling
- Full workspace ZIP export
- Isolated live web preview
- AI assistant as a first-class Yjs peer

## Environment Templates

- `client/.env.example`
- `server/.env.example`
