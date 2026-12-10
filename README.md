# Stay Healthy · Next.js

A pure `#000` dark-cinema streaming web application built with **Next.js 14 (App Router)** and **React 18**, featuring server-side multi-provider proxying, dedicated video watch pages with tailored recommendations, mobile-first responsive navigation, and zero API keys required.

> **Stay Healthy. Stay Happy. Stay Hungry.**

---

## Features

- **Zero-Key Built-In Server Proxy**: Aggregates live catalogs from **Eporner** and **Pornhub** through Next.js Route Handlers (`app/api/*`), resolving thumbnails, playback streams, and related videos server-side with no VPN or external API key required.
- **Dedicated Watch Pages (`/watch/[id]`)**: Every title opens on its own theater route with a proxy MP4 player, quality controls (`4K` / `HD` / `SD` where available), provider embed fallback, metadata, topic tags, share link copy, and curated **Up Next** recommendations.
- **Responsive Multi-Device Layout**:
  - **Desktop (`>= 900px`)**: Split hero with an interactive 3D kinetic cinema prism stage, top navigation bar, keyboard-shortcut search (`/`), and a 4-column catalog grid.
  - **Mobile & Tablet (`< 900px`)**: Compact header with collapsible search drawer, full-bleed hero copy and actions, 1–2 column grids, and a fixed bottom thumb-zone tab bar (`Explore`, `Trending`, `4K UHD`, `Search`).
- **Asset-Driven Icon & Brand System**: All UI icons (`public/assets/icons/*.svg`) and brand marks (`public/assets/img/logo.svg`, `public/assets/img/favicon.svg`) live in `public/assets/` with `must-revalidate` cache headers and zero inline SVG markup in components.
- **Privacy & Age Gate**: 18+ confirmation modal persisted via a single cookie (`sh_age=1`) and `localStorage` fallback. No user accounts or server-side viewing history.

---

## Quick Start

### Prerequisites

- **Node.js `18.18+`**
- `npm` (or `bun`)

### Run Locally

```bash
npm install
cp .env.example .env.local   # Optional: set SITE_URL if deploying behind a custom domain
npm run dev                  # Starts Next.js on http://localhost:3000
```

No database or third-party API credentials are required to run locally or in production.

---

## Project Structure

```text
.
├─ app/
│  ├─ layout.js                 Root HTML layout, Google Fonts, favicon, and metadata
│  ├─ globals.css               Complete dark theme tokens, responsive rules, and 3D stage keyframes
│  ├─ page.js                   Server-rendered landing & browse view with query/source sync
│  ├─ not-found.js              404 fallback page
│  ├─ watch/[id]/page.js        Dedicated video theater route with dynamic metadata & suggestions
│  └─ api/
│     ├─ videos/route.js        GET /api/videos — Unified catalog feed (New, Trending, 4K, Longest)
│     ├─ videos/[id]/route.js   GET /api/videos/:id — Single video details
│     ├─ search/route.js        GET /api/search?q= — Cross-provider search
│     ├─ stream/[id]/route.js   GET /api/stream/:id — Direct proxied MP4 stream resolver (Range-aware)
│     ├─ player/[id]/route.js   GET /api/player/:id — Player / embed metadata resolver
│     ├─ related/[id]/route.js  GET /api/related/:id — Related video suggestions
│     ├─ thumb/route.js         GET /api/thumb?url= — Allowlisted server-side thumbnail proxy
│     ├─ stats/route.js         GET /api/stats — Aggregated provider counts
│     ├─ taxonomies/route.js    GET /api/taxonomies — Available sources & category metadata
│     ├─ channels/route.js      GET /api/channels — Supported provider list
│     ├─ networks/route.js      GET /api/networks — Supported network list
│     ├─ tags/route.js          GET /api/tags — Tag taxonomy endpoint
│     ├─ actors/route.js        GET /api/actors — Performer taxonomy endpoint
│     ├─ config/route.js        GET /api/config — Safe runtime configuration summary
│     └─ health/route.js        GET /api/health (?deep=1) — Liveness & live provider check
├─ components/
│  ├─ AgeGate.js                18+ age verification dialog
│  ├─ BrowseClient.js           Landing hero, source/sort controls, collection tabs, grid, and pagination
│  ├─ HeroKineticStage.js       Desktop-only interactive 3D cinema prism stage
│  ├─ Icons.js                  CSS-masked UI icons backed by /public/assets/icons/*.svg
│  ├─ SiteFooter.js             Responsive footer with quick browse filters and age-gate trigger
│  ├─ SiteHeader.js             Sticky navigation bar, `/` search shortcut, mobile drawer & bottom tab bar
│  ├─ VideoCard.js              Catalog card with proxied poster, duration, 4K badge, and watch link
│  └─ WatchClient.js            Cinema player (MP4 proxy + embed toggle), quality selector, and Up Next rail
├─ lib/
│  ├─ format.js                 URL helpers, duration/view formatters, and collection definitions
│  └─ providers.js              Eporner & Pornhub adapters, allowlisted hosts, and proxy utilities
├─ public/assets/
│  ├─ icons/                    17 monochrome UI SVG icons rendered via CSS masks
│  └─ img/                      Website logo (logo.svg) and favicon (favicon.svg)
├─ tools/mock-api.mjs           Optional local mock server for offline testing
├─ next.config.mjs              Standalone build config, favicon rewrites, and cache headers
└─ vercel.json                  Vercel serverless function timeout configuration
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server on `0.0.0.0:3000` |
| `npm run build` | Build the production Next.js standalone bundle |
| `npm run start` | Serve the production build on `0.0.0.0:3000` |
| `npm run mock` | Run `tools/mock-api.mjs` for local offline API testing |

---

## Environment Variables

Only one optional variable is used (see `.env.example`):

| Variable | Required | Description |
|---|---|---|
| `SITE_URL` | No | Canonical public site URL for metadata or deployment origin headers |

---

## Deployment

### Vercel

1. Import the repository in Vercel (**Next.js** framework preset is detected automatically).
2. `vercel.json` configures `maxDuration: 15` seconds for `app/api/**/route.js`.
3. Deploy directly — no extra environment variables are required.

### Node Web Service (Render / Docker / VPS)

- **Build command**: `npm ci && npm run build`
- **Start command**: `npm run start -- -H 0.0.0.0 -p $PORT`
- **Health check path**: `/api/health` (or `/api/health?deep=1` to verify live upstream connectivity)

---

## Diagnostics

- `GET /api/health` returns `{"ok": true, "service": "stay-healthy", "keyRequired": false, "providers": ["all", "eporner", "pornhub"]}`.
- `GET /api/health?deep=1` tests live connectivity to each upstream provider and reports availability per source.
- Client requests use a 16-second abort timeout and server upstream fetches use strict timeouts with clean retry actions in the UI if a provider is temporarily slow.

---

## Disclaimer

This application acts as a front-end viewer and server-side metadata/stream proxy for third-party public sources and does not permanently host media files. Intended strictly for adults (**18+ only**).
