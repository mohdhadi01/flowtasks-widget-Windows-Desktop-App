# FlowTasks Widget

**A glassmorphism desktop task widget for Windows — always visible, never in the way.**

> Personal productivity side project: native-feeling desktop UX, offline-first persistence, and production Windows packaging — built end-to-end with Electron and React.

![FlowTasks Widget Demo](./ss/image.png)

---

## Why I Built This

Most task apps live behind a browser tab or phone screen. I wanted a **daily command center on the desktop** — pinned above work, collapsed when I need focus, and back instantly from the system tray. FlowTasks is that widget: lightweight, beautiful, and engineered like a real shipped product, not a weekend demo.

---

## Highlights

| Area | What it demonstrates |
|------|----------------------|
| **Desktop engineering** | Frameless transparent window, system tray, global shortcuts, Windows auto-start |
| **Product UX** | Pin / unpin / collapse / hide-to-tray — intentional window states, no confusing disappear |
| **State & persistence** | Zustand + `electron-store`; tasks survive reboots |
| **Notifications** | Smart reminders (5 min before start, overdue alerts) |
| **Release pipeline** | Vite production build → `electron-builder` → NSIS installer + portable `.exe` |
| **Security** | Context isolation, preload bridge, no Node in renderer |

---

## Features

- **Glassmorphism UI** — adjustable solidness slider (CSS-driven, not brittle OS opacity)
- **Smart task sorting** — incomplete first, then by upcoming start time
- **Categories & priorities** — Work, Study, Personal with visual urgency cues
- **Recurring tasks** — daily, weekdays, weekends
- **Pin mode** — float above all apps (survives Win+D)
- **Collapse mode** — slim in-place bar instead of hiding the widget
- **System tray** — show, hide, pin, quit
- **Keyboard shortcuts** — `Ctrl+Shift+T` (focus), `Ctrl+N` (new task)
- **Boot persistence** — optional launch on Windows sign-in
- **Offline-first** — no backend required; data stored locally

---

## Tech Stack

![Electron](https://img.shields.io/badge/Electron-28-47848F?style=flat-square&logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-4-443F43?style=flat-square)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-11-0055FF?style=flat-square&logo=framer&logoColor=white)

| Layer | Technology |
|-------|------------|
| Desktop shell | Electron 28 |
| UI | React 18, Tailwind CSS 3, Framer Motion |
| Build | Vite 5 |
| State | Zustand |
| Persistence | electron-store (JSON on disk) |
| Packaging | electron-builder (NSIS + portable) |
| Utilities | date-fns, Lucide React, uuid |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Windows Desktop                          │
│  ┌──────────────┐    IPC (contextBridge)    ┌─────────────┐ │
│  │  Main Process │ ◄──────────────────────► │  Renderer   │ │
│  │  main.js      │                          │  React App  │ │
│  │  · Window     │                          │  · UI       │ │
│  │  · Tray       │                          │  · Zustand  │ │
│  │  · Notify     │                          │  · Modals   │ │
│  │  · Auto-start │                          └─────────────┘ │
│  └──────┬───────┘                                            │
│         │                                                    │
│         ▼                                                    │
│  electron-store  →  %APPDATA%/flowtasks-config/config.json  │
└─────────────────────────────────────────────────────────────┘
```

### Process model

- **Main process** (`main.js`) — owns the `BrowserWindow`, system tray, global shortcuts, native notifications, login-item auto-start, and pin/collapse window logic.
- **Preload** (`preload.js`) — exposes a typed `window.electronAPI` surface via `contextBridge` (no direct Node access in the UI).
- **Renderer** (`src/`) — React SPA built with Vite; talks to main only through IPC handlers.

### Data flow

1. App loads → renderer calls `electronAPI.tasks.get()`
2. User edits tasks → Zustand updates → `_persist()` saves via IPC
3. Main process writes to `electron-store` and schedules notification timers
4. Settings (pin, opacity, auto-start) sync both ways through `settings:*` IPC channels

---

## Project Structure

```
flowtasks-widget/
├── main.js              # Electron main: window, tray, IPC, notifications
├── preload.js           # Secure renderer ↔ main bridge
├── scripts/
│   ├── dev.js           # Dev launcher (handles paths with spaces on Windows)
│   └── generate-icon.js # PNG → ICO for Windows packaging
├── src/
│   ├── App.jsx          # Root layout, collapse/modal orchestration
│   ├── components/      # Header, TaskList, TaskItem, Settings, modals
│   ├── store/           # Zustand task store + sorting/filter logic
│   ├── styles/          # Glassmorphism CSS, Tailwind globals
│   └── utils/           # Opacity mapping helpers
├── assets/              # App & tray icons
├── ss/                  # Screenshots for docs
└── release/             # Built installers (gitignored)
```

---

## Engineering Decisions

**CSS glass opacity instead of `BrowserWindow.setOpacity()`**  
OS-level opacity caused glitches on Windows. Solidness is driven by a CSS `--glass-alpha` variable mapped from the settings slider — smoother and more predictable.

**Collapse instead of minimize**  
Minimizing a frameless always-on-top widget felt like it vanished. Collapse resizes the window to a slim bar in place so the user never loses context.

**Native login items over third-party auto-launch**  
Switched to Electron's `app.setLoginItemSettings()` for reliable Windows startup registration and cleanup of stale dev entries.

**Time-based auto-sort**  
Manual drag-and-drop conflicted with “show me what's next” ordering. Tasks sort by upcoming start time automatically.

---

## Getting Started

### Prerequisites

- Node.js 20+
- Windows 10/11 (primary target)

### Development

```bash
git clone https://github.com/YOUR_USERNAME/flowtasks-widget.git
cd flowtasks-widget
npm install
npm run dev
```

### Production build

```bash
npm run release
```

Outputs in `release/`:

- `FlowTasks Setup 1.0.0.exe` — NSIS installer
- `FlowTasks 1.0.0.exe` — portable executable

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + Shift + T` | Show / focus widget |
| `Ctrl + N` | New task |
| `Esc` | Close modal / settings |

---

## Roadmap

- [ ] Auto-reset recurring tasks at midnight
- [ ] macOS build target
- [ ] Cloud sync (optional)

---

## Author

Built by **[Your Name](https://github.com/YOUR_USERNAME)** — full-stack / desktop developer.

If you're a founder or hiring manager reviewing this repo: this project reflects how I approach product work — **ship real UX, handle edge cases, and package for users**, not just demo in dev mode.

---

## License

MIT
