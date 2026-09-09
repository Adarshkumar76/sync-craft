# Standout Research & Differentiating Features - Sync-Craft

## 1. Chaos Engineering and Network Simulator

- Artificial latency slider from 0 to 2000 ms.
- Packet-drop simulation from 0 to 30 percent.
- Temporary network partition simulation that disconnects the client, retains local edits in IndexedDB, and demonstrates convergence after reconnection.

## 2. Time-Travel Session Replay and Authorship Heatmap

- History scrubber for inspecting earlier document states.
- Character/token attribution showing collaborator identity, color, and creation timestamp.

## 3. LLM Agent as a Native CRDT Peer

The supplied design describes an AI agent that participates as an independent Yjs peer rather than functioning only as a sidebar chatbot.

- The AI has its own Yjs client identity.
- Generated tokens become incremental CRDT insert operations.
- Human collaborators can edit concurrently while the AI is producing content.

## 4. Keystroke Telemetry and Interview Mode

- Paste-volume detection for sudden large insertions.
- Keydown interval analysis for synthetic typing detection.
- Browser tab focus/blur tracking written to an audit timeline.

These features should be implemented only after the collaborative editor, persistence, and execution foundations are stable.


## 5. AI as a Native CRDT Peer

The AI assistant joins a room with a dedicated Yjs client ID and awareness identity. Model output is consumed as a stream and translated into small `yText.insert()` operations. Human users remain free to modify the same or adjacent code while generation is active.

## 6. Full-Project Export

A workspace export action packages the entire synchronized file tree and file contents into a downloadable ZIP.

## 7. Live Web Preview

Full-stack workspaces can surface a running application inside an isolated iframe, allowing users to edit code, execute the project, and inspect the resulting web output without leaving the workspace.
