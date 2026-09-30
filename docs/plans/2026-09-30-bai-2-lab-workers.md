# Plan — Bài #2: Lab Workers cho stage-drop

**Ngày:** 2026-09-30 · **Feature:** F004 · **Tiếp nối:** [Bài #1 — stage-drop](2026-09-23-bai-1-stage-drop.md)

## Mục tiêu

Đưa clone `stage-drop` từ local-first Hono lên một lab live dưới `lab.vovanduc.tech`, giữ Pages làm landing/docs tĩnh và dùng Workers cho upload/serve/claim. Bài #2 ghi lại kiến trúc, binding cloud và runbook deploy; không tự deploy thay user.

## Kiến trúc đã chốt

### Pages và Workers là hai mặt phẳng riêng

- **GitHub Pages:** vẫn deploy branch `master`, folder `/docs`, tại `https://vovanduc.github.io/stage-drop/`. Đây là landing/docs tĩnh; không chạy upload/claim API.
- **Cloudflare Workers:** Worker tên **`lab`**, custom domain `lab.vovanduc.tech`, phục vụ lab API và UI tại `https://lab.vovanduc.tech/stage-drop/`. Không tạo thêm DNS record và không thay đổi Pages.
- **Path prefix:** app dùng base path/route prefix **`/stage-drop`** để dành cùng hostname cho các lab khác về sau. Health check là `/stage-drop/health`; root `/` có thể trả lab hub JSON.

### Worker và storage

- `wrangler.jsonc` đặt `name: "lab"`, entrypoint `src/worker.ts`, assets từ `public/` qua binding `ASSETS`, và rewrite/route dưới `/stage-drop/`.
- R2 binding **`BLOBS`** trỏ bucket `stage-drop-blobs`, lưu blob/site upload.
- KV binding **`META`** lưu metadata, TTL/claim state và hash claim token. `kv_namespaces[0].id` hiện còn placeholder `REPLACE_WITH_KV_NAMESPACE_ID` cho đến khi tạo namespace thật.
- Cron `*/5 * * * *` sweep các site hết hạn chưa claim; TTL hiện là 60 phút, claim token one-shot (chỉ lưu hash). Rate limit theo isolate là mức phù hợp cho lab demo.
- GitHub Actions `.github/workflows/deploy-lab.yml` là pipeline tùy chọn; chỉ chạy khi thay `src/`, `public/` hoặc `wrangler.jsonc`, không phải khi chỉ sửa `docs/`.

## Deploy một lần (do user thực hiện)

Điều kiện: Cloudflare account có zone/domain `vovanduc.tech`, quyền Workers/R2/KV và Wrangler auth (`npx wrangler login` hoặc API token). Từ repo `stage-drop`:

```bash
npm install
npx wrangler r2 bucket create stage-drop-blobs
npx wrangler kv namespace create META
# copy id vừa tạo vào wrangler.jsonc -> kv_namespaces[0].id
npx wrangler deploy
```

`wrangler deploy` dùng Worker đã có tên `lab` và custom domain hiện hữu, thay Hello World stub bằng app. Không commit API token/account id. Nếu bật CI, đặt `CLOUDFLARE_API_TOKEN` (Workers Scripts Edit, Account R2 Edit, Workers KV Storage Edit) và `CLOUDFLARE_ACCOUNT_ID` trong GitHub Actions secrets.

## Verify sau deploy

- `https://lab.vovanduc.tech/stage-drop/`
- `https://lab.vovanduc.tech/stage-drop/health` → `{"ok":true}`
- `https://lab.vovanduc.tech/` → lab hub JSON trỏ tới `/stage-drop/`

## Trạng thái (2026-09-30)

- **Code đã push:** `vovanduc/stage-drop` master HEAD `d8e02f2` có Workers lab scaffold (`lab`, `/stage-drop`, R2/KV adapters, `wrangler.jsonc`, `LAB.md`, workflow deploy).
- **Custom Domain:** `lab.vovanduc.tech` đã live nhưng vẫn có thể trả Hello World cho đến khi deploy Worker.
- **Đang chờ user:** enable/tạo R2 bucket `stage-drop-blobs`, tạo KV namespace và điền ID vào `wrangler.jsonc`, sau đó chạy `wrangler deploy` (hoặc cấu hình CI). Bài #2 chưa coi là live-demo verified trước các bước này.
- **Community-builder:** plan này là knowledge record; `progress.md`, `session-handoff.md` và `feature_list.json` được cập nhật cùng commit.

## Ranh giới bài #2

Không đổi Pages `docs/`, không chạy API upload/claim trên Pages, không tự gửi/publish blog và không commit secrets. Bài #3 mới mở rộng hướng AWS; bài #4 ghi agent-first/MCP.
