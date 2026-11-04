# Differentiating Research & Assessment Features - Sync-Craft

Sync-Craft implements five core technical capabilities designed for collaborative systems research, software team workflows, and proctored technical evaluations. This document details their system architecture, data models, and user interaction specifications.

> **Visual Assets Note**:
> The mockup images referenced in this document illustrate component structure, layout hierarchies, and information density. As specified in `10_UI_UX_DESIGN_SYSTEM.md`, the production runtime interface follows a strict monochrome design system (pure black, shades of charcoal, pure white, and clean 1px borders without purple, indigo, or glowing neon gradients). The images are retained for layout reference.

---

## 1. Chaos Engineering & Network Simulator

The integrated Chaos Engineering panel allows developers and researchers to test CRDT document convergence under degraded network conditions.

![Chaos Engineering Simulator](image/chaos-simulation-panel.png)

### Controls & Architecture
* **Artificial Latency Injection**: Range slider (0 to 2000 ms RTT) that intercepts outbound WebSocket frames in `client/lib/crdt/networkInterceptor.ts` before transmission, simulating real-world packet delay and jitter.
* **Packet Drop Simulation**: Drop rate control (0% to 30%) that selectively drops binary Yjs update frames to verify recovery through state-vector exchange.
* **Network Partition Simulation**: Kill Connection toggle to simulate sudden offline states:
  1. Closes the WebSocket connection immediately.
  2. Buffers subsequent document edits locally in IndexedDB.
  3. Displays an `[OFFLINE]` status indicator.
  4. Upon reconnection, exchanges state vectors, merges buffered local updates, and verifies complete document convergence.
* **CRDT Telemetry**:
  - Convergence verification readout (`State Vectors: Converged (100%)`).
  - Active peer count tracking (`Peers Connected: 4/4`).
  - Diagnostic packet stream logging dropped frames, vector clock merges, and heartbeat round-trips.

---

## 2. Time-Travel Session Replay & Authorship Attribution

The Time-Travel engine allows developers and evaluators to inspect previous document states at keystroke granularity and determine code provenance.

![Time-Travel Replay & Authorship Heatmap](image/time-travel-replay.png)

### Capabilities & Specifications
* **Playback Dock**:
  - Transport controls: Play, Pause, Step Backward, Step Forward with variable playback speed (`1x`, `2x`, `5x`).
  - Timeline scrubber indexing historical edit steps (`Step 142 / 210`) with corresponding wall-clock timestamps.
  - Edit burst histogram visualizing commit and typing volume over time.
* **Authorship Attribution**:
  - Character and token attribution tracking creator identity and timestamp.
  - Hover inspection displaying contributor username, creation time, and commit reference.
* **Authorship Breakdown**:
  - Tabulated summary showing codebase contribution percentages per user.
* **Read-Only State**:
  - Monaco enters read-only mode during history scrubbing to prevent accidental mutation of historical states.

---

## 3. AI Assistant as an Autonomous CRDT Peer

Sync-Craft treats the AI assistant as an autonomous, native Yjs peer rather than an external text-replacement bot.

![AI CRDT Peer](image/ai-crdt-peer.png)

### Architectural Invariants
* **Independent Client Identity**: The AI connects to the collaborative room with a dedicated client ID, maintaining its own vector clock and awareness presence state.
* **Incremental Delta Streaming**: Tokens from the language model are converted directly into atomic `yText.insert(index, token)` transactions. The editor buffer is never wiped or replaced as a whole string.
* **Non-Locking Concurrent Editing**: Human collaborators can type, select, and delete lines in the same document concurrently while AI generation is actively streaming, with zero write collisions.
* **Inline Diff Resolution**:
  - The AI cursor displays active presence in the editor margin.
  - Action controls provide straightforward `[Accept Diff]`, `[Reject]`, and `[Refine]` choices.
* **Vector Clock Inspection**: Diagnostic view displaying peer vector clocks converging deterministically across human and automated peers.

---

## 4. Live Web Preview & Full-Stack Split View

Full-stack projects (Next.js, Node.js, React) can render their development output directly within an isolated iframe preview pane.

![Live Web Preview](image/live-web-preview.png)

### Specifications
* **Asymmetric Dual-Pane Layout**: Code editor on the primary pane and the embedded web preview on the secondary pane.
* **Isolation Boundary**:
  - Preview processes run server-side inside containerized environments.
  - The iframe preview runs under an isolated origin to prevent previewed code from accessing editor authentication cookies or WebSocket session tokens.
* **Navigation Controls**:
  - Path input bar supporting route navigation (e.g. `http://localhost:3001/products`).
  - Viewport presets for Desktop, Tablet, and Mobile device testing.
  - Manual reload and pop-out actions.
* **Build Server Feedback**: Integrated terminal output displaying server startup status and hot-module reload durations.

---

## 5. Proctored Technical Interview Intelligence & Telemetry

Sync-Craft includes an evaluation suite for technical hiring, designed to verify candidate workflow integrity without invasive tracking software.

![Proctored Interview Telemetry](image/interview-mode-telemetry.png)

### Evaluation Metrics
* **Candidate Communication**: Audio and video status tiles embedded directly in the top bar alongside the interview countdown timer.
* **Keystroke Dynamics**:
  - Typing cadence telemetry measuring Words Per Minute (WPM) and inter-keystroke interval distribution.
  - Statistical variance analysis distinguishing natural human cadence from scripted input.
* **Integrity Monitoring**:
  - **Paste Burst Detection**: Identifies sudden bulk insertions exceeding defined thresholds and records their provenance.
  - **Window Focus Tracking**: Logs tab blur and window switching events with cumulative duration.
* **Audit Timeline**: Chronological event stream logging test runs, external pastes, and window switches for post-interview review.
* **Test Suite Verification**: Direct unit test runner displaying test pass/fail results beneath the editor.

---

## 6. Multi-File Workspace Export

* Full directory tree traversal: packages all project files and subfolders into a single `.zip` archive via `JSZip`.
* Reflects live Yjs synchronized state rather than only the active editor buffer.
