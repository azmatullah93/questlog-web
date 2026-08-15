# QuestLog Web

RPG-themed productivity tracker frontend. Gamifies your daily schedule with XP, levels, a sequential learning path, badges, and boss battles.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, TanStack React Query, Recharts, Socket.io, Zustand

## Local Setup

1. Clone the repo
2. `npm install`
3. Copy `.env.example` to `.env`:
   ```
   VITE_API_URL=http://localhost:3000
   VITE_WS_URL=http://localhost:3000
   ```
   (Defaults point to the backend running locally.)
4. `npm run dev` — starts on http://localhost:5173

Make sure the [questlog-api](../questlog_api) backend is running first.

## Env Vars

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3000` | Backend API base URL |
| `VITE_WS_URL` | `http://localhost:3000` | WebSocket server URL |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Type-check and production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run oxlint |
