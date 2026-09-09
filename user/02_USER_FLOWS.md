# User Flows - Sync-Craft

## Workspace Creation

```text
Landing Page
    ↓
Dashboard
    ↓
Create Workspace
    ↓
Choose Project Template
    ↓
Workspace / IDE
```

## Collaboration

```text
Workspace URL
    ↓
Join Workspace
    ↓
Load Y.Doc from IndexedDB
    ↓
Open WebSocket room
    ↓
Exchange binary state vectors/updates
    ↓
Collaborate in Monaco
```

## Offline Editing

```text
Editing
  ↓
Network disconnect
  ↓
Local Yjs mutations
  ↓
IndexedDB persistence
  ↓
User continues editing
  ↓
Network reconnect
  ↓
State-vector synchronization
  ↓
Converged document
```

## Code Execution

```text
Active file
  ↓
Run Code
  ↓
POST /api/execute
  ↓
Piston sandbox
  ↓
stdout/stderr
  ↓
Xterm.js
```
