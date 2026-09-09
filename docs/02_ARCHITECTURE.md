# System Architecture & Monorepo Design - Sync-Craft

## 1. Monorepo Structure

```text
sync-craft/
├── client/                     # Next.js App Router, port 3000
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── dashboard/page.tsx
│   │   └── workspace/[id]/page.tsx
│   ├── components/
│   │   ├── editor/
│   │   │   ├── EditorContainer.tsx
│   │   │   ├── MonacoWorkspace.tsx
│   │   │   └── TabBar.tsx
│   │   ├── terminal/TerminalPanel.tsx
│   │   ├── sidebar/FileTree.tsx
│   │   └── panels/ChaosPanel.tsx
│   └── package.json
│
├── server/                     # Standalone Node.js process, port 5000
│   ├── src/
│   │   ├── index.js
│   │   ├── websocket/
│   │   │   ├── roomManager.js
│   │   │   └── connection.js
│   │   ├── execution/
│   │   │   └── pistonProxy.js
│   │   └── persistence/
│   │       ├── dbWorker.js
│   │       └── prisma.js
│   └── package.json
│
├── package.json
└── AGENTS.md
```

## 2. End-to-End Data Flow

```text
Monaco Editor
      ↕
y-monaco
      ↕
Y.Doc
      ↕
y-indexeddb
      ↕
Binary WebSocket (Uint8Array)
      ↕
Standalone Node.js/ws server
      ├── PostgreSQL snapshots
      └── Piston execution sandbox
                  ↕
              Xterm.js
```

## 3. Synchronization and Reconnection Sequence

1. Client opens `/workspace/[id]` and dynamically loads the editor.
2. IndexedDB hydrates the local Y.Doc.
3. Client establishes a WebSocket connection using a project/file room identifier and sends its local state vector.
4. Server compares state and sends missing binary deltas.
5. Client and server converge on the same document state.

## 4. Persistence Boundary

Yjs is the live collaborative state layer. PostgreSQL stores durable snapshots and relational project metadata. Persistence should be debounced rather than performed per keystroke.

## 5. Execution Boundary

The Node.js server forwards execution requests to the self-hosted Piston container. The browser receives execution output through the server and renders it in Xterm.js.


## 6. Authentication and Workspace Entry

```text
Landing / Sign-in
        ↓
Session / JWT
        ↓
Dashboard
   ┌────┴────────────┐
 My Projects    Shared with Me
        ↓
 /workspace/[id]

Invite Link
   ↓
 /invite/[token]
   ↓
 membership claim
   ↓
 /workspace/[id]
```

Authentication and project membership are handled by the application/API layer. The collaboration server must validate the workspace context before joining a room.

## 7. Live Web Preview Boundary

The IDE may display a running application through an isolated iframe preview. Preview traffic must remain separate from the editor WebSocket channel and must never require the browser to execute arbitrary project processes directly.

```text
Workspace
   ├── Editor / Yjs / WebSocket
   ├── Terminal / Execution API
   └── Live Preview iframe
              ↓
       Preview Dev Server
```

## 8. Project Export

The export path reads the complete workspace file tree and current persisted content, creates a ZIP archive, and returns it to the browser as a download. The active tab alone is never considered the complete project.

## 9. AI Peer Boundary

The AI assistant is represented as a separate logical Yjs peer with its own client ID and awareness state. LLM output must enter the shared document through CRDT transactions rather than replacing the whole buffer.

## 4. Multi-File Connection Strategy

Avoid one permanent WebSocket connection per open tab. Keep shared workspace state on a single background connection and lazily swap the active file provider while preserving local Yjs and Monaco state.

## 5. Live Preview Isolation

Full-stack projects may expose a server-managed preview URL rendered in an isolated iframe. Preview content must not receive editor auth tokens, collaboration cookies, or privileged API credentials.
