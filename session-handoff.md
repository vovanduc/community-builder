# Session Handoff

**Last Updated:** 2026-12-29

## Đóng phiên 2026-12-29
- Bài 2 Amplify chưa đăng. Khi anh Đức nhắn đăng, dùng gói đã chuẩn bị cho ngày 2026-12-30 ở mục dưới.
- Treg đã chạy được trên máy. Tra [runbook Treg](knowledge/runbooks/treg-research.md) trước khi tìm ý bài: dùng lượt miễn phí, ưu tiên Reddit và X. [Kết quả quét](evidence/blog/2026-12-29-treg-google-research.md) và [danh sách ý chờ](content/index.md) không đổi điều kiện bắt đầu bài so Amplify với Firestore: đợi nộp đơn AWS và đăng bài 4.

## Đóng phiên 2026-12-28 (chiều): các việc còn mở
1. **2026-12-30: đăng bài 2** (đã duyệt). Agent không tự chạy theo lịch; anh Đức nhắn "đăng bài 2". Cách làm ở mục dưới.
2. **2027-01-02: đăng bài 3** (ngày do agent đề xuất). Anh Đức trả lời «ok rồi» ngày 2026-12-28 sau khi được hỏi duyệt bài và ngày; hỏi lại một câu trước khi bấm đăng. Nháp, ảnh và code: `progress.md`.
3. **Trước khi nộp đơn AWS Community Builders** (dự kiến mở đầu tháng 1/2027): anh Đức tự viết lại câu trả lời A1–A6 bằng giọng của mình ([hồ sơ](roadmap/aws-community-builders-2027-application.md) mục 4). Nhắc anh khi `aws-cb-watch` báo mở đơn.
4. **Bài 4** (tự cập nhật màn hình bếp, hỏi định kỳ so với WebSocket) chưa bắt đầu. **Bài 6–7** cần tài khoản AWS của anh Đức.
5. **Bài 3 chưa thử trên AWS thật**, chỉ trên máy; bài có ghi rõ.
6. Backend trên máy đã dừng, dữ liệu thử còn trong Docker. Chạy lại: `aws amplifygen3 local run` trong `~/Code/amplify-kitchen-screen`.

## Việc hẹn ngày 2026-12-30: đăng bài 2 series Amplify
Anh Đức đã duyệt đăng bài 2 (app màn hình bếp chạy trên máy) vào **ngày 2026-12-30** («làm như đề xuất», 2026-12-28), đủ 4 kênh và có link chéo. Không đăng sớm hơn. Trước khi đăng, kiểm chưa có bản nào của bài này trên các kênh.

- **Nội dung:** [EN](content/drafts/2026-12-28-amplify-kitchen-bai-2-en.md) và [VI](content/drafts/2026-12-28-amplify-kitchen-bai-2-vi.md). Dòng `[IMAGE: screen]` thay bằng `screen.png`; hai khối mermaid thay bằng `diagram-en-1/2.png` hoặc `diagram-vi-1/2.png` (DEV.to giữ mermaid). Ảnh nằm ở `content/x/2026-12-28-amplify-kitchen/part-2/`, ảnh bìa có bản 5:2 cho X và 16:9 cho Builder Center.
- **Thứ tự:** Builder Center (bản gốc, chọn series "Building along with a hackathon I can't enter", tags `aws-amplify`, `serverless`, `postgresql`), DEV.to (cùng tên series, canonical về Builder Center), Viblo, X Article (đổi bảng thành danh sách, có sẵn đủ link). Sau đó thêm mục link chéo vào ba bản đầu. Cách làm: [article-pipeline](knowledge/runbooks/article-pipeline.md) bước 10; bằng chứng bài 1 làm mẫu: [bài 1](evidence/blog/2026-12-28-amplify-kitchen-part-1.md).
- **Đổi sau khi duyệt (2026-12-28):** lệnh `git clone` thêm `--branch part-2`, và đoạn số đơn nói rõ đó là con số ước lượng (lần thêm đơn bị lỗi cũng tốn một số).
- **Đã soạn sẵn ngày 2026-12-29**, thân bài giữ nguyên bản đã duyệt; chỉ còn điền link chéo ở các chỗ `https://BUILDER_URL`, `https://DEVTO_URL`, `https://VIBLO_URL`:
  - Builder Center: dùng nháp EN, chèn ảnh bằng nút "Insert image". Description: "A multi-restaurant order screen on the Amplify Gen 3 local stack: row level security, order ids that leaked a neighbour's sales, and a migration that applied nothing."
  - DEV.to: nháp chưa công khai, id `5400144`, đã có series, tag, ảnh bìa. Khi đăng: `PUT /api/articles/5400144` với `published: true` và `canonical_url` là link Builder Center. Đừng tạo bài mới.
  - Viblo: [bản có sẵn ảnh](content/viblo/2026-12-28-amplify-kitchen-bai-2.md), tags `aws`, `amplify`, `postgresql`, `nextjs`.
  - X: [article.md](content/x/2026-12-28-amplify-kitchen/part-2/article.md), phải có 3 ảnh và 7 khối code. Tiêu đề đổi "with no AWS account" thành "no AWS account" để còn 99 ký tự, vì X giới hạn 100. Chưa thử ngôn ngữ `typescript` trong hộp chèn code; nếu `xBuildArticle` báo "lang not picked" thì đổi thành `text`.
- **Kiểm trước khi đăng:** CI của [amplify-kitchen-screen](https://github.com/vovanduc/amplify-kitchen-screen) còn xanh. Ngày 2026-12-29: CI xanh, tag `part-2` đúng commit đã test, cả bốn kênh còn đăng nhập và chưa có bản nào của bài.
- **Sau khi đăng:** ghi bằng chứng, chạy `evidence/blog/check-engagement.sh`, rồi xem bài 3 (đã viết xong ngày 2026-12-28, chờ anh Đức duyệt; xem `progress.md`).

Hướng mở rộng sang Google đã có [báo cáo nghiên cứu](docs/specs/2026-12-28-google-expansion-research.md) và mục F014 trong `feature_list.json`.

## Chốt 2026-12-28: đã trả lời Ahmed trên AWS Builder Center
Câu trả lời cho Shaik Mohammad Azlan Ahmed dưới phần 8 đã đăng ngày 2026-12-28, nên không đăng lại ([nội dung và cách kiểm](evidence/blog/2026-12-25-aws-emulator-builder-center.md)). Việc kế: xem anh ấy có trả lời tiếp không, và làm tiếp mục «Recommended Next Step» đầu `progress.md` (hồ sơ AWS Community Builders đã cập nhật, chờ anh Đức duyệt).

## Chốt phiên 2026-12-26
Bài về sandbox AWS miễn phí đã đăng đủ Builder Center (bản gốc), DEV.to, Viblo và X ([bằng chứng](evidence/blog/2026-12-26-aws-sandbox-bedrock-embeddings.md)). Việc kế nằm ở mục «Recommended Next Step» của `progress.md`.
- **Còn mở:** điều khoản trên trang "Review and join" chưa được so với bản công khai ([terms.md](evidence/aws-sandbox/2026-12-25/terms.md), mục «Chưa có nguồn»).

## Chốt phiên 2026-12-24 (tối)
- **Phần 8 đã đăng 2026-12-24** trên DEV.to (`5355064`), Viblo (`Nj4vgjvvJ6r`) và X (Article `2136006725434302539` đang ghim, đủ Post A, post tiếng Việt, Post B, Thread C). AWS Builder Center: cả 8 phần đã đăng ngày 2026-12-25. Bằng chứng: `evidence/blog/2026-12-24-aws-emulator-part-8.md`.
- **Tool tương tác mới:** `evidence/blog/engagement-stats.py` (cách chạy ở [x-publish](knowledge/runbooks/x-publish.md) mục 6). Giới hạn: chỉ quét post có link trong `evidence/`/`content/` (hồ sơ X 127 post, repo ghi 103); reply vào post người khác và mention vẫn xem ở `x.com/notifications`; Viblo chỉ báo số bình luận tăng.
- Rủi ro: emulator không dừng vòng lặp Lambda → SQS → Lambda như AWS (evidence/aws-emulator/2026-12-24/spike/README.md); bài nào dựa vào hành vi đó phải nói rõ.

## Chốt phiên 2026-12-24
Series AWS Emulator phần 1–7 và bài Cloudflare Drop phần 1 đã đăng đủ trên DEV.to, Viblo và X, gồm cả Post B (video 9:16) và Thread C. X không còn post nào chờ lịch cho hai series này. Link và bằng chứng: đầu `progress.md`; danh sách ID trong `evidence/blog/2026-12-22-aws-emulator-parts-5-7-devto.md`, `…-2026-12-24-aws-emulator-parts-5-7-viblo.md`, `…-2026-12-24-aws-emulator-parts-5-7-x.md`, `…-2026-12-24-x-post-b-thread-c.md`.
- **Gói X Premium đã hết hạn** (anh Đức xác nhận 2026-12-24). Mỗi post tối đa 280 ký tự; đo bằng `xLen` trong `tools/x-media/omp-x-helpers.js` trước khi đăng. Tài khoản hết Premium vẫn soạn và đăng được X Article (đã đăng phần 8 ngày 2026-12-24).
- Máy này không còn Google Chrome. Đăng Viblo và X bằng `browser.open({ app: "chromium", headed: true, persist: true })`; phiên đăng nhập X và Viblo nằm trong profile Chromium của omp ([x-publish](knowledge/runbooks/x-publish.md) mục 2).
- Việc kế: sau 48 giờ ghi số liệu X Analytics và DEV.to; các việc khác trong mục «Recommended Next Step» của `progress.md` (bài Lambda gọi Bedrock chờ tài khoản AWS, việc trước khi đơn AWS CB mở, duyệt cách host lab).
- Mỗi chỗ "emulator khác AWS" trong bài chỉ được đối chiếu với docs AWS, chưa thử trên AWS thật. Bài đã ghi rõ điều này.

## Current Objective
**F004 (in-progress). Ưu tiên số 1 tới đợt nộp AWS Community Builders (dự kiến mở đầu tháng 1/2027): viết thật nhiều bài thực hành dịch vụ AWS trong tháng 12.** Anh Đức chốt ngày 2026-12-07: bài nào có các thao tác chạy đúng trên AWS Emulator thì làm trên emulator, còn lại mới lên AWS thật. Slogan mới là "đưa sản phẩm lên cloud và kết hợp AI", vẫn nộp hạng mục AI Engineering ([ADR 0002](knowledge/decisions/0002-single-technical-spine.md)). Emulator đã được chạy thử toàn bộ ([báo cáo](evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md)). Cách host lab đang chờ anh duyệt ([nghiên cứu](docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md)).

Bài #2 (Cloudflare Workers lab) có draft EN + VI (2026-12-07), `status: draft`, chưa publish. X vẫn là kênh xuất bản chính từ 2026-10-24 ([ADR 0005](knowledge/decisions/0005-x-first-distribution.md)). Bài #1 đã có trên DEV.to, Viblo và X (Article ghim https://x.com/leebin89/article/2113839004202520780). Còn mở trên X: Post B video dọc (26/10), Thread C (28/10).

**Đầu phiên tới (agent bất kỳ: Claude Code, Grok Bot, omp):** đọc [knowledge/runbooks/x-publish.md](knowledge/runbooks/x-publish.md) trước khi đăng X; lịch + nội dung từng post ở `content/x/2026-10-24-stage-drop-part-1/posts.md`. User đã có gói The X Subscription – Premium (22/10); không dùng X API (tính phí riêng). Grok Bot: user sẽ hỏi lại khi chuyển sang app; tin nhắn dán sẵn ở [grok-bot-handoff](knowledge/runbooks/grok-bot-handoff.md).

**Cập nhật 2026-12-21:** đã đăng 3 bài AWS Emulator trên DEV.to, và đã public repo lab `vovanduc/aws-emulator-labs` (CI xanh). Chi tiết: [evidence/blog/2026-12-21-aws-emulator-series-devto.md](evidence/blog/2026-12-21-aws-emulator-series-devto.md). Việc kế: Viblo VI (render PNG cho mermaid), gói X, AWS Builder Center, và một bài có phần AI cho hạng mục AI Engineering. Emulator dùng image Docker `aws-emulator` trên máy này (`emulator/start.sh PORT` trong repo lab). Kiri machine `awsemu` không còn.

**Chốt phiên 2026-12-21 (chiều):** 4 bài AWS Emulator đã lên DEV.to, Viblo và X; Article phần 4 đang ghim. Hạng mục nộp AWS CB 2027: **Serverless, tạm thời** (để được nhận trước), đích lâu dài AI Engineering. Hồ sơ và bản nháp câu trả lời: [roadmap/aws-community-builders-2027-application.md](roadmap/aws-community-builders-2027-application.md). Waitlist đã nộp từ 2026-07-16 nhưng ghi region GCR; đơn thật phải chọn APJ. Bài kế: [bài 5 Lambda gọi Bedrock](docs/plans/2026-12-21-bai-5-lambda-bedrock.md), đang chờ anh Đức đăng nhập tài khoản AWS thật trên máy này.

**Rủi ro và luật mới:**
- `./init.sh` giờ quét secret bằng `gitleaks` (lịch sử git và file chưa commit), nên máy chạy phải cài `gitleaks` (`brew install gitleaks`). Báo nhầm thì thêm vào `.gitleaks.toml`, chỉ khi chắc chắn không phải secret.
- Email cá nhân của anh Đức được phép trong repo này (`checks/owner-emails.txt`). Repo lab public thì không: commit bằng địa chỉ noreply và quét trước khi push.
- Đăng X: X tự tạo link cho tên file, chuỗi `/etc/passwd` làm X ngừng lưu bản nháp mà không báo, và phải kiểm bài đã đăng qua fxtwitter ([x-publish](knowledge/runbooks/x-publish.md) mục 6a–6d).

## Done / verified context
- **2026-11-24 — F012 done:** Agent SDK project `agents/community-guide` (Community Guide). Đọc journey, không đăng bài. `validate` và tool call xanh; `run` fail chỉ vì chưa có `CURSOR_API_KEY` / `agent-sdk login`. Runbook: knowledge/runbooks/agent-sdk-community-guide.md. F004 vẫn là việc nội dung đang dở.
- Portable CF agent-setup on stage-drop: [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md)
- `stage-drop` Workers lab scaffold + deploy (2026-10-01): Worker `lab`, path `/stage-drop`, R2 `stage-drop-blobs`, KV META (id trong `wrangler.jsonc`, `cf4d24e`), `LAB.md`, `.github/workflows/deploy-lab.yml`
- Deploy version `30fad5ed-fd7f-42b6-80b5-e60bbc15533c`; health verified `{"ok":true}` at `/stage-drop/health`
- GitHub Pages vẫn tách riêng: branch `master`, folder `/docs`, không deploy API lên Pages
- Auto-deploy workflow: **push to `master`** (path filters on src/public/wrangler/package), **not** on PR open; also `workflow_dispatch`. Needs secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` or CI stays idle.
- Bài #1 EN: https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep — **published 2026-10-06** (nguồn: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md))
- Bài #1 VI: https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr — **public 2026-10-06**; Viblo không render mermaid (đã kiểm) nên 2 sơ đồ là PNG từ `content/drafts/assets/`.

**Done 2026-09-28 (ngoài F004 — demo v4 theo yêu cầu user, commit 2026-10-01):**
- Demo v4 + tri thức + hợp đồng build: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13).

## Recommended Next Step
1. **Anh duyệt hướng host lab**, mục «Cần anh quyết» trong [docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md](docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md). Đề xuất: mỗi bài lab kèm devcontainer và nút "Open in GitHub Codespaces". Không dựng emulator dùng chung trên VM public, vì tài liệu AWS cấm mở cổng ra internet và code Lambda chạy với quyền của máy chủ.
2. Sau khi duyệt: chạy thử một lab mẫu trên Codespaces thật (kiến trúc CPU, thời gian khởi tạo, RAM), rồi lên plan danh sách bài AWS tháng 12 ở `docs/plans/`.
3. Song song: duyệt draft bài #2 rồi đăng theo `docs/plans/publish-checklist.md`: [EN](content/drafts/2026-12-07-stage-drop-bai-2-en.md) lên DEV.to (nháp, preview, publish), rồi [VI](content/drafts/2026-12-07-stage-drop-bai-2-vi.md) lên Viblo với sơ đồ PNG trong `content/drafts/assets/`. **Không auto-publish.** Điền `source_en` của bản VI sau khi có URL DEV.to.

**Emulator trên máy này:** Kiri machine `awsemu` (Fedora 42) đã cài emulator v1.0.1111, AWS CLI, boto3 và Caddy. Mở bằng `kiri machine shell awsemu`. Emulator nằm trong RAM, nên khởi động lại máy là mất tài nguyên; chạy lại bằng `nohup aws-emulator --telemetry off &`. Xóa bằng `kiri machine delete awsemu` khi không cần (ổ đĩa Mac còn khoảng 28 GB trống).

**Theo dõi số liệu bài (user yêu cầu 2026-10-06), mỗi tuần:** `DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py` → nối dòng vào `evidence/blog/devto-stats.csv`, rồi `python3 checks/devto_stats_sync.py --write` để README và evidence khớp CSV. Key nằm trong Keychain service `devto` (đã cất 2026-10-06, đã gọi API thử thành công), không bao giờ ghi vào repo.

Optional CI: add GitHub Actions secrets on `vovanduc/stage-drop`, then future `git push origin master` (đụng path trong workflow) sẽ auto `wrangler deploy`. Manual deploy vẫn: `npm run deploy` sau `wrangler login`.

## Files
- `docs/plans/2026-09-30-bai-2-lab-workers.md` — plan/knowledge bài #2
- `content/drafts/2026-12-07-stage-drop-bai-2-en.md` — F004 bài #2 EN draft (DEV.to)
- `content/drafts/2026-12-07-stage-drop-bai-2-vi.md` — F004 bài #2 VI draft (Viblo)
- `evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md` — báo cáo chạy thử AWS Emulator; số liệu và script trong `evidence/aws-emulator/2026-12-07/`
- `docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md` — nghiên cứu host lab, chờ duyệt
- `knowledge/domain/aws-emulator.md` — tri thức lâu bền về emulator
- `docs/plans/2026-09-23-bai-1-stage-drop.md` — bài #1 decisions
- `content/drafts/2026-09-23-stage-drop-bai-1-en.md` — F004 bài #1 EN draft
- `feature_list.json` — F004 in-progress
- `progress.md` — current verified state
- https://github.com/vovanduc/stage-drop — demo (+ agent-setup + lab live)
- https://lab.vovanduc.tech/stage-drop/ — live lab
- https://vovanduc.github.io/stage-drop/ — Pages landing
- `knowledge/runbooks/cloudflare-agent-setup.md`
- `roadmap/roadmap.md` + `roadmap/application-calendar.md`
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md`
- `content/intake/` · `evidence/`
- Game Bảng phấn tí hon: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13) — mọi việc về game làm ở repo đó.

## Blockers / cần user
- **Public release:** repo đã **PUBLIC** (kiểm bằng `gh repo view` ngày 2026-12-07). Ngày 2026-12-07 chỉ còn PR #8 mở: *"feat(f012): Community Guide"*, do Cursor agent tạo. PR này thêm F012 vào `feature_list.json`, nên cần anh xem trước khi merge. Git history vẫn còn email cá nhân (blob cũ và author email trên 66 commit); không rewrite, không force-push.
- Optional: GitHub secrets for auto-deploy CI (không bắt buộc nếu deploy tay bằng Wrangler).
- Publish DEV.to (no agent credentials); agent không tự publish.
- Demo v4 (nay thuộc repo bang-phan-ti-hon): nghe thử âm thanh (agent chỉ đo tín hiệu headless, chưa nghe bằng tai; `chirp`/`clover` đỉnh 0,049 — có thể khó nghe, suy luận).
- F007 (AI Riser): hạn nộp 30/08/2026 đã qua, status vẫn `not-started`, evidence demo v4 đang gắn vào F007 → demo đã tách sang repo `bang-phan-ti-hon` (2026-10-13); còn lại: đóng F007?

## Đơn đang chờ (không đổi WIP)
Ghi 2026-10-31. Cả hai **chờ phản hồi** — chưa có chấp thuận, không auto-publish, không có secret trong repo:
- SpaceXSI Ambassador, nộp ~2026-10-29 (Asia/Saigon) — [evidence/spacexsi-ambassador-2026-10-29.md](evidence/spacexsi-ambassador-2026-10-29.md)
- Grok for Builders, nộp 2026-10-31, vai trò Builder or creator — [evidence/grok-for-builders-2026-10-31.md](evidence/grok-for-builders-2026-10-31.md)

**F004** vẫn là feature in-progress duy nhất. **F011** vẫn `not-started` (chỉ gắn bằng chứng vào evidence của feature đó).

## Ngữ cảnh cần nhớ
- Xương sống: "đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy" (AWS-first), đổi ngày 2026-12-07.
- 3 lớp: blog→repo→talk; hub rồi spoke (rel=canonical).
- Clone: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only; không restyle `docs/index.html` / `styles.css`.
- CF tooling: official agent-setup + skills/MCP, portable across agents.
- Không commit token; không tạo DNS record thứ hai cho custom domain `lab`.
- Game Bảng phấn tí hon: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13).
