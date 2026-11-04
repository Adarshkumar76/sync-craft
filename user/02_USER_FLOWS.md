# User Flows & Visual Interaction Journeys - Sync-Craft

This document outlines the user interaction journeys across Sync-Craft, mapped to sequence diagrams and visual interface layouts.

> **Visual Assets Note**:
> The screenshots referenced below illustrate workflow layouts and interactive hierarchies. In production, all interface elements strictly follow the minimalist monochrome design system specified in `docs/10_UI_UX_DESIGN_SYSTEM.md` (pure black, shades of charcoal, pure white, and clean borders without purple, indigo, or glowing neon gradients).

---

## 1. Landing & Authentication Flow

Users access Sync-Craft through the root domain or via an invite link. Authentication supports Google OAuth, GitHub OAuth, or Email magic link / JWT credentials.

```mermaid
flowchart LR
    Landing["Landing Page"] --> Choice{"Auth Method"}
    Choice -->|"OAuth"| OAuth["Google / GitHub Login"]
    Choice -->|"Email"| Email["Magic Link / Password"]
    OAuth --> Session["JWT / Session Issuance"]
    Email --> Session
    Session --> Dashboard["Redirect to /dashboard"]
```

![Landing and Authentication](../docs/image/auth-landing.png)

---

## 2. Project Dashboard & Management Flow

The dashboard allows users to manage active workspaces, separate owned projects from shared workspaces, monitor plan quotas, and initiate workspace actions.

```mermaid
flowchart TD
    Dashboard["Dashboard (/dashboard)"] --> TabChoice{"Filter Tabs"}
    TabChoice -->|"My Projects"| Owned["Owned Workspaces List"]
    TabChoice -->|"Shared with Me"| Shared["Collaborator Workspaces"]
    Dashboard --> QuickActions["Quick Actions Drawer"]
    QuickActions -->|"Create Workspace"| Modal["Trigger Template Modal"]
    QuickActions -->|"Join with Invite"| InviteInput["Enter Invite Token"]
```

![Project Dashboard](../docs/image/dashboard-dark.png)

---

## 3. Workspace Creation & Template Selection Flow

When creating a new workspace, the user provides project metadata and selects a verified template:

```mermaid
flowchart TD
    ClickCreate["Click '+ New Workspace'"] --> OpenModal["Open Template Modal"]
    OpenModal --> FillMeta["Input Workspace Name & Visibility"]
    FillMeta --> SelectTemplate{"Select Template"}
    SelectTemplate --> T1["Node.js Fullstack (Next.js 14)"]
    SelectTemplate --> T2["Python Full Environment (FastAPI)"]
    SelectTemplate --> T3["C++ Competitive Sandbox"]
    SelectTemplate --> T4["Single Script Scratchpad"]
    SelectTemplate --> T5["Blank Workspace"]
    T1 & T2 & T3 & T4 & T5 --> Submit["Create Workspace"]
    Submit --> API["POST /api/projects"]
    API --> Redirect["Redirect to /workspace/[id]"]
```

![Create Workspace Modal](../docs/image/create-workspace-modal.png)

---

## 4. Main Collaborative IDE Flow

Opening a workspace hydrates cached file state from IndexedDB, dynamically mounts Monaco without server rendering, and opens the binary WebSocket connection.

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer
    participant Browser as Monaco & Yjs (Client)
    participant IDB as IndexedDB (Browser Cache)
    participant Server as Node.js WebSocket Gateway
    participant Piston as Piston Container (:2000)

    User->>Browser: Open /workspace/[id]
    Browser->>IDB: Hydrate local Y.Doc
    IDB-->>Browser: Cached files & CRDT state
    Browser->>Server: Connect WebSocket (send state vector)
    Server-->>Browser: Missing binary Yjs deltas
    Browser->>Browser: Merge CRDT deltas (100% convergence)
    User->>Browser: Edit code in Monaco
    Browser->>Server: Stream binary update (Uint8Array)
    User->>Browser: Click 'Run Code'
    Browser->>Server: POST /api/execute (multi-file payload)
    Server->>Piston: Forward to Piston sandbox
    Piston-->>Server: stdout / stderr / exitCode
    Server-->>Browser: Stream output to Xterm.js
```

![Collaborative IDE Workspace](../docs/image/workspace-ide-dark.png)

---

## 5. Collaborator Invitation & Membership Claim Flow

Project owners generate role-based invite URLs to onboard peers directly into active workspaces.

```mermaid
flowchart LR
    Owner["Workspace Owner"] --> GenLink["Generate Invite URL (/invite/[token])"]
    GenLink --> Peer["Collaborator Receives Link"]
    Peer --> ClaimPage["View Invite Details Page"]
    ClaimPage --> AuthCheck{"Authenticated?"}
    AuthCheck -->|"Yes"| Claim["Claim Membership (POST /api/invites/claim)"]
    AuthCheck -->|"No"| Login["Sign In via Google/GitHub"]
    Login --> Claim
    Claim --> JoinRoom["Redirect to /workspace/[id]"]
```

![Workspace Invitation and Join](../docs/image/workspace-invite.png)

---

## 6. Live Web Preview Flow

For full-stack templates, developers can inspect their application in an isolated preview pane alongside the editor buffer.

```mermaid
flowchart LR
    DevServer["Containerized Dev Server (:3001)"] --> Proxy["Isolated Preview Proxy"]
    Proxy --> PreviewIframe["Embedded iframe in Workspace"]
    Monaco["Monaco Edits"] -->|"HMR / Fast Refresh"| DevServer
    DevServer -->|"Fast Refresh (42ms)"| PreviewIframe
```

![Live Web Preview](../docs/image/live-web-preview.png)

---

## 7. Offline Resilience & Network Simulation Flow

When network connectivity is interrupted (or simulated via the Chaos Panel), editing continues uninterrupted.

```mermaid
flowchart TD
    Online["Active Real-Time Collaboration"] --> Drop{"Network Disconnect / Chaos Inject"}
    Drop --> Offline["Offline Mode Engaged"]
    Offline --> LocalEdit["User continues typing in Monaco"]
    LocalEdit --> Buffer["Mutations buffered in IndexedDB"]
    Buffer --> Reconnect{"Network Reconnected"}
    Reconnect --> Sync["State Vector Exchange with Server"]
    Sync --> Converge["Deterministic Merging (Zero Conflicts)"]
    Converge --> Online
```

![Chaos Simulation Panel](../docs/image/chaos-simulation-panel.png)

---

## 8. Time-Travel Replay & Evaluation Flow

Users and interview evaluators can inspect past states, playback edits, and analyze telemetry.

```mermaid
flowchart LR
    IDE["Workspace IDE"] --> Mode{"Action"}
    Mode -->|"Scrub History"| Replay["Time-Travel Scrubber & Authorship Heatmap"]
    Mode -->|"Proctored Interview"| Interview["Keystroke Cadence & Integrity Telemetry"]
```

| Time-Travel Session Replay | Proctored Interview Telemetry |
|:---:|:---:|
| ![Time-Travel Replay](../docs/image/time-travel-replay.png) | ![Interview Telemetry](../docs/image/interview-mode-telemetry.png) |
