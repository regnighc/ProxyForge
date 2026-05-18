# ProxyForge — Claude Reference Document

> **Purpose**: This file exists so Claude can quickly understand the ProxyForge project in any future session.
> Reference this file at the start of any continuation session.

---

## 1. Project Overview

**ProxyForge** is a self-hosted web application for creating print-perfect trading card proxies.
It allows users to fill a print template with card images, then print directly or export a PDF
that, when printed at A4 size, produces cards at exact real-world dimensions.

**Primary use cases:**
- Pokémon TCG playtest proxies
- Magic: The Gathering playtest / art proxies
- Disney Lorcana proxies

**Stack:** React (Vite) frontend · Node.js/Express backend · Nginx reverse proxy · Docker Compose

---

## 2. Repository Structure

```
card-proxy-maker/
├── docker-compose.yml          # Full stack orchestration
├── .gitignore
│
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   └── src/
│       ├── index.js            # Express app entry point
│       ├── routes/
│       │   └── images.js       # POST /api/images/upload, GET/DELETE /api/images/:ref
│       └── utils/
│           ├── metadata.js     # Read/write /data/metadata.json (image registry)
│           └── cleanup.js      # node-cron job: purge images older than 90 days
│
└── frontend/
    ├── Dockerfile              # Multi-stage: Node build → Nginx serve
    ├── .dockerignore
    ├── nginx.conf              # SPA routing + /api + /uploads proxying
    ├── package.json
    ├── vite.config.js          # Dev proxy to backend:3001
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx             # Root state, upload logic, save/load/print/PDF
        ├── App.css
        ├── index.css           # Global tokens, dark theme, print media query
        ├── components/
        │   ├── Header.jsx/.css     # Branding + status pill
        │   ├── Toolbar.jsx/.css    # Size selector + Save/Load/Print/PDF/Clear
        │   ├── PrintArea.jsx/.css  # A4 canvas with CSS-transform scaling
        │   └── CardSlot.jsx/.css   # Individual card cell (drag-drop, upload, hover)
        └── utils/
            ├── cardSizes.js    # Card dimensions, grid calculation, mm→px conversion
            ├── api.js          # uploadImage(), checkImageRef()
            └── pdfExport.js    # jsPDF: loads images via canvas, embeds at mm size
```

---

## 3. Card Sizes & Grid Logic

All dimensions in **millimetres**. Grid is zero-gap (butts) for easy straight cuts.

| Format   | Width (mm) | Height (mm) | Cols on A4 | Rows on A4 | Cards |
|----------|-----------|-------------|------------|------------|-------|
| Pokémon  | 63        | 88          | 3          | 3          | 9     |
| MTG      | 63.5      | 88.9        | 3          | 3          | 9     |
| Lorcana  | 63        | 88          | 3          | 3          | 9     |

> **Note:** A4 is 210 × 297 mm. With 3 × 63 = 189 mm wide and 3 × 88 = 264 mm tall,
> there is a centering offset applied (10.5 mm horizontal, 16.5 mm vertical).
> This keeps cards centred on the page and away from unprintable margins.
>
> If a future card format were narrower (e.g. 52 mm wide), 4 columns would fit — the
> `calculateGrid()` function in `cardSizes.js` handles this automatically.

**Key utility: `calculateGrid(cardSize)`** → `{ cols, rows, total, usedW, usedH, offsetX, offsetY }`

---

## 4. Image Upload & Storage

- Images are POSTed as `multipart/form-data` to `POST /api/images/upload`
- Backend assigns a **UUID v4** as `ref` and stores the file at `/data/uploads/{ref}/{filename}`
- A JSON registry lives at `/data/metadata.json` mapping `ref → { ref, filename, mimetype, size, uploadedAt, expiresAt }`
- **Retention: 90 days** — a `node-cron` job runs daily at 03:00 and deletes expired entries + their directories
- Images are served statically at `/uploads/{ref}/{filename}` with `Access-Control-Allow-Origin: *` so the browser can draw them to a Canvas (required for PDF export)
- **Max upload size: 50 MB** (configurable in `images.js` and `nginx.conf`)

### Save/Load JSON format

```json
{
  "version": "1.0.0",
  "savedAt": "2025-01-15T12:00:00.000Z",
  "cardSizeKey": "pokemon",
  "cardSize": { "id": "pokemon", "name": "Pokémon TCG", "width": 63, "height": 88 },
  "grid": { "cols": 3, "rows": 3, "total": 9 },
  "cards": [
    { "slot": 0, "ref": "uuid-v4-here", "filename": "card.jpg", "imageUrl": "/uploads/uuid/card.jpg", "expiresAt": "...", "empty": false },
    { "slot": 1, "empty": true }
  ]
}
```

When loading, `imageUrl` is used directly (`/uploads/{ref}/{filename}`). If the image has expired, it will fail to load — future work: show per-slot expiry warnings.

---

## 5. Print & PDF Export

### Browser Print (`window.print()`)
- `@media print` CSS hides the header, toolbar, and all UI chrome
- `@page { size: 210mm 297mm portrait; margin: 0; }` ensures the browser treats the page as A4 with no margins
- The PrintArea div is `position: fixed; top: 0; left: 0; width: 210mm; height: 297mm` during print
- Card images use `object-fit: fill` so they fill the exact card slot with no letterboxing

### PDF Export (`jsPDF`)
- `exportToPDF()` in `pdfExport.js` creates an A4 jsPDF document in `mm` units
- Each card image is drawn to an off-screen Canvas (`crossOrigin: anonymous`) and converted to a JPEG data URL at **full natural resolution**
- `pdf.addImage()` places each image at exact mm coordinates matching the grid offsets
- Aliases are used to deduplicate identical images (same ref used multiple times)
- Output: `proxy-cards-{date}.pdf`

---

## 6. Responsive Scaling

The A4 canvas is a fixed pixel size (≈ 794 × 1123 px at 96 dpi). A `ResizeObserver` on
`<main>` measures the available width and applies a CSS `transform: scale(N)` to the canvas
wrapper so it always fits the viewport without overflow. This has **no effect on the actual
pixel dimensions** — jsPDF and print both receive real mm values.

---

## 7. Docker Deployment

```bash
# First deploy
docker compose up --build -d

# Update after code change
docker compose up --build -d --remove-orphans

# View logs
docker compose logs -f

# Stop
docker compose down

# Full reset (deletes all uploaded images)
docker compose down -v
```

**Services:**
- `frontend`: React/Nginx on host port `80` (configurable in docker-compose.yml)
- `backend`: Node/Express on internal port `3001` (not exposed to host by default)
- `card_data` volume: persists `/data` (uploads + metadata.json)

**Health checks** are configured on both containers. Frontend waits for backend to be healthy before starting.

---

## 8. Design System

**Aesthetic:** Dark "vault" theme — deep navy backgrounds, gold accent, monospace typography.

| Token           | Value              | Usage                  |
|-----------------|--------------------|------------------------|
| `--bg-base`     | `#070c18`          | Page background        |
| `--bg-surface`  | `#0c1526`          | Header/toolbar         |
| `--bg-card`     | `#131f33`          | Card slots             |
| `--gold`        | `#c8913a`          | Primary accent         |
| `--text`        | `#c4d0ee`          | Body text              |
| `--font-display`| Syne               | Headings, labels       |
| `--font-mono`   | DM Mono            | All other text         |

---

## 9. Development

```bash
# Backend (from /backend)
npm install
npm run dev          # node --watch src/index.js on port 3001

# Frontend (from /frontend)
npm install
npm run dev          # Vite dev server on port 5173, proxies /api + /uploads → 3001
```

Vite dev proxy is configured in `vite.config.js` — both `/api` and `/uploads` requests
are forwarded to `http://localhost:3001`.

---

## 10. Work Log

### v1.0.0 — Initial build (2025)

**Backend:**
- [x] Express server with Multer file upload (50 MB limit)
- [x] UUID-based image storage under `/data/uploads/{ref}/`
- [x] JSON metadata registry at `/data/metadata.json`
- [x] 90-day retention with daily cron cleanup job
- [x] GET `/api/images/:ref` for reference validation
- [x] Static serving of uploads with CORS headers for canvas access
- [x] GET `/api/health` endpoint
- [x] Dockerfile (Node 20 Alpine)

**Frontend:**
- [x] React + Vite project
- [x] Dark vault design system (CSS custom properties, DM Mono + Syne fonts)
- [x] `cardSizes.js` utility with Pokémon, MTG, Lorcana dimensions
- [x] `calculateGrid()` — automatic column/row fitting for any card size on A4
- [x] `Header` — branding + live card count status
- [x] `Toolbar` — size switcher, save/load, print, PDF export, clear all
- [x] `PrintArea` — A4 canvas with responsive CSS-transform scaling
- [x] `CardSlot` — drag-and-drop, click-to-upload, replace, remove, upload spinner
- [x] `App` — full state management, upload with instant blob preview, clean URL on server response
- [x] Save JSON — exports template with card refs and metadata
- [x] Load JSON — restores template from file, switches card size automatically
- [x] Browser print — @media print hides UI, A4 @page rule, exact mm sizing
- [x] PDF export — jsPDF, full-resolution canvas embedding, exact mm placement
- [x] Nginx config — SPA routing, /api proxy, /uploads proxy with CORS headers
- [x] Multi-stage frontend Dockerfile (Node build → Nginx)
- [x] Docker Compose — two services, named volume, health checks, internal network

---

## 11. Future Feature Ideas

### 🔄 Near-term (small scope)
- **Slot expiry warnings** — show a badge on slots whose server image expires within 7 days
- **Bulk upload** — drag multiple images onto the A4 area and fill slots sequentially
- **Slot reordering** — drag a filled card to a different slot position
- **Duplicate slot** — right-click context menu to copy a card to another slot
- **Fill all with same card** — option to repeat one image across all slots (test/playtest)
- **Image crop/zoom** — per-slot simple crop control (pan + scale within slot bounds)

### 🎨 Mid-term (medium scope)
- **Card back template** — second A4 page for card backs, aligned to front for double-sided printing
- **Bleed/safe-zone overlay** — toggleable guide lines showing safe print area and cut lines
- **Custom card size** — manual width/height entry for unsupported formats
- **Multi-page templates** — support more than one A4 sheet per template (e.g. 3 pages = 27 Pokémon cards)
- **Image library panel** — sidebar showing all previously uploaded images (within 90-day window) for drag-reuse
- **Template gallery** — pre-made layout templates (e.g. "9-card booster display")

### 🚀 Long-term (larger scope)
- **Card frame overlays** — optional transparent PNG frame overlays (Pokémon basic/stage, MTG frame types) composited over the uploaded art
- **Text layer** — add card name / mana cost / HP text on top of an image slot
- **Cloud sync** — optional account system to store templates server-side (not just JSON download)
- **Share link** — generate a short URL that encodes a template (image refs + layout) for sharing
- **Print queue** — queue multiple templates and print in one browser print job
- **Mobile support** — touch drag-and-drop, camera upload from mobile device
- **Foil overlay effect** — CSS/canvas holographic shimmer effect for preview (not exported)
- **Set symbol watermark** — optional small set symbol in card corners
- **REST API docs** — Swagger/OpenAPI spec for the backend for third-party integrations

---

*Last updated: 2025 · ProxyForge v1.0.0*
