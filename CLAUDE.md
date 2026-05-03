# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install         # Install dependencies
npm run dev         # Start both frontend (port 3000) and backend (port 3001) concurrently
npm run dev:client  # Frontend only (Vite)
npm run dev:server  # Backend only (Node/Express)
npm run build       # Build to /build directory
```

No test suite is configured.

## Architecture

Full-stack game with a React frontend and an Express/SQLite backend.

**Frontend** (`src/`) — Vite + React 18 + TypeScript, runs on port 3000.

**Backend** (`server/`) — Express 5 + better-sqlite3, runs on port 3001. The frontend talks to it at `http://localhost:3001/api`. The SQLite database is persisted at `server/game.db` (created on first run).

### Game flow

1. On load, a landing overlay blocks the game until the user signs in, signs up, or chooses guest mode (`AuthContext` controls `user` / `isGuest`).
2. `initializeGame()` randomly assigns `hasTreasure: true` to one of 3 boxes.
3. `openBox()` flips a box, plays audio, updates score (+100 treasure / -50 skeleton), and ends the round when treasure is found.
4. On round end (`gameEnded`), scores are saved via `POST /api/scores` (authenticated users only), then a 3-second countdown auto-starts the next round.

### State in `App.tsx`

| State | Purpose |
|-------|---------|
| `boxes[]` | Three boxes: `{ id, isOpen, hasTreasure }` |
| `score` | Running score for the current round |
| `gameEnded` | Triggers score save and countdown |
| `countdown` | 3→0 timer; reaching 0 calls `initializeGame()` |
| `scoreHistory` | Recent scores fetched after each round (authenticated users) |
| `authModalOpen / authModalTab` | Controls the sign-in/sign-up dialog |

### Auth

JWT tokens are issued by the backend and stored in `localStorage` (`auth_token`, `auth_user`). `AuthContext` exposes `login`, `register`, `logout`, `playAsGuest`, `saveScore`, and `fetchScores`. Guest mode skips all API calls.

### Backend API

| Route | Description |
|-------|-------------|
| `POST /api/auth/register` | Create account (bcrypt hash, JWT response) |
| `POST /api/auth/login` | Authenticate (JWT response) |
| `POST /api/scores` | Save a round score (requires `Authorization: Bearer <token>`) |
| `GET /api/scores` | Fetch score history for the authenticated user |

JWT middleware lives in `server/middleware/auth.js`. Database schema (users + scores tables) is initialized in `server/db.js`.

## Key Files

| Path | Purpose |
|------|---------|
| `src/App.tsx` | Game state, logic, and UI |
| `src/contexts/AuthContext.tsx` | Auth state, API calls, localStorage persistence |
| `src/components/AuthModal.tsx` | Sign in / sign up dialog |
| `server/index.js` | Express app entry point |
| `server/db.js` | SQLite setup (better-sqlite3), creates tables on first run |
| `server/routes/auth.js` | Register and login endpoints |
| `server/routes/scores.js` | Score save and fetch endpoints |
| `src/components/ui/` | shadcn/ui component library (Radix UI + Tailwind) — pre-built, rarely needs editing |

## Tech Stack

- **React 18** + **TypeScript** via **Vite** (SWC), port 3000
- **Express 5** + **better-sqlite3** backend, port 3001
- **JWT** (`jsonwebtoken`) + **bcryptjs** for auth
- **Tailwind CSS v4** for styling
- **motion** (Framer Motion) for 3D chest flip animations
- **shadcn/ui** (Radix UI primitives) — component library under `src/components/ui/`
- **Lucide React** for icons
- **concurrently** to run frontend and backend together with `npm run dev`
