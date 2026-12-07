---
title: "The staging loop leaves the laptop: Cloudflare Workers, R2, KV, and a /stage-drop mount"
date: 2026-12-07
topic: serverless × cloudflare workers — same Hono core, R2 + KV adapters, path-prefixed lab
status: draft
serves: [aws-cb, cloudflare-champs]
canonical_hub: DEV.to
series: F004 bài #2
tags: [cloudflare, workers, typescript, opensource]
code_rev: 2a42d331075aaef84b193355b212b15c87836590
---

# The staging loop leaves the laptop: Cloudflare Workers, R2, KV, and a /stage-drop mount

*Part 2 of the stage-drop series. Part 1 tore down [Cloudflare Drop](https://www.cloudflare.com/drop/) from public behavior and built a portable clone: [Instant static staging without an account](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep). This post is the same loop on a live Worker. Still an independent clone — not Cloudflare's internals.*

Part 1 ran on a laptop. Hono, files on disk, metadata in a `Map`, a `setInterval` sweep. The product loop did not change: upload a zip, get a live URL, claim it within 60 minutes or watch it expire.

Part 2 is that loop on a Worker named **`lab`**, under one path on a hostname I want to share with later labs:

**https://lab.vovanduc.tech/stage-drop/**

The code this post describes is [stage-drop `2a42d33`](https://github.com/vovanduc/stage-drop/tree/2a42d331075aaef84b193355b212b15c87836590).

---

## Two planes, on purpose

GitHub Pages and the Worker are not two deploys of the same app.

| Plane | What it is | URL |
|---|---|---|
| GitHub Pages | Branch `master`, folder `/docs`. `docs/index.html` is a meta refresh, `location.replace`, and a noscript link to the repo. | https://vovanduc.github.io/stage-drop/ |
| Worker `lab` | `src/worker.ts`. Upload, claim, serve, sweep. | https://lab.vovanduc.tech/stage-drop/ |

Pages does not run the API. The Worker does not serve the docs redirect. A push that only touches `docs/` does not match the Worker workflow. Pages publishes the `/docs` folder, so a change under `src/` does not change the redirect page.

```mermaid
flowchart LR
  Repo["stage-drop master"] --> Pages["GitHub Pages /docs"]
  Pages --> GH["github.com/vovanduc/stage-drop"]
  Repo --> Worker["Worker lab"]
  Worker --> App["lab.vovanduc.tech/stage-drop/"]
  Worker --> R2["R2 binding BLOBS"]
  Worker --> KV["KV binding META"]
```

The Worker script also answers on `https://lab.vovanduc.workers.dev/`. Generated live and claim URLs do not follow that host. `publicBaseUrl` is a constant:

```ts
const PUBLIC_BASE_URL = 'https://lab.vovanduc.tech/stage-drop';
```

Open `/` on either host and the hub JSON points back at the custom domain:

```json
{
  "service": "lab",
  "message": "lab hub — stage-drop lives under /stage-drop/",
  "stageDrop": "https://lab.vovanduc.tech/stage-drop/",
  "health": "https://lab.vovanduc.tech/stage-drop/health"
}
```

`/stage-drop` without the trailing slash is a **302** to `/stage-drop/`. Anything else outside that prefix is **404**. `/health` on the apex is not the health check. The check is `/stage-drop/health`, and the handler returns `{"ok":true}`.

---

## The core did not grow a second product

`createApp` is still the HTTP surface. `src/server.ts` passes a filesystem blob store and an in-memory meta store. `src/worker.ts` passes R2 and KV. Same routes after the prefix is stripped: `/health`, `/api/upload`, `/claim/:token`, `/api/claim/:token`, `/s/:siteId/...`.

The Worker config is explicit:

```ts
config: {
  publicBaseUrl: PUBLIC_BASE_URL,
  ttlMs: 60 * 60 * 1000,
  maxZipBytes: 10 * 1024 * 1024,
  maxFiles: 500,
  rateLimit: { windowMs: 60_000, maxUploads: 30 },
}
```

That is 60 minutes, 10 × 1024 × 1024 bytes, 500 files, 30 uploads per 60 seconds. Unzip is [fflate](https://github.com/101arrowz/fflate) `unzipSync` in `extractZip`, on Node and on the Worker. Site ids are `nanoid(12)`. Claim tokens are 16 bytes from `crypto.getRandomValues`, hex-encoded (`/^[0-9a-f]{32}$/` in the token test), stored as a SHA-256 hex digest (64 chars). The raw token is only in the claim URL.

Upload JSON is `{ siteId, liveUrl, claimUrl, expiresAt, expiresInMs }`. `liveUrl` is `${publicBaseUrl}/s/${siteId}/`. `claimUrl` is `${publicBaseUrl}/claim/${token}`.

The upload handler does **not** require `index.html`. The live URL requests it. A zip of allowlisted files without that page still uploads; `/s/:id/` then 404s the file.

Allowed extensions, from `src/core/content-types.ts`: `html`, `htm`, `css`, `js`, `mjs`, `json`, `svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`, `ico`, `woff`, `woff2`, `ttf`, `otf`, `txt`, `md`, `xml`, `map`, `wasm`, `pdf`. Anything else fails unzip with `DISALLOWED_TYPE`. Serve checks the extension again and returns 404 `Disallowed content type` if it is not in that map.

Zip-slip rejection is `normalizeEntryPath`. A leading `/` or a Windows drive prefix is rejected on the raw entry name. Backslashes are then turned into `/`, and a `..` segment is rejected after that. Empty archives and invalid zips are 400. Oversize is 413. The UI posts `application/zip`. The handler also accepts multipart field `file` or `zip`, `application/octet-stream`, and an empty `Content-Type`. Other types are 415.

There is no HTML rewrite and no `<base>` injection. Relative links work when the live URL ends with `/`, which it does. A root-absolute URL such as `/style.css` resolves against the host, not against `/stage-drop/s/:id/`.

---

## Bindings in wrangler.jsonc

The Worker name is `lab`. Entrypoint is `src/worker.ts`. Compatibility date is `2026-09-23`. There is **no** route and **no** custom-domain block in this file. The hostname `lab.vovanduc.tech` is already attached to that Worker. [LAB.md](https://github.com/vovanduc/stage-drop/blob/master/LAB.md) says not to add a second DNS record for it.

| Binding | Config | Role |
|---|---|---|
| `ASSETS` | `directory: ./public`, `html_handling: "none"`, `run_worker_first: true` | The one-page UI in `public/index.html` |
| `BLOBS` | R2 bucket `stage-drop-blobs` | Unzipped files at `sites/{siteId}/{path}` |
| `META` | KV binding `META` | Site record, claim hash, sweep index |
| Cron | `*/5 * * * *` | `scheduled` → `sweepExpired` |

`observability.enabled` is `true`. This post has no dashboard numbers from that flag.

KV keys, written by `KvMetaStore`:

| Key | Value |
|---|---|
| `meta:{siteId}` | `SiteMeta` JSON: `siteId`, `createdAt`, `expiresAt`, `claimTokenHash`, `claimed` |
| `claim:{sha256}` | `siteId` |
| `exp:{expiresAt}:{siteId}` | `siteId`, only while `expiresAt` is not null |

R2 `list` and KV `list` both page with `limit: 1000`. R2 `deleteSite` deletes object keys in slices of 1000. KV `delete` removes the meta, claim, and exp keys one by one.

The in-memory meta store does not need `exp:` keys. It scans the map. KV list is a prefix scan, not a query, so the sweep index is a key. `listExpired` lists `exp:`, parses the timestamp out of the key name, skips rows whose timestamp is still in the future, then **re-reads** `meta:` and keeps the row only when the site exists, `claimed` is false, and `expiresAt` is still due.

---

## The mount that tried to walk out of itself

`/stage-drop` is a mount, not a second hostname. `fetch` in `src/worker.ts`:

1. `/` returns the hub JSON.
2. `/stage-drop` redirects to `/stage-drop/`.
3. Any other path that is not under `/stage-drop/` returns 404 JSON.
4. The prefix is sliced off. Hono sees `/api/upload`, not `/stage-drop/api/upload`.
5. `GET` of a non-API path is tried on `ASSETS` first. `/`, `/index.html`, and anything that is not `/api`, `/claim`, `/s/`, or `/health` counts as static. A 404 from ASSETS falls through to Hono.

The UI is a single `public/index.html` with inline CSS and JS. It uploads with `new URL('api/upload', window.location.href)`, so the page URL must stay under `/stage-drop/` or the POST misses the API.

That is why `html_handling` is `"none"`. The comment in `wrangler.jsonc` names the failure: ASSETS can answer `/index.html` with **308** and `Location: /`. The browser would follow that against the origin, leave the mount, and land on the hub JSON at `/`.

`run_worker_first: true` keeps routing in the Worker. The Worker maps a stripped `/` to `/index.html` before calling ASSETS. `fetchAssetFollowingRedirects` is the safety net that stays in the file: follow up to 3 redirects on the ASSETS binding itself (`https://assets.local`, not the browser). 301/302/303 are retried as GET. If a redirect is still left, `prefixAssetLocation` rewrites it:

- `/` becomes `/stage-drop/`
- `/app` becomes `/stage-drop/app`
- a path that already starts with `/stage-drop` is left alone

`tests/worker-assets.test.ts` has five tests for that helper: the three prefix cases, following an ASSETS 308 through to the final 200 body, and rewriting `Location` when the hop cap is hit. With `html_handling: "none"`, the 308 path should not be the steady state. The helper is there so a bare `Location: /` never reaches the browser.

Claim uses an absolute redirect for the same reason. `GET /claim/:token` sends **302** to `${publicBaseUrl}/s/${siteId}/`, not to a relative `/s/...` that would drop the prefix.

---

## Claim, 410, then 404

`GET /claim/:token` is the URL the UI shows. `POST /api/claim/:token` is the JSON form. Both call `claimSite`.

A token shorter than 32 characters is **400** HTML on GET, JSON on POST. The handler hashes the token, loads `claim:{hash}`, and if that key is missing returns **404** `Claim token not found or already used`. On success it sets `claimed` true, sets `expiresAt` to null, replaces `claimTokenHash` with the SHA-256 of a **new** random token that is not returned, and `KvMetaStore.update` deletes the old `claim:` key, deletes the `exp:` key, and writes the new hash. The original claim URL cannot resolve again. The claim test posts the same token twice: **200**, then **404**.

`public/index.html` still says "keep forever (local demo)". The Worker serves that file as-is. What the code does: a claimed site has no `exp:` row, and `sweepExpired` only deletes what `listExpired` returns. This Worker has no later job that deletes claimed sites.

Unclaimed and past `expiresAt`: serve returns **410** with JSON `Gone — site expired and was not claimed`. The cron has not deleted it yet. Cron is `*/5 * * * *`, so the 410 window lasts until the next scheduled run. The handler logs only when it removed something: `[sweep] removed N expired site(s)`.

After the sweep deletes the R2 prefix and the KV keys, the same path is **404** `Site not found`. The e2e test walks that order on the core: 200, advance past TTL, 410, sweep, 404. Local `src/server.ts` uses the same `sweepExpired`, on `setInterval`, default `SWEEP_MS` of 60 seconds. The Worker does not use that interval.

Cache headers on a served file: `x-content-type-options: nosniff`, and `cache-control` is `public, max-age=60` when claimed (60 **seconds**) or `no-store` when not. A path with `..`, a leading `/`, or a backslash is 400. A extension-less miss retries `path/index.html`.

---

## Request flow

```mermaid
flowchart TD
  In["HTTPS lab.vovanduc.tech"] --> P{"path"}
  P -->|"root /"| Hub["hub JSON"]
  P -->|"/stage-drop without slash"| R302["302 to /stage-drop/"]
  P -->|"outside the prefix"| Miss["404"]
  P -->|"/stage-drop/..."| Strip["strip /stage-drop"]
  Strip --> Static{"GET and not API, claim, site, or health?"}
  Static -->|"yes"| A["ASSETS public/"]
  A -->|"404"| App
  Static -->|"no"| App["Hono createApp"]
  App --> Up["POST /api/upload"]
  Up --> Store["R2 sites/id/ plus KV meta, claim, exp"]
  App --> Get["GET /s/id"]
  Get -->|"claimed or not yet expired"| File["object from R2"]
  Get -->|"unclaimed and past expiresAt"| G410["410"]
  App --> Cl["claim token"]
  Cl --> Ok["claimed, expiresAt null, rotate hash, 302"]
  Cron["cron every 5 minutes"] --> Sw["sweepExpired deletes R2 prefix and KV keys"]
```

### Site state

```mermaid
stateDiagram-v2
  [*] --> LiveUnclaimed: upload
  LiveUnclaimed --> Claimed: claim one-shot
  LiveUnclaimed --> Gone410: TTL 60 min
  Gone410 --> [*]: cron sweep deletes
  Claimed --> [*]
```

`Claimed` is a terminal state in this lab: the sweep has nothing to delete. `Gone410` is not terminal. The next cron removes the site, and a later GET is 404.

---

## Rate limit, and what this lab is not

The class is `InMemoryRateLimiter`. The config asks for 30 uploads per 60 seconds. The key is the first entry in `x-forwarded-for`, else `x-real-ip`, else the literal string `unknown`. Buckets sit in a `Map`. This is not KV and not a Durable Object.

On the Worker that map does not last for the isolate. `fetch` calls `createStageApp` on every request. That function calls `createApp` and does not pass a `rateLimiter`, so `createApp` takes the `deps.rateLimiter ?? new InMemoryRateLimiter(...)` branch, runs one `check`, and drops the map when the request ends. One upload moves `count` from 0 to 1. The cap of 30 does not add up across requests. The **429** body `{ error: "Rate limit exceeded", retryAfterMs }` is in the handler; this call pattern does not keep the counter that would reach it.

Local `src/server.ts` builds `createApp` once, when the process starts. There the same map really does cap uploads until the process exits.

[LAB.md](https://github.com/vovanduc/stage-drop/blob/master/LAB.md) calls the limit in-memory per isolate, reset when a new isolate starts, and fine for a demo. The call site in `src/worker.ts` resets sooner than that sentence: every request. Also absent, same as Part 1: malware scan, phishing heuristics, CAPTCHA.

One ordering detail in `POST /api/upload`: each file is `put` to the blob store, then `meta.create` runs. That function has no compensating delete if the meta write throws. Claimed-site retention and this ordering are lab behavior, not an SLO.

The Vitest suite at `2a42d33` is 17 tests: tokens, claim one-shot, TTL to 410, zip limits, the R2/KV adapter fakes, the e2e sweep, and the asset-redirect helper.

---

## Deploy the lab

Manual path, from the repo (Wrangler already logged in, or an API token with Workers Scripts Edit, Account R2 Edit, and Workers KV Storage Edit):

```bash
npm install
npx wrangler r2 bucket create stage-drop-blobs
npx wrangler kv namespace create META
# paste the namespace id into wrangler.jsonc → kv_namespaces[0].id
npm run deploy          # wrangler deploy, Worker name "lab"
```

`npm run dev` stays on Node (`tsx watch src/server.ts`, port 8787 unless `PORT` is set). `npm run dev:worker` is `wrangler dev`. `package.json` asks for Node `>=20`. Dev dependency `wrangler` is `^4.145.0`.

Try the deployed API:

```bash
zip -r site.zip index.html style.css
curl -sS -X POST https://lab.vovanduc.tech/stage-drop/api/upload \
  -H 'content-type: application/zip' \
  --data-binary @site.zip
```

The JSON carries `liveUrl` and `claimUrl`. Open live, then claim. A second claim of that token is the 404 above. Skip claim, wait out the hour, and serve answers 410 until the cron sweep.

CI is `.github/workflows/deploy-lab.yml`. It runs on `workflow_dispatch`, and on **push to `master`** when one of these paths changes:

- `src/**`
- `public/**`
- `wrangler.jsonc`
- `package.json`
- `package-lock.json`
- `.github/workflows/deploy-lab.yml`

It does not run on pull request open. `docs/**` is not in the list. Concurrency group `deploy-lab` cancels an in-flight run. The job uses Node 22, `npm install` (the workflow comment says there is no committed lockfile, so no npm cache), `npm test`, then `cloudflare/wrangler-action@v3` with command `deploy`. The token and account id are Actions secrets named `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. They are not in the repo. Without them the workflow cannot authenticate; `npm run deploy` from a logged-in Wrangler session still can.

---

## Part 3

The interfaces `BlobStore` and `MetaStore` are what Part 3 has to implement on AWS: object storage, a TTL-aware meta record, the same upload / claim / serve / expire behavior. `stage-drop` at this commit has four stores: filesystem, memory, R2, and KV. It does not have an S3 or DynamoDB adapter yet.

Part 4 is the agent surface: `llms.txt` and MCP, on this same loop.

---

## Tip — try stage-drop

1. **Source / docs entry:** https://vovanduc.github.io/stage-drop/ → redirects to the GitHub repo
2. **Live demo:** https://lab.vovanduc.tech/stage-drop/

(Optional ops check: https://lab.vovanduc.tech/stage-drop/health)

---

## Links

| | |
|--|--|
| Part 1 (DEV.to) | https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep |
| Cloudflare Drop | https://www.cloudflare.com/drop/ |
| Drop llms.txt | https://www.cloudflare.com/drop/llms.txt |
| stage-drop @ `2a42d33` | https://github.com/vovanduc/stage-drop/tree/2a42d331075aaef84b193355b212b15c87836590 |
| Worker entry | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/src/worker.ts |
| wrangler.jsonc | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/wrangler.jsonc |
| Lab runbook | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/LAB.md |
| Pages → repo | https://vovanduc.github.io/stage-drop/ |
| Live lab | https://lab.vovanduc.tech/stage-drop/ |
| Agent setup | https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md |
