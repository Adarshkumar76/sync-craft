# Product Requirements Document (PRD) - Sync-Craft

## 1. Executive Problem Statement

Existing cloud pair-programming solutions have three stated architectural problems:

1. **Host Dependency**: tools such as VS Code Live Share depend on a single host machine, so a host disconnect can terminate a session for guests.
2. **Centralized Lock Contention**: systems based on Operational Transformation can scramble code or block typing when latency and packet loss increase.
3. **Zero Offline Tolerance**: temporary internet disconnects can drop in-flight edits and corrupt file state during reconnect.

## 2. Solution Overview

Sync-Craft is a zero-install, browser-based, real-time collaborative IDE. It uses Yjs CRDTs for document convergence, IndexedDB for offline editing, and an isolated execution sandbox for supported languages.

## 3. User Personas

### Host / Creator

Creates a workspace, configures project metadata, and generates role-based invite URLs.

### Collaborator / Peer

Joins through a workspace URL, edits concurrently, and retains workspace indexing in a dashboard.

### Interviewer / Evaluator

Tests network conditions, inspects edit history, and runs code in the sandbox.

## 4. Functional Requirements

### Multi-File Virtual File System

- Hierarchical folder/file tree managed through a synchronized `Y.Map`.
- File creation, deletion, and renaming propagate to connected peers.

### Multi-Tab CRDT Editor

- Individual CRDT room namespaces per file such as `project:[id]:file:[id]`.
- Peer cursors, selections, and user badges through awareness data.

### Offline Resilience

- Mutations buffer locally in browser IndexedDB.
- Reconnection uses Yjs state-vector synchronization for merging local and remote state.

### Sandboxed Code Execution

- Python, JavaScript, and C++ support.
- `stdout` and `stderr` appear in an integrated Xterm.js terminal.

### Workspace Management

- PostgreSQL persistence indexes project membership so joined workspaces remain available after a browser restart.


### Authentication and Project Access

- User authentication with a lightweight session/JWT flow.
- A guest arriving through an invite link can be claimed into a persistent project membership.
- Dashboard separates projects owned by the user from projects shared with the user.

### Project Export

- Users can export the current multi-file workspace as a ZIP archive.
- Export must reflect the synchronized file tree and saved file contents, not only the currently active editor tab.

### Live Web Preview

- Full-stack projects can expose a running development server through an embedded browser preview/iframe.
- The preview URL is associated with the active workspace and must remain isolated from the editor and collaboration WebSocket paths.

### AI CRDT Peer

- The optional AI assistant participates as an independent Yjs peer rather than replacing document contents through ordinary string writes.
- Streaming model output becomes incremental CRDT insert operations so human collaborators can edit concurrently.

## 5. Workspace Lifecycle Requirements

6. **Authentication & Access**: authenticated users can create and reopen owned workspaces, while invitees can claim validated membership access.
7. **Project Export**: users can download the complete multi-file workspace as a ZIP while preserving directory structure and filenames.
8. **Live Web Preview**: full-stack projects can expose an isolated preview URL rendered in an iframe without access to editor credentials or collaboration state.
