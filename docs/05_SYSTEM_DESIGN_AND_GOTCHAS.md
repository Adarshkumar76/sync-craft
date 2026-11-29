# Critical Implementation Gotchas & Edge Cases - Sync-Craft

## 1. Next.js SSR Crash

Monaco, Xterm.js, and IndexedDB depend on browser APIs. Wrap browser-only editor components in `next/dynamic` with `{ ssr: false }`.

```tsx
'use client';

import dynamic from 'next/dynamic';

export const DynamicMonacoWorkspace = dynamic(
  () => import('./MonacoWorkspace'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        Loading Sync-Craft Editor...
      </div>
    ),
  }
);
```

## 2. React StrictMode Lifecycle Cleanup

React development StrictMode can expose duplicate provider instances if cleanup is incomplete. Destroy the Monaco binding, WebSocket provider, IndexedDB provider, and Y.Doc in the effect cleanup.

```ts
return () => {
  binding.destroy();
  wsProvider.destroy();
  indexeddbProvider.destroy();
  yDoc.destroy();
};
```

## 3. Undo/Redo Collision

Collaborative editing must not let one user's undo remove another user's concurrent edit.

```ts
const undoManager = new Y.UndoManager(yText, {
  trackedOrigins: new Set([yDoc.clientID])
});
```

## 4. Binary WebSocket Corruption

Do not serialize Yjs updates with `JSON.stringify()` or parse them back with `JSON.parse()`.

```js
ws.binaryType = 'arraybuffer';

ws.on('message', (message, isBinary) => {
  if (isBinary) {
    broadcastBinary(roomId, message, ws);
  }
});
```

## 5. Docker Sandbox Resource Exhaustion

The supplied execution design uses container resource limits to reduce the impact of infinite loops and process explosions.

```bash
docker run -d   --name sync-craft-runner   -p 2000:2000   --privileged   --memory="256m"   --cpus="0.5"   --pids-limit=64   ghcr.io/engineer-man/piston
```

Treat these constraints as part of the sandbox design and verify execution under resource pressure.


## 6. Monaco Worker Assets Must Be Local

The offline-first requirement applies to Monaco worker assets as well as document data. Do not rely on a CDN-backed Monaco loader for the editor runtime. Configure `@monaco-editor/react` to resolve Monaco assets from the local application path.

```tsx
import { loader } from '@monaco-editor/react';

loader.config({
  paths: {
    vs: '/monaco-editor/min/vs'
  }
});
```

The local worker files must be shipped with the application and verified after a browser refresh with network access disabled.

## 7. Multi-File Execution Must Preserve the Workspace

Execution requests must contain all files required by the selected entrypoint. Sending only the active editor buffer breaks relative imports in multi-file projects.

```js
const { language, files, entrypoint } = req.body;

body: JSON.stringify({
  language,
  version: '*',
  files: files.map(file => ({
    name: file.name,
    content: file.content
  })),
  stdin: '',
  args: [entrypoint]
})
```

Validate every file name, path, size, and entrypoint before passing the workspace into the sandbox.

## 8. Authentication Boundary

The browser must not treat a workspace URL as proof of authorization. The API and collaboration server must verify the authenticated user or valid guest-claim state against project membership before granting durable access.

## 9. Preview Isolation

A live web preview must be isolated from the editor and API origins. Never allow preview content to directly access privileged editor tokens, cookies, or collaboration state.

## 10. Multi-File WebSocket Connection Management

Do not create a permanent `WebsocketProvider` for every open tab. Use one background connection for shared workspace state and lazy connection swapping for the currently active file. Preserve each file's local Yjs document and Monaco model while switching tabs, and release empty/idle rooms.

## 11. Monaco Model URI Cache and View-State Preservation

Use a stable URI per normalized workspace path and reuse existing Monaco models instead of recreating them on tab switches.

```ts
const uri = monaco.Uri.parse(`file:///${file.path}`);
let model = monaco.editor.getModel(uri);
if (!model) {
  model = monaco.editor.createModel(file.content, file.language, uri);
}
editor.setModel(model);
```

Keep an in-memory model/view-state registry. Dispose models only when the workspace closes or a file is permanently deleted.

## 12. Environment Variable Contract

Environment variable names are part of the application contract. Agents must use `client/.env.example` and `server/.env.example` and must not invent alternate names. Client URLs use `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL`; server configuration uses `PORT`, `DATABASE_URL`, `PISTON_URL`, `UPSTASH_REDIS_URL`, `CORS_ORIGIN`, and `JWT_SECRET`. Never commit real secrets.
