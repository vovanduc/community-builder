# Plan — Bài #2: Lab Workers cho stage-drop

**Ngày:** 2026-09-30 · **Cập nhật:** 2026-10-01 · **Feature:** F004 · **Tiếp nối:** [Bài #1 — stage-drop](2026-09-23-bai-1-stage-drop.md)

## Mục tiêu

Đưa clone `stage-drop` từ local-first Hono lên một lab live dưới `lab.vovanduc.tech`, giữ Pages làm landing/docs tĩnh và dùng Workers cho upload/serve/claim. Bài #2 ghi lại kiến trúc, binding cloud và runbook deploy.

## Kiến trúc đã chốt

### Pages và Workers là hai mặt phẳng riêng

- **GitHub Pages:** vẫn deploy branch `master`, folder `/docs`, tại `https://vovanduc.github.io/stage-drop/`. Đây là landing/docs tĩnh; không chạy upload/claim API.
- **Cloudflare Workers:** Worker tên **`lab`**, custom domain `lab.vovanduc.tech`, phục vụ lab API và UI tại `https://lab.vovanduc.tech/stage-drop/`. Không tạo thêm DNS record và không thay đổi Pages.
- **Path prefix:** app dùng base path/route prefix **`/stage-drop`** để dành cùng hostname cho các lab khác về sau. Health check là `/stage-drop/health`; root `/` có thể trả lab hub JSON.

### Worker và storage

- `wrangler.jsonc` đặt `name: "lab"`, entrypoint `src/worker.ts`, assets từ `public/` qua binding `ASSETS`, và rewrite/route dưới `/stage-drop/`.
- R2 binding **`BLOBS`** trỏ bucket `stage-drop-blobs`, lưu blob/site upload.
- KV binding **`META`** = namespace `stage-drop-kv-namespace` (id nằm trong `wrangler.jsonc` của stage-drop, commit `cf4d24e`; không chép id vào draft).
- Cron `*/5 * * * *` sweep các site hết hạn chưa claim; TTL hiện là 60 phút, claim token one-shot (chỉ lưu hash).
- GitHub Actions `.github/workflows/deploy-lab.yml`: **`on.push` → branch `master`** + path filters (`src/**`, `public/**`, `wrangler.jsonc`, …) và `workflow_dispatch`. **Không** trigger khi chỉ mở/merge PR trừ khi PR được merge vào `master` (push). Chỉ sửa `docs/` thì **không** deploy Worker.

## Deploy (đã làm 2026-10-01)

User đã: tạo R2 `stage-drop-blobs`, dùng KV có sẵn, `wrangler login`, `npm run deploy`.

- Version: `30fad5ed-fd7f-42b6-80b5-e60bbc15533c`
- Also on: `https://lab.vovanduc.workers.dev`
- Verified: `https://lab.vovanduc.tech/stage-drop/health` → `{"ok":true}`

### Auto-deploy (optional CI)

Để mỗi lần **commit + push lên `master`** (đụng path trong workflow) tự deploy:

1. Repo Settings → Secrets → `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` (giá trị chỉ để trong GitHub Actions secrets, không ghi vào repo)
2. Token cần Workers Scripts Edit, Account R2 Edit, Workers KV Storage Edit
3. Không cần mở PR — merge/push `master` là đủ; `workflow_dispatch` để chạy tay trên Actions tab

Không set secrets thì workflow tồn tại nhưng job Deploy fail/không chạy auth; deploy tay bằng `npm run deploy` vẫn OK.

## Verify

- `https://lab.vovanduc.tech/stage-drop/`
- `https://lab.vovanduc.tech/stage-drop/health` → `{"ok":true}`
- `https://lab.vovanduc.tech/` → lab hub JSON trỏ tới `/stage-drop/`

## Trạng thái (2026-10-01)

- **LIVE:** lab app + health verified.
- **Optional:** bật GitHub secrets cho CI auto-deploy.
- **Next content:** review/publish EN draft DEV.to (bài #1) — không auto-publish.

## Ranh giới bài #2

Không đổi Pages `docs/`, không chạy API upload/claim trên Pages, không tự gửi/publish blog và không commit secrets. Bài #3 mới mở rộng hướng AWS; bài #4 ghi agent-first/MCP.

## Trạng thái draft (2026-12-07)

- Draft EN + VI trong `content/drafts/`, `status: draft`. Chưa publish. Không gọi API DEV.to hay Viblo.
- Code đối chiếu vẫn là `2a42d331075aaef84b193355b212b15c87836590` (HEAD của stage-drop ngày 2026-12-07). `npx vitest run` trên cây đó: 17 passed.
- Live cùng ngày, không upload zip: `GET /stage-drop/health` → `{"ok":true}`; `GET /` → hub JSON; `GET /stage-drop` → 302 tới `/stage-drop/`; `https://lab.vovanduc.workers.dev/` cùng hub; `GET /health` ở apex → 404.

## Đối chiếu code (2026-12-07)

Đối chiếu `stage-drop` commit `2a42d331075aaef84b193355b212b15c87836590`. Draft bài #2 bám cây này.

- Workflow `.github/workflows/deploy-lab.yml` lọc đúng các path: `src/**`, `public/**`, `wrangler.jsonc`, `package.json`, `package-lock.json`, `.github/workflows/deploy-lab.yml`. Không có `pull_request`. `docs/**` không nằm trong bộ lọc. Repo chưa commit `package-lock.json` (comment trong workflow). Job: Node 22, `npm install`, `npm test`, `cloudflare/wrangler-action@v3` `command: deploy`.
- `wrangler.jsonc` không khai báo route hay custom domain. `html_handling` là `"none"`, `run_worker_first` là `true`. `fetchAssetFollowingRedirects` theo tối đa 3 redirect trên binding ASSETS rồi mới viết lại `Location` dưới `/stage-drop`.
- `publicBaseUrl` ghim `https://lab.vovanduc.tech/stage-drop`. `lab.vovanduc.workers.dev` trả cùng hub JSON; URL live/claim vẫn trỏ custom domain.
- Rate limit: config Worker là 30 upload / 60 giây, nhưng `fetch` gọi `createStageApp` mỗi request và không truyền `rateLimiter`. `createApp` đi vào `deps.rateLimiter ?? new InMemoryRateLimiter(...)`. Map không sống qua request. Câu trong `LAB.md` ("in-memory per isolate") mô tả rộng hơn call site. Local `src/server.ts` tạo `createApp` một lần nên limit có hiệu lực trong process.
- Zip-slip: `normalizeEntryPath` từ chối `/` đầu và prefix ổ đĩa Windows trên tên gốc, rồi mới đổi `\` thành `/` và chặn `..`.
- `tests/worker-assets.test.ts` có 5 test. Tổng suite 17 test, 17 passed ngày 2026-12-07.
- Draft không ghi account id, API token, namespace id, hay email.
