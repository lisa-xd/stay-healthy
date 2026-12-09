# Stay Healthy ⚫ · Next.js (Vercel-ready)

A dark, **#000** streaming front-end for your PornAPI catalogue — light, high-contrast links,
a warm healthy palette (rose → peach, mint accents), the custom logo, and fully responsive
desktop / tablet / mobile layouts.

**Version 2:** the standalone Express server is gone. This is a full **Next.js 14 (App Router)**
app where the API proxy lives in **serverless route handlers** — so it deploys to **Vercel**
with no server to manage. Your PornAPI key stays in server-side environment variables and is
never shipped to the browser.

---

## 1 · Why Next.js instead of the Express version

| | Express build (v1) | Next.js build (v2, this one) |
|---|---|---|
| Hosting | Needs a long-lived Node process (VPS, Render, Railway…) | **Vercel only** — static pages from the CDN, API routes as serverless functions |
| API proxy | One Express middleware | 12 file-based route handlers under `app/api/` |
| Caching | In-memory `Map` (dies with the process) | CDN + `next: { revalidate }` + `s-maxage` / `stale-while-revalidate` headers |
| Scaling | You scale the box | Vercel scales automatically, per-request |
| Config | `.env` file | Vercel → Settings → Environment Variables |

Both builds share the same CSS theme, logo, and UI logic — the Next.js version just swaps
the transport for serverless route handlers.

---

## 2 · Run locally

```bash
cd stay-healthy-next
npm install

cp .env.example .env.local        # add PORNAPI_KEY (and EMBED_APP_ID if you have one)
npm run dev                       # → http://localhost:3000
```

Node **18.18+**. No database, no build config to edit.

---

## 3 · Deploy to Vercel

### Option A — Dashboard (no CLI needed)

1. Push this folder to a Git repo (GitHub / GitLab / Bitbucket).
2. **vercel.com → Add New → Project → Import** the repo.
3. Framework preset is detected as **Next.js** — leave the defaults
   (Build `next build`, no output override). `vercel.json` pins the runtime.
4. **Settings → Environment Variables** — add:

   | Name | Value |
   |---|---|
   | `PORNAPI_KEY` | your PornAPI key |
   | `PORNAPI_BASE` | `https://pornapi.sbs/wp-json/video-library/v1` |
   | `EMBED_BASE` | `https://pornapi.sbs/` |
   | `EMBED_APP_ID` | `vlp_…` (optional) |

5. **Deploy.** Done — the site and the `/api/*` proxy are live on your `*.vercel.app` domain.

### Option B — CLI

```bash
npm i -g vercel
vercel                    # link / first deploy (preview)
vercel env add PORNAPI_KEY   # repeat for the other variables
vercel --prod             # production
```

### After deploying — one manual step (important)

The PornAPI **player only plays on approved domains**. In the PornAPI portal
(My app → Domains) add:

- your production domain (`your-site.vercel.app` or a custom domain), and
- `localhost` while developing.

Until the domain is approved you'll see the provider's "Video unavailable — embedding is
limited to approved domains" notice inside the player; cards, search and metadata all work
regardless.

> Optional: add a custom domain in Vercel → Settings → Domains, and use that same domain in
> your PornAPI app's approved list.

---

## 4 · Project structure

```
stay-healthy-next/
├─ app/
│  ├─ layout.js               Root layout: metadata, viewport, theme colour
│  ├─ page.js                 Server component → passes `keyConfigured` to the client shell
│  ├─ not-found.js            404 page
│  ├─ globals.css             ← the full theme (tokens, components, responsive rules)
│  └─ api/                    Serverless route handlers (the key lives here, server-side only)
│     ├─ videos/route.js      GET /api/videos
│     ├─ videos/[id]/route.js GET /api/videos/:id
│     ├─ search/route.js      GET /api/search?q=
│     ├─ player/[id]/route.js GET /api/player/:id
│     ├─ taxonomies, tags, channels, networks, actors, stats, health
├─ components/Site.js         Client shell (markup: header, hero, grid, dialogs, footer)
├─ lib/pornapi.js             Shared server helpers: key, URL builder, whitelists, caching
├─ public/
│  ├─ assets/css/             (served by the CDN)
│  ├─ assets/js/app.js        UI logic (vanilla ES module, hydrated once by <Site/>)
│  └─ assets/img/logo.svg     Custom logo + favicon
├─ tools/mock-api.mjs         Local mock of the PornAPI endpoints (dev only)
└─ vercel.json                Framework + function duration config
```

### How the API layer works

- `lib/pornapi.js` is **server-only**. It reads `process.env.PORNAPI_KEY`, forwards it upstream as
  `Authorization: Bearer …` + `X-VL-Key`, whitelists the documented query parameters per endpoint,
  and adds a `playback_url` (`?vl_embed=<id>`, optional `app`/`autoplay`) to every video.
- Each route under `app/api/` is a thin serverless function using that helper.
- Caching: `next: { revalidate: 5 }` for lists, longer for stats/taxonomies, plus
  `public, s-maxage=…, stale-while-revalidate=…` response headers so Vercel's CDN absorbs traffic
  and you stay comfortably inside your PornAPI rate limits.
- Errors map to clean JSON: `400` for bad ids / short searches, `502/504` when upstream fails,
  upstream `401/429` passed through with their message.

### Front-end

- Vanilla-module UI (`public/assets/js/app.js`) mounted once from `components/Site.js` via
  `useEffect` — no framework state to hydrate the grid, no layout shift.
- Same features as v1: age gate (18+), live hero stats, collections (New / Trending / Most viewed /
  4K / Full length), sort, debounced search, pagination, watch dialog with deep links (`?v=id`),
  skeletons, and a design-preserving *Preview mode* when no key is configured (`keyConfigured`
  comes from the server, no extra round-trip).

---

## 5 · Verify without spending quota

```bash
node tools/mock-api.mjs                       # terminal 1 — mock PornAPI on :3999
PORNAPI_KEY=test PORNAPI_BASE=http://127.0.0.1:3999 npm run dev   # terminal 2
```

The whole flow (cards + posters, pagination, search, watch dialog, embed URL builder) was
verified this way against the documented response shapes.

---

## 6 · Notes

- Content is streamed by the provider; this site never hosts video files.
- 18+ only. The age gate stores a single cookie (`sh_age=1`); no personal data is collected.
- The Express version from v1 is kept in `../stay-healthy/` if you ever want to self-host instead.
