# Security Policy - Sync-Craft

The Sync-Craft team takes the security of our collaborative platform and code execution infrastructure seriously. This document outlines how to report vulnerabilities and describes our security model.

---

## Supported Versions

Only the latest release branch of Sync-Craft receives active security updates and patches.

| Version | Supported |
|---|---|
| `main` / `v0.x` (current development) | Yes |
| Earlier commits / tags | No |

---

## Reporting a Vulnerability

If you discover a potential security vulnerability in Sync-Craft, **please do not disclose it publicly** through GitHub issues, pull requests, or public discussions.

Instead, please send an encrypted or direct email report to:

* **Security Contact**: `security@sync-craft.dev`
* **Subject Format**: `[SECURITY VULNERABILITY] Short description`

### What to Include in Your Report
To help us triage and resolve the issue quickly, please provide:
1. A clear description of the vulnerability and its potential impact.
2. Step-by-step reproduction instructions or a minimal Proof of Concept (PoC).
3. The affected component(s) (`client/`, `server/`, `piston-proxy`, `websocket-room`).
4. Any proposed remediations or patches if you have developed one.

### Our Commitment
* We will acknowledge receipt of your vulnerability report within **48 hours**.
* We will provide a status update and preliminary severity assessment within **5 business days**.
* Once verified and patched, we will coordinate public disclosure and credit you appropriately.

---

## Security Architecture & Invariants

Sync-Craft implements several defense-in-depth measures to isolate untrusted user code and collaboration streams:

1. **Sandboxed Code Execution**:
   - Code execution requests run inside an isolated Piston container (`ghcr.io/engineer-man/piston`).
   - The container must run with strict resource constraints: `--memory=256m`, `--cpus=0.5`, and `--pids-limit=64` to prevent fork bombs and CPU starvation.
   - The execution controller validates all input paths, language names, and file payloads before submission. Traversal sequences (`../`) are rejected.
2. **Preview Iframe Isolation**:
   - Live web previews are rendered in sandboxed iframes.
   - The preview domain must remain strictly separated from the editor origin and must never have access to user session cookies, JWTs, or collaboration WebSocket credentials.
3. **Workspace Access Authorization**:
   - A workspace URL alone does not grant access. The API and WebSocket gateway strictly verify user membership against PostgreSQL (`project_members`) or validate an unexpired `ProjectInvite` token before admitting a connection.
4. **Binary CRDT Validation**:
   - WebSocket message frames are strictly binary (`Uint8Array`). Deserialization checks ensure malformed payloads cannot crash the server gateway.

