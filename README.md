# Stay Healthy ⚫ · Next.js (Render / Vercel-ready)

A dark, **#000** streaming front-end for your PornAPI catalogue — light, high-contrast links,
a warm healthy palette (rose → peach, mint accents), the custom logo, and fully responsive
desktop / tablet / mobile layouts.

**Version 2:** the standalone Express server is gone. This is a full **Next.js 14 (App Router)**
app where the API proxy lives in **server route handlers**. It runs as a Node web service on
Render or as serverless functions on Vercel. Your PornAPI key stays in server-side environment
variables and is never shipped to the browser.

---

## 1 · Why Next.js instead of the Express version

| | Express build (v1) | Next.js build (v2, this one) |
|---|---|---|
| Hosting | Needs a long-lived Node process (VPS, Render, Railway…) | Node web service on Render, or serverless functions on Vercel |
| API proxy | One Express middleware | File-based route handlers under `app/api/` |
| Caching | In-memory `Map` (dies with the process) | CDN `s-maxage` / `stale-while-revalidate` response headers |
| Scaling | You scale the box | Managed by the hosting provider |
| Config | `.env` file | Hosting provider → Environment Variables |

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

`PORNAPI_KEY` is **server-only**. Do not rename it to `NEXT_PUBLIC_PORNAPI_KEY` and do not
commit `.env.local`. After changing an environment variable, restart `next dev`; on Render or
Vercel, redeploy so the running service picks up the new value.

Node **18.18+**. No database, no build config to edit.

---

## 3 · Deploy

### Option A — Render (Node web service)

Create a **Web Service** from this repository and use:

| Setting | Value |
|---|---|
| Language | Node |
| Build command | `npm ci && npm run build` |
| Start command | `npm run start -- -H 0.0.0.0 -p $PORT` |
| Health check path | `/api/health` |

Add the same environment variables listed below. Render provides `RENDER_EXTERNAL_URL`
automatically; the API proxy uses it as the provider-facing `Origin`/`Referer`. You can override
the public site URL with `SITE_URL` if needed.

Do **not** choose a Render Static Site for this project: static hosting cannot run the
server-side `/api/*` proxy or protect `PORNAPI_KEY`.

### Option B — Vercel dashboard (no CLI needed)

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

### Option C — Vercel CLI

```bash
npm i -g vercel
vercel                    # link / first deploy (preview)
vercel env add PORNAPI_KEY   # repeat for the other variables
vercel --prod             # production
```

### After deploying — one manual step (important)

The PornAPI **player only plays on approved domains**. In the PornAPI portal
(My app → Domains) add:

- your production domain (`your-site.onrender.com`, `your-site.vercel.app`, or a custom domain), and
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
│     ├─ config/route.js      GET /api/config (safe key/base diagnostics)
│     └─ taxonomies, tags, channels, networks, actors, stats, health
├─ components/Site.js         Client shell (markup: header, hero, grid, dialogs, footer)
├─ lib/pornapi.js             Shared server helpers: key, URL builder, whitelists, caching
├─ lib/ui.js                  UI logic (bundled and mounted once by <Site/>)
├─ public/
│  └─ assets/img/logo.svg     Custom logo + favicon
├─ tools/mock-api.mjs         Local mock of the PornAPI endpoints (dev only)
├─ .env.example               Server-side environment template (no secrets)
└─ vercel.json                Framework + function duration config
```

### How the API layer works

- `lib/pornapi.js` is **server-only**. It reads `process.env.PORNAPI_KEY`, forwards it upstream as
  `Authorization: Bearer …` + `X-VL-Key`, and validates the documented query parameters, ranges,
  enums, dates, booleans, and ID lists before spending quota. It keeps the provider's ready-made
  `embed_url` as `playback_url` (adding autoplay when requested), falling back to `?vl_embed=<id>`
  only when the provider omits it, and preserves the provider's `embed_code`. Successful
  responses are shape-checked before they reach the UI.
- Each route under `app/api/` is a thin serverless function using that helper.
- Caching: short `public, s-maxage=…, stale-while-revalidate=…` response headers on lists and
  longer ones on stats/taxonomies, so the hosting CDN absorbs traffic and you stay comfortably
  inside your PornAPI rate limits. Upstream fetches use `no-store` so authenticated responses
  are never mixed between keys. Requests include a normal user agent plus the deployment's
  `Origin`/`Referer` when available. If a host rejects the `Authorization` header with a 403,
  the proxy retries once using the documented `X-VL-Key` header alone.
- Errors map to clean JSON: `400` for invalid ids/queries, `502/504` for invalid or unreachable
  upstream responses, and upstream `401/403/429` passed through with their message. Provider
  `Retry-After` and `X-RateLimit-*` headers are forwarded to the browser.

### Front-end

- Vanilla-module UI (`lib/ui.js`) bundled with `components/Site.js` and mounted once via
  `useEffect` — no framework state to hydrate the grid, no layout shift, and no dependent
  public chunks that can fail to load.
- Same features as v1: age gate (18+), live hero stats, collections (New / Trending / Most viewed /
  4K / Full length), sort, debounced search, pagination, watch dialog with deep links (`?v=id`),
  skeletons, and a design-preserving *Preview mode* when no key is configured (`keyConfigured`
  comes from the server, no extra round-trip). Playback uses the documented `/player/{id}`
  endpoint, with `/videos/{id}` as a compatibility fallback.

---

## 5 · Verify without spending quota

```bash
node tools/mock-api.mjs                       # terminal 1 — mock PornAPI on :3999
PORNAPI_KEY=test PORNAPI_BASE=http://127.0.0.1:3999 npm run dev   # terminal 2
```

The whole flow (cards + posters, pagination, search, watch dialog, embed URL builder) was
verified this way against the documented response shapes.

---

## 6 · Troubleshooting a blank or stuck grid

1. Open `/api/health`. It should return `{"ok":true,"service":"stay-healthy","keyConfigured":true}`.
   If `keyConfigured` is `false`, the running server cannot see `PORNAPI_KEY`.
2. Open `/api/health?deep=1`. This makes one real request to the provider's `/stats` endpoint
   and reports whether the key, network and `PORNAPI_BASE` are working.
3. Open `/api/config` to confirm the configured API base (the key itself is never returned).
4. After adding or rotating a key, restart local development or redeploy on Render/Vercel.
   Environment changes do not update an already-running server.
5. A `401` means the key was rejected. A `403` means access was blocked: verify `PORNAPI_BASE`,
   approve the deployment domain in PornAPI, and check whether the provider is blocking the
   host's IP. `429` means the provider's rate limit or quota was reached. The UI shows these
   errors with a working **Try again** button instead of a permanent skeleton or misleading
   sample cards.
6. If the error says **“Just a moment… Enable JavaScript and cookies to continue”**, PornAPI's
   Cloudflare is challenging the server IP before the request reaches the API. This is not an
   API-key or domain problem, and normal server-side `fetch` cannot solve the challenge. Ask
   PornAPI to allowlist the hosting provider or disable the challenge for
   `/wp-json/video-library/v1/*`.

The client aborts stalled requests after 15 seconds, and the server aborts upstream requests
after 12 seconds, so a failed connection cannot leave the grid loading forever.

---

## 7 · Notes

- Content is streamed by the provider; this site never hosts video files.
- 18+ only. The age gate stores a single cookie (`sh_age=1`); no personal data is collected.
- The Express version from v1 is kept in `../stay-healthy/` if you ever want to self-host instead.
