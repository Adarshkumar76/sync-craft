# Sync-Craft

> **The Offline-First, Real-Time Collaborative Cloud IDE with Sandboxed Execution & Deterministic CRDT Synchronization.**

---

## Overview

**Sync-Craft** is a next-generation, browser-based collaborative development environment designed for distributed engineering teams, pair programming, and proctored technical interviews.

Traditional cloud IDEs break down the moment a developer loses network connectivity, encounters flaky Wi-Fi, or struggles with concurrent edit conflicts. Sync-Craft eliminates this friction with an **offline-first architecture**, allowing developers to write, edit, and navigate multi-file workspaces completely offline with guaranteed, mathematically deterministic conflict resolution upon reconnection.

---

## Key Capabilities

### ⚡ Seamless Real-Time Collaboration
* **Sub-50ms Peer Synchronization**: Multi-cursor, live selection highlighting, and low-latency keystroke broadcasting.
* **Independent Undo/Redo Stacks**: Every collaborator maintains their own private undo history without reversing teammates' concurrent changes.
* **Presence & Awareness**: See exactly where collaborators are working across any file in the workspace in real time.

### 📶 True Offline-First Resilience
* **Zero-Loss Offline Editing**: Continue coding without an active internet connection. All project files, buffer changes, and navigation states persist locally in the browser.
* **Automatic Conflict-Free Convergence**: When back online, local edits merge smoothly with remote changes using binary Conflict-Free Replicated Data Types (CRDTs).
* **Self-Contained Editor Assets**: Instant startup and offline model caching without relying on external CDNs or network availability.

### 🖥️ Multi-File Workspace & Sandboxed Execution
* **Full Multi-File File System**: Create, rename, nest, and organize complex directory trees with instantaneous cross-peer synchronization.
* **Isolated Multi-Language Sandbox**: Execute complete projects across languages (Python, JavaScript, TypeScript, C++, Go, Rust, and more) in a secure, sandboxed execution environment.
* **Interactive Streaming Terminal**: Real-time program output, error streams, and interactive standard input (stdin) buffering rendered directly in the browser.
* **Live Web Preview**: Isolated sandbox previews for web applications with secure origin boundaries.
* **One-Click Workspace Export**: Download complete project archives preserving the synchronized workspace file tree.

---

## Standout Innovations

### ⏱️ Time-Travel CRDT Replay Engine
Inspect the lifecycle of any project. Step backward and forward through every micro-edit with interactive timeline scrubbing, revision playback, and author attribution heatmaps to understand how code evolved.

### 🤖 AI as a First-Class Collaborative Peer
Instead of overwriting document buffers with bulk string replacements, Sync-Craft's AI assistant joins the workspace as an active CRDT peer. The AI streams incremental edits, maintains its own visible cursor and presence, and collaborates side-by-side with human developers without race conditions.

### 🛡️ Proctored Technical Interview Intelligence
Built-in evaluation telemetry tailored for hiring and assessment:
* **Keystroke Dynamics**: Analyze cadence and interval distributions to evaluate problem-solving flow.
* **Focus & Activity Timeline**: Track workspace focus and external switching events transparently.
* **Code Provenance Tracking**: Differentiate between organically typed logic, refactors, and external paste events.

### 🧪 Built-In Chaos Engineering Simulator
An interactive network control suite allowing developers and evaluators to inject synthetic latency, simulate variable packet drop rates, and trigger network partitions to observe CRDT convergence live.

---

## Target Use Cases

* **Distributed Engineering Teams**: Pair-program and debug across different time zones and intermittent network connections.
* **Technical Hiring & Assessments**: Conduct comprehensive, proctored coding interviews with real-time observation, replay history, and telemetry.
* **Education & Code Mentorship**: Instructors can guide students live inside shared workspaces, demonstrate code execution, and review individual contribution history.
* **Field & Travel Development**: Code uninterrupted in transit, airplanes, or low-connectivity environments.

---

## Project Status

Sync-Craft is actively engineered around deterministic peer synchronization, modular architecture, and zero-compromise developer ergonomics.
