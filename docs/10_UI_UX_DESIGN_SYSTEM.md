# UI/UX Design System Specification - Sync-Craft

## 1. Design Philosophy

Sync-Craft adheres to an understated, utilitarian, and distraction-free monochrome aesthetic engineered specifically for developers and evaluators:

* **Strict Monochrome Palette**: No purple, indigo, or glowing neon gradients. High visual focus is achieved through subtle value contrast: white and shades of white for light mode, and black and shades of charcoal for dark mode.
* **Unexpected Typography Pairing**: Replaces conventional defaults (Inter, Roboto, Fraunces) with **Urbanist** for UI and interface headings, paired with **IBM Plex Mono** for editor buffers, terminals, and telemetry readouts.
* **Asymmetric Architectural Layouts**: Replaces cookie-cutter, symmetrical 3-column card layouts with asymmetric grids, overlapping inspector drawers, dense data-density tables, and intentional whitespace.
* **Restrained Technical Copy**: Zero cliché startup marketing copy, zero overused em-dashes, and no decorative emojis. Content is presented in concise, direct engineering terms.

> **Important Note on Asset Mockups in `docs/image/`**:
> The screenshots located in `docs/image/` illustrate component placement, layout hierarchies, and functional views developed during early feature exploration. As specified by the design directives in this document, the production implementation strips out all purple/indigo glows and saturated gradients in favor of the pure monochrome palette documented below.

---

## 2. Color Palette & Surface Tokens

### Dark Mode (Default)
| Surface Role | Hex Value | Application |
|---|---|---|
| Background Base | `#000000` | Pure black root application background |
| Surface Primary | `#0A0A0A` | Editor canvas, main panels |
| Surface Secondary | `#121212` | Sidebars, bottom dock, terminal container |
| Surface Elevated | `#181818` | Dropdown menus, floating inspector cards, modals |
| Border Subtle | `#262626` | 1px dividers, panel boundaries, tab separators |
| Border Focus | `#525252` | Active input outline, selected tab border |
| Text Primary | `#EDEDED` | Main code text, active labels, primary headings |
| Text Secondary | `#A3A3A3` | Breadcrumbs, file tree paths, inactive tabs |
| Text Muted | `#525252` | Line numbers, subtle timestamps, shortcut keys |

### Light Mode
| Surface Role | Hex Value | Application |
|---|---|---|
| Background Base | `#FFFFFF` | Pure white root canvas |
| Surface Primary | `#F9FAFB` | Editor canvas, main panels |
| Surface Secondary | `#F3F4F6` | Sidebars, terminal container |
| Surface Elevated | `#FFFFFF` | Modals, inspector cards with subtle shadow |
| Border Subtle | `#E5E7EB` | 1px panel boundaries and tab dividers |
| Border Focus | `#9CA3AF` | Focused inputs, active tab indicators |
| Text Primary | `#111827` | Headings, active code, labels |
| Text Secondary | `#4B5563` | Inactive tabs, metadata |
| Text Muted | `#9CA3AF` | Line numbers, guide borders |

---

## 3. Typography Specification

### Font Families
* **UI & Headings**: `Urbanist`, -apple-system, BlinkMacSystemFont, sans-serif
  * Clean, geometric grotesque proportions with distinct architectural letterforms.
  * Weight distribution: Light (`300`), Regular (`400`), Medium (`500`), SemiBold (`600`).
* **Code, Terminal & Telemetry**: `IBM Plex Mono`, monospace
  * Industrial monospace engineered for clarity and code scanning.
  * Operator ligatures supported.

### Typographic Scale
| Level | Font | Size | Weight | Tracking | Line Height |
|---|---|---|---|---|---|
| Workspace Title | Urbanist | 18px | 600 | -0.02em | 1.2 |
| Section Header | Urbanist | 13px | 600 | +0.04em (All Caps) | 1.4 |
| UI Label | Urbanist | 13px | 500 | 0 | 1.4 |
| Body / Help Text | Urbanist | 12px | 400 | 0 | 1.5 |
| Editor Code | IBM Plex Mono | 13px | 400 | 0 | 1.6 |
| Terminal Output | IBM Plex Mono | 12px | 400 | 0 | 1.5 |
| Telemetry Metric | IBM Plex Mono | 11px | 500 | +0.02em | 1.3 |

---

## 4. Layout Architecture & Component Rules

### Grid & Composition Rules
1. **Asymmetric Splits**: Avoid 50/50 split ratios. The primary workspace defaults to an asymmetric split (e.g. 72% editor / 28% inspector; or 64% editor / 36% preview).
2. **No Generic 3-Column Floating Cards**: Information is displayed using asymmetric two-column splits, full-width status bars, dense data rows, or tabbed inspector panels.
3. **Overlapping Drawers**: Panels such as the Chaos Simulator or Telemetry Inspector slide out as sharp 1px-bordered docked drawers rather than rounded bubbly popups.
4. **Sharp Geometry**: Corner radii are kept minimal: `rounded-none` or `rounded-sm` (2px to 4px maximum). No pill-shaped buttons with heavy rounded corners.

### Key Components

#### 1. Header Bar
* Height: 44px (`h-11`), border bottom `1px solid #262626`.
* Left: Compact Sync-Craft logo mark + project name (`Urbanist 14px, font-semibold`).
* Center: Minimalist text badge showing active status: `[SIMULATED NETWORK: ACTIVE]` or `[OFFLINE]`.
* Right: Collaborator badge stack (plain text initials with monochrome borders), minimalist Share action.

#### 2. Editor & Tabs
* Tab Bar: 32px height, `border-b border-[#262626]`.
* Active Tab: Highlighted by a 1px solid white top border (`border-t-2 border-white`) on pure black.
* Inactive Tab: `#121212` background with `#737373` muted text.
* Monaco Theme: Strict high-contrast monochrome theme (`vs-dark` customized with grayscale token coloring).

#### 3. Terminal & Execution Panel
* Pure `#000000` background with clean `#EDEDED` font.
* Top bar: 28px height with clean monospace tabs (`TERMINAL`, `STDIN`, `PROBLEMS`, `OUTPUT`).
* Dedicated stdin line buffer: Simple full-width input field with `#262626` border.

#### 4. Chaos & Network Simulator Drawer
* Clean right-hand docked drawer (`w-80 border-l border-[#262626] bg-[#0A0A0A]`).
* Slider inputs: Unstyled or sharp grayscale range bars with monospace numeric readouts (`350ms`, `15%`).
* Network Partition: Simple toggle switch without color tinting (active = white knob on black track).

---

## 5. Keyboard Shortcuts

| Command | macOS | Windows / Linux |
|---|---|---|
| Execute Code | Cmd + Enter | Ctrl + Enter |
| Toggle Live Web Preview | Cmd + Shift + P | Ctrl + Shift + P |
| Toggle Terminal Panel | Cmd + ` | Ctrl + ` |
| Quick File Search | Cmd + P | Ctrl + P |
| Command Palette | Cmd + K | Ctrl + K |
| Save Workspace Snapshot | Cmd + S | Ctrl + S |
| Scoped Undo | Cmd + Z | Ctrl + Z |
| Scoped Redo | Cmd + Shift + Z | Ctrl + Shift + Z |
| Toggle Network Chaos Panel | Cmd + Alt + C | Ctrl + Alt + C |
| Toggle History Replay | Cmd + Alt + T | Ctrl + Alt + T |
