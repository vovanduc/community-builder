---
title: "stage-drop lên Worker thật: R2, KV, và prefix /stage-drop"
date: 2026-12-07
status: draft
lang: vi
platform: Viblo
source_en: ""
diagrams_png:
  - assets/stage-drop-part-2-planes.png
  - assets/stage-drop-part-2-request-flow.png
  - assets/stage-drop-part-2-state-machine.png
tags: [cloudflare, workers, typescript, opensource]
code_rev: 2a42d331075aaef84b193355b212b15c87836590
---

*Lấy cảm hứng từ [Cloudflare Drop](https://www.cloudflare.com/drop/) ([llms.txt](https://www.cloudflare.com/drop/llms.txt)). Đây là clone mã nguồn mở của mình, không phải reverse-engineering phần nội bộ của Cloudflare.*

Phần 1 dừng ở cái laptop: Hono, file nằm trên đĩa, metadata nằm trong một `Map`, và một `setInterval` đi quét site hết hạn. Bài đó ở trên DEV.to: [Instant static staging without an account](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep), bản tiếng Việt trên Viblo: [Staging web tĩnh tức thì, không cần tài khoản](https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr).

Phần 2 không đổi vòng đó. Upload một file zip, nhận live URL, claim trong 60 phút, không claim thì site hết hạn. Khác ở chỗ vòng này đang chạy trên Worker tên **`lab`**, gắn dưới một prefix vì mình muốn giữ hostname cho các lab sau:

**https://lab.vovanduc.tech/stage-drop/**

Code mà bài này bám theo là [stage-drop `2a42d33`](https://github.com/vovanduc/stage-drop/tree/2a42d331075aaef84b193355b212b15c87836590).

---

## Pages và Worker là hai thứ khác nhau

GitHub Pages không phải bản deploy thứ hai của cái API. Worker cũng không phục vụ trang redirect.

| Chỗ | Nó thực sự là gì | URL |
|---|---|---|
| GitHub Pages | Branch `master`, thư mục `/docs`. `docs/index.html` chỉ có meta refresh, `location.replace`, và một link noscript về repo. | https://vovanduc.github.io/stage-drop/ |
| Worker `lab` | `src/worker.ts`. Upload, claim, serve, quét site hết hạn. | https://lab.vovanduc.tech/stage-drop/ |

Push chỉ đụng `docs/` thì workflow của Worker không chạy. Pages xuất bản đúng thư mục `/docs`, nên sửa `src/` không đổi trang redirect.

```mermaid
flowchart LR
  Repo["stage-drop master"] --> Pages["GitHub Pages /docs"]
  Pages --> GH["github.com/vovanduc/stage-drop"]
  Repo --> Worker["Worker lab"]
  Worker --> App["lab.vovanduc.tech/stage-drop/"]
  Worker --> R2["R2 binding BLOBS"]
  Worker --> KV["KV binding META"]
```

Cùng script đó cũng phục vụ `https://lab.vovanduc.workers.dev/`. URL live và claim thì không đi theo host đó. `publicBaseUrl` bị ghim cứng:

```ts
const PUBLIC_BASE_URL = 'https://lab.vovanduc.tech/stage-drop';
```

Mở `/` ở host nào cũng ra cùng một JSON, và JSON đó trỏ về custom domain:

```json
{
  "service": "lab",
  "message": "lab hub — stage-drop lives under /stage-drop/",
  "stageDrop": "https://lab.vovanduc.tech/stage-drop/",
  "health": "https://lab.vovanduc.tech/stage-drop/health"
}
```

`/stage-drop` thiếu dấu `/` cuối thì **302** sang `/stage-drop/`. Mọi path khác nằm ngoài prefix là **404**. Đừng tìm health ở gốc: `/health` không phải health check. Đường đúng là `/stage-drop/health`, handler trả `{"ok":true}`.

---

## Core không bị viết lại

`createApp` vẫn là mặt HTTP. `src/server.ts` đưa vào blob trên filesystem và meta trong bộ nhớ. `src/worker.ts` đưa vào R2 và KV. Sau khi cắt prefix, route vẫn vậy: `/health`, `/api/upload`, `/claim/:token`, `/api/claim/:token`, `/s/:siteId/...`.

Config trên Worker được truyền đủ:

```ts
config: {
  publicBaseUrl: PUBLIC_BASE_URL,
  ttlMs: 60 * 60 * 1000,
  maxZipBytes: 10 * 1024 * 1024,
  maxFiles: 500,
  rateLimit: { windowMs: 60_000, maxUploads: 30 },
}
```

Nghĩa là 60 phút, 10 × 1024 × 1024 byte, 500 file, 30 lần upload trong 60 giây. Giải nén dùng `unzipSync` của [fflate](https://github.com/101arrowz/fflate), trong `extractZip`, cả Node lẫn Worker. Site id là `nanoid(12)`. Claim token là 16 byte từ `crypto.getRandomValues`, viết ra hex (test token kiểm `/^[0-9a-f]{32}$/`), rồi chỉ lưu digest SHA-256 dạng hex (64 ký tự). Token gốc chỉ nằm trong claim URL.

JSON upload là `{ siteId, liveUrl, claimUrl, expiresAt, expiresInMs }`. `liveUrl` có dạng `${publicBaseUrl}/s/${siteId}/`. `claimUrl` có dạng `${publicBaseUrl}/claim/${token}`.

Handler upload **không** bắt buộc có `index.html`. Live URL thì đi lấy đúng file đó. Zip toàn file hợp lệ nhưng thiếu trang này vẫn upload được; `/s/:id/` sau đó 404 vì không có file.

Đuôi file được phép, lấy từ `src/core/content-types.ts`: `html`, `htm`, `css`, `js`, `mjs`, `json`, `svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`, `ico`, `woff`, `woff2`, `ttf`, `otf`, `txt`, `md`, `xml`, `map`, `wasm`, `pdf`. Đuôi khác bị chặn lúc giải nén với mã `DISALLOWED_TYPE`. Lúc serve, đuôi bị kiểm lại; không có trong map thì 404 `Disallowed content type`.

Chặn zip-slip nằm ở `normalizeEntryPath`. Tên entry bắt đầu bằng `/`, hoặc có prefix ổ đĩa Windows, thì bị từ chối ngay trên chuỗi gốc. Sau đó dấu `\` mới được đổi thành `/`, và đoạn `..` bị chặn sau bước đổi đó. Zip rỗng và zip hỏng trả 400. Quá kích thước trả 413. UI gửi `application/zip`. Handler còn nhận multipart với field `file` hoặc `zip`, `application/octet-stream`, và `Content-Type` rỗng. Kiểu khác là 415.

Không có bước viết lại HTML, cũng không chèn `<base>`. Link tương đối ổn khi live URL kết thúc bằng `/` — URL mình trả về thì có. Link tuyệt đối từ gốc, kiểu `/style.css`, phân giải theo host, không theo `/stage-drop/s/:id/`.

---

## Binding trong wrangler.jsonc

Worker tên `lab`. Entrypoint `src/worker.ts`. `compatibility_date` là `2026-09-23`. File này **không** khai báo route, cũng **không** khai báo custom domain. Hostname `lab.vovanduc.tech` đã gắn sẵn vào Worker đó. [LAB.md](https://github.com/vovanduc/stage-drop/blob/master/LAB.md) dặn không tạo thêm DNS record thứ hai cho hostname này.

| Binding | Config | Việc nó làm |
|---|---|---|
| `ASSETS` | `directory: ./public`, `html_handling: "none"`, `run_worker_first: true` | UI một trang, `public/index.html` |
| `BLOBS` | R2 bucket `stage-drop-blobs` | File đã giải nén, key `sites/{siteId}/{path}` |
| `META` | KV binding `META` | Record của site, hash claim, index để quét |
| Cron | `*/5 * * * *` | `scheduled` gọi `sweepExpired` |

`observability.enabled` đang `true`. Bài này không lấy số từ dashboard của flag đó.

Key KV do `KvMetaStore` ghi:

| Key | Value |
|---|---|
| `meta:{siteId}` | JSON `SiteMeta`: `siteId`, `createdAt`, `expiresAt`, `claimTokenHash`, `claimed` |
| `claim:{sha256}` | `siteId` |
| `exp:{expiresAt}:{siteId}` | `siteId`, chỉ khi `expiresAt` khác null |

`list` của R2 và `list` của KV đều phân trang với `limit: 1000`. `deleteSite` của R2 xoá object theo lát 1000 key. `delete` của KV xoá lần lượt key meta, claim và exp.

Meta trong bộ nhớ không cần key `exp:`. Nó duyệt cái map. KV list chỉ quét theo prefix, không phải câu query, nên index để quét phải là một cái key. `listExpired` list prefix `exp:`, đọc timestamp từ tên key, bỏ qua dòng còn trong tương lai, rồi **đọc lại** `meta:` và chỉ giữ khi site còn tồn tại, `claimed` là false, và `expiresAt` vẫn đã đến hạn.

---

## Prefix /stage-drop, và cái redirect muốn chạy ra gốc

`/stage-drop` là một mount trên cùng hostname, không phải hostname riêng. `fetch` trong `src/worker.ts` làm năm việc:

1. `/` trả JSON của hub.
2. `/stage-drop` redirect sang `/stage-drop/`.
3. Path nào không nằm dưới `/stage-drop/` thì 404 JSON.
4. Cắt prefix. Hono nhìn thấy `/api/upload`, không phải `/stage-drop/api/upload`.
5. `GET` một path không phải API thì thử `ASSETS` trước. `/`, `/index.html`, và mọi path không phải `/api`, `/claim`, `/s/`, `/health` được coi là file tĩnh. ASSETS trả 404 thì rơi xuống Hono.

UI chỉ là một file `public/index.html`, CSS và JS nằm inline. Nó upload bằng `new URL('api/upload', window.location.href)`. URL của trang mà trượt khỏi `/stage-drop/` thì POST đi sai chỗ.

Đó là lý do `html_handling` đặt `"none"`. Comment trong `wrangler.jsonc` chỉ đúng cái hỏng: ASSETS có thể trả `/index.html` bằng **308** với `Location: /`. Trình duyệt phân giải `Location` đó theo origin, bước ra khỏi mount, và đáp xuống JSON của hub ở `/`.

`run_worker_first: true` giữ quyền định tuyến trong Worker. Worker tự map path `/` (sau khi cắt prefix) sang `/index.html` rồi mới gọi ASSETS. `fetchAssetFollowingRedirects` là lớp phòng hờ: theo tối đa 3 redirect ngay trên binding ASSETS (`https://assets.local`, không đẩy ra trình duyệt). 301/302/303 được gọi lại bằng GET. Nếu vẫn còn redirect, `prefixAssetLocation` viết lại:

- `/` thành `/stage-drop/`
- `/app` thành `/stage-drop/app`
- path đã bắt đầu bằng `/stage-drop` thì giữ nguyên

`tests/worker-assets.test.ts` có năm test cho helper này: ba case viết lại path, một test theo 308 của ASSETS tới body 200, và một test viết lại `Location` khi hết số lần theo redirect. Với `html_handling: "none"`, đường 308 không phải trạng thái bình thường. Helper tồn tại để một `Location: /` không kèm prefix không bao giờ tới trình duyệt.

Claim redirect tuyệt đối cũng vì lý do này. `GET /claim/:token` trả **302** tới `${publicBaseUrl}/s/${siteId}/`, không trả relative `/s/...` — relative sẽ làm rơi prefix.

---

## Claim, rồi 410, rồi 404

`GET /claim/:token` là URL hiện trên UI. `POST /api/claim/:token` là dạng JSON. Cả hai gọi `claimSite`.

Token ngắn hơn 32 ký tự thì **400**: HTML nếu là GET, JSON nếu là POST. Handler hash token, đọc `claim:{hash}`. Không có key thì **404** `Claim token not found or already used`. Khi thành công: `claimed` thành true, `expiresAt` thành null, `claimTokenHash` bị thay bằng SHA-256 của một token ngẫu nhiên **mới** mà response không trả về. `KvMetaStore.update` xoá key `claim:` cũ, xoá key `exp:`, ghi hash mới. Claim URL ban đầu không còn tra được. Test claim gửi cùng token hai lần: **200**, rồi **404**.

`public/index.html` vẫn ghi nguyên câu "keep forever (local demo)". Worker trả file đó nguyên văn. Trong code, site đã claim không còn dòng `exp:`, và `sweepExpired` chỉ xoá những gì `listExpired` trả về. Worker này không có job nào chạy sau để xoá site đã claim.

Chưa claim và đã qua `expiresAt`: serve trả **410**, JSON `Gone — site expired and was not claimed`. Lúc này cron chưa xoá. Cron là `*/5 * * * *`, nên 410 còn trả về cho tới lần chạy lịch tiếp theo. Handler chỉ log khi thực sự xoá được gì: `[sweep] removed N expired site(s)`.

Sau khi sweep xoá prefix trên R2 và các key KV, cùng path đó thành **404** `Site not found`. Test e2e đi đúng thứ tự này trên core: 200, tua qua TTL, 410, sweep, 404. `src/server.ts` ở local gọi cùng `sweepExpired`, nhưng bằng `setInterval`, mặc định `SWEEP_MS` 60 giây. Worker không dùng interval đó.

Header khi serve một file: `x-content-type-options: nosniff`, và `cache-control` là `public, max-age=60` nếu đã claim (60 **giây**) hoặc `no-store` nếu chưa. Path có `..`, bắt đầu bằng `/`, hoặc có `\` thì 400. Path không có dấu chấm mà không thấy file thì thử thêm `path/index.html`.

---

## Luồng request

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

### Trạng thái của site

```mermaid
stateDiagram-v2
  [*] --> LiveUnclaimed: upload
  LiveUnclaimed --> Claimed: claim one-shot
  LiveUnclaimed --> Gone410: TTL 60 min
  Gone410 --> [*]: cron sweep deletes
  Claimed --> [*]
```

`Claimed` là trạng thái dừng trên lab này: sweep không có gì để xoá. `Gone410` thì không dừng. Cron kế tiếp xoá site, GET sau đó là 404.

---

## Rate limit, và những gì lab cố tình không có

Class là `InMemoryRateLimiter`. Config đặt 30 lần upload mỗi 60 giây. Key là địa chỉ đầu tiên trong `x-forwarded-for`, không có thì `x-real-ip`, không có luôn thì đúng chuỗi `unknown`. Bucket nằm trong một `Map`. Không phải KV, cũng không phải Durable Object.

Trên Worker, map đó không sống theo isolate. `fetch` gọi `createStageApp` mỗi request. Hàm đó gọi `createApp` và không truyền `rateLimiter`, nên `createApp` đi vào nhánh `deps.rateLimiter ?? new InMemoryRateLimiter(...)`, `check` một lần, rồi map biến mất cùng request. Một lần upload chỉ đẩy `count` từ 0 lên 1. Ngưỡng 30 không cộng dồn giữa các request. Body **429** `{ error: "Rate limit exceeded", retryAfterMs }` có trong handler; cách gọi này không giữ cái bộ đếm để chạm tới nhánh đó.

`src/server.ts` ở local thì khác: `createApp` được dựng một lần lúc process khởi động. Ở đó cùng một map thực sự chặn upload cho tới khi process thoát.

[LAB.md](https://github.com/vovanduc/stage-drop/blob/master/LAB.md) mô tả limit là trong bộ nhớ theo isolate, reset khi isolate mới, và đủ cho demo. Chỗ gọi trong `src/worker.ts` reset sớm hơn câu đó: mỗi request. Những thứ cố tình không có, giống phần 1: quét malware, heuristic phát hiện phishing, CAPTCHA.

Một chi tiết thứ tự trong `POST /api/upload`: từng file được `put` vào blob store, rồi mới tới `meta.create`. Hàm đó không có nhánh xoá bù nếu lần ghi meta ném lỗi. Việc giữ site đã claim, và thứ tự ghi này, là hành vi của lab, không phải một SLO.

Bộ Vitest ở `2a42d33` có 17 test: token, claim dùng một lần, TTL ra 410, giới hạn zip, adapter R2/KV dạng giả lập, e2e của sweep, và helper viết lại redirect của ASSETS.

---

## Deploy lab

Deploy bằng tay, trong repo (đã `wrangler login`, hoặc có API token với quyền Workers Scripts Edit, Account R2 Edit, và Workers KV Storage Edit):

```bash
npm install
npx wrangler r2 bucket create stage-drop-blobs
npx wrangler kv namespace create META
# dán namespace id vào wrangler.jsonc → kv_namespaces[0].id
npm run deploy          # wrangler deploy, Worker tên "lab"
```

`npm run dev` vẫn là Node (`tsx watch src/server.ts`, cổng 8787 nếu không đặt `PORT`). `npm run dev:worker` là `wrangler dev`. `package.json` yêu cầu Node `>=20`. Dev dependency `wrangler` là `^4.145.0`.

Thử API đang chạy:

```bash
zip -r site.zip index.html style.css
curl -sS -X POST https://lab.vovanduc.tech/stage-drop/api/upload \
  -H 'content-type: application/zip' \
  --data-binary @site.zip
```

JSON trả về có `liveUrl` và `claimUrl`. Mở live, rồi claim. Claim lần hai với cùng token là 404 ở trên. Không claim, đợi hết một giờ, serve trả 410 cho tới khi cron quét.

CI là `.github/workflows/deploy-lab.yml`. Nó chạy khi `workflow_dispatch`, và khi **push lên `master`** nếu một trong các path sau đổi:

- `src/**`
- `public/**`
- `wrangler.jsonc`
- `package.json`
- `package-lock.json`
- `.github/workflows/deploy-lab.yml`

Mở pull request không làm nó chạy. `docs/**` không nằm trong danh sách. Concurrency group `deploy-lab` huỷ run đang dở. Job dùng Node 22, `npm install` (comment trong workflow nói repo chưa commit lockfile, nên không bật npm cache), `npm test`, rồi `cloudflare/wrangler-action@v3` với lệnh `deploy`. Token và account id là secret của Actions, tên `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`. Chúng không nằm trong repo. Không có hai secret đó thì workflow không xác thực được; `npm run deploy` từ một phiên Wrangler đã login vẫn deploy được.

---

## Phần 3

`BlobStore` và `MetaStore` là hai interface phần 3 phải làm trên AWS: object storage, record meta có TTL, cùng hành vi upload / claim / serve / hết hạn. `stage-drop` ở commit này có bốn store: filesystem, memory, R2, và KV. Chưa có adapter S3 hay DynamoDB.

Phần 4 mở lớp cho agent: `llms.txt` và MCP, trên đúng vòng này.

---

## Thử stage-drop

1. **Source / docs:** https://vovanduc.github.io/stage-drop/ → redirect về GitHub repo
2. **Live demo:** https://lab.vovanduc.tech/stage-drop/

(Kiểm tra vận hành, tuỳ chọn: https://lab.vovanduc.tech/stage-drop/health)

---

## Links

| | |
|--|--|
| Phần 1 (DEV.to) | https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep |
| Phần 1 (Viblo) | https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr |
| Cloudflare Drop | https://www.cloudflare.com/drop/ |
| Drop llms.txt | https://www.cloudflare.com/drop/llms.txt |
| stage-drop @ `2a42d33` | https://github.com/vovanduc/stage-drop/tree/2a42d331075aaef84b193355b212b15c87836590 |
| Worker entry | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/src/worker.ts |
| wrangler.jsonc | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/wrangler.jsonc |
| Runbook lab | https://github.com/vovanduc/stage-drop/blob/2a42d331075aaef84b193355b212b15c87836590/LAB.md |
| Pages → repo | https://vovanduc.github.io/stage-drop/ |
| Live lab | https://lab.vovanduc.tech/stage-drop/ |
| Agent setup | https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md |
