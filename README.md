# Tunnel Rescue — 2-Player Online Co-op Game

> لعبة إنقاذ تعاونية أونلاين للاعبَين مع رموز غرف ومنطق لعبة على الخادم، بواجهة عربية.

[![Phaser](https://img.shields.io/badge/Phaser-3.90-2496ED)](https://phaser.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF)](https://vitejs.dev/)
[![WebSocket](https://img.shields.io/badge/Server-ws%20WebSocket-010101)](https://github.com/websockets/ws)
[![Playwright](https://img.shields.io/badge/Tested%20with-Playwright-2EAD33)](https://playwright.dev/)

## Overview

Tunnel Rescue is an original 2-player online co-op rescue game where two players team up,
share a room via a 4-letter code, and escort civilians to safety. The game runs on a
server-authoritative tick loop — all movement, scoring, and round logic are resolved on the
server, so both clients always see a consistent world. The interface is fully Arabic-localized
(right-to-left).

## Key Features

- **2-player online co-op** with simple 4-letter room codes
- **Server-authoritative tick loop** at 20 Hz (anti-cheat friendly — clients send input, server owns state)
- **Phaser scene flow:** Boot → Start → Game → HUD → RoundClear → GameOver
- **Arabic-localized UI** (RTL) for menus, room codes, and in-game overlays
- **Shared bond mechanic, escalating rounds, hazards, and a shared health pool** for true cooperative play
- **Playwright smoke + multiplayer tests** covering load, room flow, input sync, and disconnect handling

## Tech Stack

| Layer  | Technology |
| ------ | ---------- |
| Client | Phaser 3.90 + TypeScript, bundled with Vite |
| Server | Node.js `ws` WebSocket server (server-authoritative game loop) |
| Shared | TypeScript message-protocol types shared by client and server |
| Tests  | Playwright (headless Chromium with SwiftShader WebGL) |

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A modern browser with WebGL

### Install

```bash
npm install
```

### Run

Start the game server (WebSocket on `ws://localhost:3131`, health check on `http://localhost:3131/health`):

```bash
npm run server
```

In a second terminal, start the client dev server (`http://localhost:5173`):

```bash
npm run dev
```

Open `http://localhost:5173` in two browser tabs (or two machines): one player creates a room
and shares the 4-letter code, the other joins with it, then Player 1 starts the game.

### Production build

```bash
npm run build
npm run preview
```

## Testing

The project uses Playwright for end-to-end coverage. Install the test browser once:

```bash
npm run test:install
```

Then run the suite:

```bash
npm run test
```

- **Smoke spec** (`tests/smoke.spec.ts`) — the game loads, connects, and reaches the Start scene with no JS errors.
- **Multiplayer spec** (`tests/multiplayer.spec.ts`) — Player 1 creates a room, Player 2 joins, the game starts for both, keyboard input stays in sync across clients, and a disconnect notifies the partner.

Playwright boots both the Vite dev server and the game server automatically (see `playwright.config.ts`), and `vite build` passes cleanly.

## Project Structure

```
.
├── index.html              # Arabic RTL entry page, mounts the Phaser game
├── package.json            # Scripts: dev, build, server, test
├── vite.config.ts          # Vite dev server (port 5173)
├── playwright.config.ts    # Boots dev + game server, headless WebGL
├── tsconfig.json
├── shared/
│   └── types.ts            # Shared client/server message protocol (S2C / C2S, snapshots)
├── server/
│   ├── index.ts            # WebSocket + HTTP health server, room registry, 4-letter codes
│   ├── GameRoom.ts         # Server-authoritative room: 20 Hz tick, game logic, snapshots
│   └── tsconfig.json
├── src/
│   ├── index.ts            # Phaser game bootstrap (scenes + arcade physics)
│   ├── config.ts           # Tunable gameplay constants (world, bond, hazards, scoring)
│   ├── assets.ts
│   ├── scenes/             # BootScene, StartScene, GameScene, HUDScene, RoundClearScene, GameOverScene
│   ├── entities/           # Player, Civilian, Hazard, Wall
│   ├── network/            # NetworkManager (WebSocket client)
│   ├── input/              # InputManager (keyboard)
│   └── utils/              # GameState helpers
└── tests/
    ├── smoke.spec.ts       # Load + connect + reach StartScene
    └── multiplayer.spec.ts # Room flow, input sync, disconnect
```

## Status / Notes

This is an original portfolio/demo project that showcases real-time multiplayer architecture:
a server-authoritative game loop, a shared TypeScript protocol between client and server, and
automated multiplayer testing with Playwright. It is intended as a self-contained demonstration
of full-stack TypeScript game development rather than a hosted production service.
