# Tech Stack Specifications & Rationale - Sync-Craft

## Frontend

| Package | Version | Purpose |
|---|---:|---|
| `next` | `^14.2.0` | Application framework and routing |
| `@monaco-editor/react` | `^4.6.0` | Code editor |
| `yjs` | `^13.6.14` | CRDT framework |
| `y-monaco` | `^0.1.5` | Monaco/Yjs binding |
| `y-websocket` | `^1.5.4` | Binary WebSocket transport |
| `y-indexeddb` | `^9.0.12` | Offline browser persistence |
| `@xterm/xterm` | `^5.5.0` | Terminal emulator |
| `tailwindcss` | `^3.4.0` | UI styling |
| `lucide-react` | `^0.378.0` | Icons |

## Backend

| Package | Version | Purpose |
|---|---:|---|
| `express` | `^4.19.2` | HTTP server and REST endpoints |
| `ws` | `^8.17.0` | WebSocket gateway |
| `y-protocols` | `^1.0.6` | Yjs sync and awareness protocol helpers |
| `@prisma/client` | `^5.14.0` | PostgreSQL ORM |
| `dotenv` | `^16.4.5` | Environment configuration |

## Infrastructure and Tooling

- **Database:** PostgreSQL, hosted on Neon.tech or Supabase Free Tier according to the supplied specification.
- **Sandbox:** `ghcr.io/engineer-man/piston` on `localhost:2000`.
- **Peer networking:** Cloudflare Tunnels via `cloudflared` exposing local server port 5000.
- **Stress testing:** Puppeteer.
- **Cache/PubSub:** Upstash Redis or local Redis.
