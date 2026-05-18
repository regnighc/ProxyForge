# ProxyForge — Trading Card Proxy Maker

Print-perfect A4 proxy sheets for **Pokémon TCG**, **Magic: The Gathering**, and **Disney Lorcana**.

Disclaimer! This is absolutely well and truly, shamelessly vibe coded. I made it for my own convenience so use it or dont.

## Features

- 🃏 **Multi-format card sizes** — Pokémon (63×88 mm), MTG (63.5×88.9 mm), Lorcana (63×88 mm)
- 📄 **Optimised A4 grid** — zero-gap layout, perfectly centred, maximises cards per sheet
- 🖱️ **Drag & drop uploads** — drag images straight onto card slots, or click to browse
- 💾 **Save / Load templates** — export JSON, re-import later to restore your layout
- 🖨️ **Print directly** — browser print at exact physical dimensions
- 📤 **Export PDF** — full-resolution PDF for sharing or archiving
- 🗂️ **90-day image storage** — uploaded images kept server-side for 90 days

## Quick Start (Docker)

```bash
# Clone / copy the project
git clone <repo-url> card-proxy-maker
cd card-proxy-maker

# Build and start
docker compose up --build -d

# Open in browser
open http://localhost:12825
```

## Update

```bash
docker compose up --build -d --remove-orphans
```

## Development

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend (new terminal)
cd frontend && npm install && npm run dev
# → http://localhost:5173
```

## Architecture

- **Frontend**: React + Vite, served by Nginx
- **Backend**: Node.js + Express, handles image uploads
- **Storage**: Docker named volume (`card_data`), images auto-purged after 90 days

See [`CLAUDE_REFERENCE.md`](./CLAUDE_REFERENCE.md) for full technical documentation.
