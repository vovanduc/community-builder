---
type: runbook
title: Đăng một bài lên X — quy trình đã chạy thật, dùng được cho mọi agent (Claude Code, Grok Bot, omp…)
description: Từng bước dựng gói nội dung (video có phụ đề + nhạc, Article HTML) rồi điều khiển trình duyệt đăng lên @leebin89, có điểm dừng cho user duyệt. Không gắn với công cụ nào: chỉ cần một agent điều khiển được trình duyệt có cửa sổ (Playwright/Puppeteer, Playwright MCP, Chrome DevTools MCP, hoặc computer-use của Grok Bot). Rút từ lần đăng bài #1 stage-drop ngày 2026-10-24 (lần đó chạy bằng omp).
tags: [runbook, x, publish, playwright, video, ffmpeg, articles, browser-automation]
timestamp: 2026-10-24T00:00:00Z
verified: 2026-10-24 (đăng thật: Article 2113839004202520780, Post A 2113842021572153719, Reply 2113843853728125188, quote VI 2113844104023212296, reply Viblo 2113844289386262731; kiểm bằng api.fxtwitter.com + HTTP 200)
when: đăng một Article hoặc chuỗi post lên X (@leebin89); bài đã đăng trên X bị cụt, thiếu khối code hoặc có link lạ; dựng ảnh bìa và video cho X
---
# Tóm tắt
1. Dựng gói `content/x/<yyyy-mm-dd>-<slug>/`: `article.md`, `posts.md`, `facebook.md`, `cover.png` (5:2), `video-16x9.mp4`, `video-9x16.mp4`, ảnh sơ đồ.
2. Agent mở **trình duyệt thật, có cửa sổ** (không headless), user tự đăng nhập X.
3. Agent soạn Article → **dừng ở Preview** → user nói "đăng" → Publish.
4. Post video + reply chứa link → **ghim Article** → post tiếng Việt quote lại + reply link Viblo. Mỗi post đều dừng trước nút Post để user duyệt (hoặc user đã nói "cứ làm theo đề xuất").
5. Kiểm bằng `api.fxtwitter.com`, ghi URL vào `evidence/blog/`, cập nhật `posts.md`, `content/index.md`, `progress.md`.

Không dùng X API: API tính phí theo lượt ($0.015/post, $0.20 nếu có URL), không nằm trong gói Premium. User đã quyết không dùng ([x-playbook §8](x-playbook.md)).

# 1. Dựng gói nội dung
## Article
- Viết `article.md` từ bản DEV.to: đoạn ngắn, mỗi mục có một câu in đậm, sơ đồ dùng ảnh PNG, code dùng fenced block (đưa vào X bằng Insert → Code), vị trí media đánh dấu `[VIDEO: file]` / `[IMAGE: file]`.
- Ảnh bìa **5:2**. Trình soạn ghi "We recommend an image with a 5:2 aspect ratio"; dùng 1500×600, render bằng Playwright `page.screenshot`.
- Tạo `article.html` cho trường hợp user tự dán: `awk '/^---$/{c++;next} c>=2' article.md | pandoc -f markdown-smart --syntax-highlighting=none -s --metadata title=… -o article.html`. **Bắt buộc `-smart`**, nếu không `--temporary` sẽ thành `–temporary`.

## Video demo (quay từ sản phẩm live)
- `npm i playwright` trong một thư mục `/tmp`, rồi `chromium.launch()` + `newContext({ viewport, recordVideo: { dir, size } })`. Quay 2 lần: **1920×1080** và **1080×1920**. Quay riêng từng khung, không cắt từ bản ngang.
- ffmpeg Homebrew trên máy này **không có drawtext/subtitles**, nên phụ đề là một **lớp DOM gắn vào trang** ngay lúc quay: một khung phụ đề `position:fixed; bottom:48px; font:600 40px` và một "thanh địa chỉ" giả ở trên cùng. Thêm bằng `page.evaluate` sau mỗi lần chuyển trang và gắn vào `document.documentElement`.
- Không zoom cả `body` vì nội dung tràn khỏi khung. Zoom riêng khung chính (`main.style.zoom = 1.6`); bản dọc thêm `paddingTop` để khung nằm giữa màn hình.
- Lấy kết quả (URL…) từ DOM. Đừng `waitForResponse().json()`: body bị xóa khỏi bộ nhớ sau khi trang chuyển.
- Mạch kể đã dùng (khoảng 43s): thẻ tiêu đề → thao tác chính → kết quả → trang chạy thật → cùng thao tác bằng terminal/agent → kiểm bảo mật (claim lần 2 bị từ chối) → thẻ kết (repo).
- Encode: `ffmpeg -i raw.webm -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -r 30 -c:a aac -movflags +faststart out.mp4`.
- **Nhạc + tiếng chuyển cảnh:**
  - Lấy nhạc: `npx hyperframes media-use resolve --type bgm --intent "upbeat energetic modern tech electronic, no vocals" --project /tmp/x`. Tiếng whoosh: `--type sfx --intent "soft whoosh transition"`. Cần heygen CLI đã đăng nhập, máy này đã có.
  - Tìm điểm chuyển cảnh: lấy khung hình xám 10fps, đánh dấu nơi độ chênh trung bình giữa hai khung > 4. `select=gt(scene,…)` bỏ sót chuyển cảnh giữa hai nền tối.
  - Trộn: nối 2 bản nhạc bằng `acrossfade=d=2` → `atrim` theo độ dài video → `volume=0.5` + fade in 0.6s/out 2.5s. Mỗi whoosh dùng `adelay` lùi 0.15s trước điểm chuyển, `volume=0.55`. Gộp bằng `amix normalize=0` + `alimiter=limit=0.9`. Copy video, không encode lại.
  - Kết quả lần đầu: mean -19.3 dB, max -2.7 dB; user nghe và duyệt. Bản quyền nhạc HeyGen khi dùng ngoài nền tảng **chưa xác nhận**.

# 2. Mở trình duyệt để user đăng nhập
Mọi selector và đoạn JS bên dưới là **DOM thuần**: chạy được trong `page.evaluate` của Playwright/Puppeteer, trong công cụ evaluate của Playwright MCP / Chrome DevTools MCP, hoặc dán vào DevTools console. Agent chỉ thấy màn hình (computer-use) thì dùng tên nút trong ngoặc (Write, Apply, Add Media → Media/Code, Preview, Publish, Maybe Later, Pin to your profile) làm mốc để bấm.

| Công cụ | Cách mở trình duyệt có cửa sổ |
|---|---|
| **Claude Code** | Playwright MCP (`npx @playwright/mcp@latest`; mặc định có cửa sổ, profile được giữ lại) hoặc Chrome DevTools MCP. Không có MCP thì chạy script Playwright với `chromium.launch({ headless: false })` + `launchPersistentContext(<profile-dir>)` để giữ phiên đăng nhập. |
| **Grok Bot** | Dùng browser trên cloud computer của Bot. User đăng nhập X qua nút **Take Over** (Bot không nhận mật khẩu). File đăng (mp4/png) phải nằm trong `/workspace`: clone repo, hoặc bật "Execution on this computer". Phần đăng thì Bot dừng ở approval card. Xem [grok-bot-handoff](grok-bot-handoff.md). |
| **omp** (đã dùng 2026-10-24) | đoạn code dưới đây |

```js
// omp eval (JS), đã dùng 2026-12-24 khi máy không còn Google Chrome
const tab = await browser.open({ name: "xpost", url: "https://x.com/compose/articles", app: "chromium", headed: true, persist: true, timeout: 90 });
```
- Riêng omp: phải có `headed: true`, nếu không tab chạy ngầm và user không có cửa sổ để đăng nhập. Relay vào Chrome của user thì timeout. Cả hai lỗi đều đã gặp. Bản cũ dùng `app: { path: "/Applications/Google Chrome.app/…" }`; máy này đã gỡ Chrome nên `app: "chromium"` thay thế.
- Trình duyệt của agent thường dùng profile riêng. User đăng nhập một lần; lần sau có thể vẫn còn phiên. Kiểm bằng `goto("https://x.com/compose/articles")`: nếu URL nhảy về `/i/jf/onboarding` nghĩa là chưa đăng nhập.
- Agent không bao giờ gõ mật khẩu; user tự đăng nhập.

# 3. Article (x.com/compose/articles)
Ký hiệu selector: `text/Write`, `role/button[name="Apply"]` là cú pháp Puppeteer. Bên Playwright tương ứng là `page.getByText("Write")`, `page.getByRole("button", { name: "Apply" })`. CSS selector (`[data-testid=…]`, `input[type=file]…`) dùng được ở mọi công cụ. `uploadFile(sel, path)` = Playwright `setInputFiles`.

1. Bấm `text/Write` → URL thành `/compose/articles/edit/<id>`. Lưu URL này.
2. **Ảnh bìa:** `uploadFile('input[data-testid=fileInput]', cover.png)` → hộp "Edit media" → bấm `role/button[name="Apply"]`.
3. **Tiêu đề:** `type('textarea[placeholder="Add a title"]', …)`.
4. **Nội dung:** tách `article.md` theo các mốc `[VIDEO|IMAGE: file]`. Mỗi đoạn chữ chuyển bằng `pandoc -f markdown-smart -t html --wrap=none`. Làm lần lượt theo thứ tự:
   - Đưa con trỏ về cuối: focus `[data-testid=composer]`, đặt selection ở cuối block `[data-block=true]` cuối cùng, rồi `Meta+ArrowDown`.
   - **Dán chữ:** dispatch `new ClipboardEvent('paste', {clipboardData: dt})` với `dt.setData('text/html', html)` + `text/plain`. Heading, list, chữ đậm, link được giữ nguyên.
   - **Media:** `role/button[name="Add Media"]` → menuitem `Media` → `uploadFile('input[type=file][accept*="video/mp4"]', file)` → chờ tới khi trang hết chữ "Processing media" (poll).
5. **Code:** chèn `<pre>` bằng cách dán thì ra chữ thường, và `@site` bị biến thành mention. Chèn bằng: Add Media → menuitem `Code` → ô "Search programming language" gõ `bash` → bấm nút `Bash` → `fill` ô "Add code here" → `role/button[name="Insert"]`. Nếu lỡ dán dạng chữ: chọn đúng block đó bằng DOM Range rồi `Backspace`, sau đó chèn lại.
6. **Không dùng `Meta+z`**: lệnh undo của DraftJS xóa luôn các block media phía trên.
6a. **X tự biến chữ giống tên miền thành link khi hiển thị** (đã gặp 2026-12-21, series AWS Emulator phần 2). Trong phần chữ, `deploy.sh` thành link `//deploy.sh`, `app.py` thành `//app.py`, `DEV.to` thành `//DEV.to`, và `$default` thành cashtag. Link này không nằm trong nội dung: hộp "Insert link" hiện ô URL trống và không có nút gỡ. Cách sửa là chèn ký tự nối vô hình U+2060 sau dấu chấm của tên file (`deploy.⁠sh`) và sau dấu `$`, **trước khi dán**, chỉ trong phần chữ. Khối code và URL thật (có `/` hoặc `:` đứng trước) giữ nguyên. Áp dụng cả cho nội dung các post. Regex đã dùng: `(?<![\/\w.:@-])([A-Za-z0-9_-]+)\.(sh|py|to|md|json|ya?ml|txt|ts|js|…)\b` → `$1.\u2060$2`, và `(^|[^\w])\$([A-Za-z_])` → `$1$\u2060$2`.
6b. **Nội dung có U+2060 thì trình soạn thảo không nạp lại được.** Sau khi tải lại trang, editor hiện "0 words" và nút Publish bị khoá, dù máy chủ đã lưu đủ (trang `/edit/<id>/preview` vẫn hiện đúng thân bài và không còn link sai). Vì vậy phải bấm Publish **ngay trong phiên vừa soạn, không tải lại trang**. Bản nháp lỡ bị tải lại thì xoá (More → Delete Article → "Yes, delete") rồi dựng lại.
6c. **Chuỗi `/etc/passwd` làm X ngừng lưu bản nháp mà không báo lỗi** (đã kiểm 2026-12-21). Dòng "Last saved just now" vẫn hiện, nhưng máy chủ giữ bản lưu cuối cùng trước khi chuỗi đó xuất hiện. Article đăng ra vì thế bị cụt ở giữa: phần 2 của series AWS Emulator mất 2 khối code cuối, đoạn kết và link. Đây gần như chắc là tường lửa web chặn mẫu tấn công đường dẫn. Bản nháp thử cho thấy `../.venv/bin/pytest` vẫn lưu được. Trước khi dán, grep `article.md` tìm `/etc/passwd`, `/etc/shadow`, `<script`, `union select`, rồi viết lại câu đó (ví dụ "an `open()` of the host's password file").
6d. **Kiểm bài đã đăng bằng nội dung máy chủ, đừng tin trình soạn thảo.** Gọi `https://api.fxtwitter.com/leebin89/status/<id>`, rồi so `tweet.article.content`: số khối `MARKDOWN` phải bằng số khối code, và chữ cuối của khối cuối phải khớp câu cuối của `article.md`. Trình soạn thảo cho thấy đủ 11 khối code, nhưng bản đăng chỉ có 9.
6e. **Giới hạn độ dài** (đã gặp 2026-12-24, series AWS Emulator phần 5–7). Tiêu đề Article tối đa 100 ký tự. Khi tài khoản không có Premium đang hoạt động, mỗi post tối đa 280 ký tự. Lúc đó nút Post bị khóa và X không báo lỗi; chỉ bộ đếm cạnh nút hiện số âm (ví dụ `-61`). Cách X đếm: mỗi URL tính 23 ký tự, kể cả chữ giống tên miền mà X tự biến thành link như `DEV.to`. Chữ tiếng Việt có dấu tính 2 ký tự. Hàm `xLen` trong `tools/x-media/omp-x-helpers.js` đếm theo cách này, và `xPostsAfterArticle` dừng trước khi đăng nếu post nào dài quá. Thông báo của X sau khi đăng thường không có link tới post, nên `xFindMine` tìm post trên trang cá nhân. Không bao giờ đăng lại khi chưa kiểm trang cá nhân.
7. **Kiểm trước khi Preview:** không còn `**` trong `innerText`, không có `<a>` nào bắt đầu bằng `@`, danh sách `a[href]` khớp link mong muốn; đếm `video`/`img`.
8. Bấm `role/link[name="Preview"]` → **dừng, user xem trong cửa sổ Chrome**.
9. User nói "đăng" → mở lại URL edit → bấm `Publish` → hộp "Publish Article" (Audience Everyone, caption để trống) → bấm nút `Publish` trong hộp. Sau đó xuất hiện popup **Boost** (quảng cáo trả phí) → bấm `text/Maybe Later`.
10. Kiểm: `curl https://api.fxtwitter.com/leebin89/status/<id>` → code 200 + `article.title`. Link công khai có dạng `x.com/leebin89/article/<id>`.

# 4. Post, reply, quote, ghim
- **Post có video:** mở `x.com/compose/post` → dán text vào `[data-testid="tweetTextarea_0"]` (paste event text/plain) → `uploadFile('input[data-testid="fileInput"]', mp4)` → chờ nút `[data-testid="tweetButton"]` bật lại và trang hết chữ Uploading/Processing → **dừng cho user duyệt** → bấm.
- **Reply:** mở trang status → `tweetTextarea_0` → `[data-testid="tweetButtonInline"]`.
- **Quote:** `article [data-testid="retweet"]` → menuitem `Quote` → textarea trong `[role=dialog]` → `[role=dialog] [data-testid="tweetButton"]`.
- **Ghim:** `article [data-testid="caret"]` → menuitem "Pin to your profile" → `[data-testid="confirmationSheetConfirm"]` ("Pin"). **Ghim chính Article**, theo help.x.com: "Pin new Articles to your profile… first 24-72 hours". Ghim bài mới sẽ thay bài đang ghim.
- **Trang cá nhân hiện bài mới chậm khoảng 10s.** Muốn xác nhận thì reload sau 5–10s. **Không đăng lại** chỉ vì chưa thấy bài (tránh trùng).
- Lấy ID: lọc `article a[href]` theo `/leebin89\/status\/\d+$/`.

# 5. Facebook (đăng tay)
- Facebook cá nhân **không có API đăng bài** (Meta bỏ `publish_actions` từ 2018).
- Dùng link **`x.com/<user>/article/<id>`**: Facebook đọc được `og:title` = tiêu đề Article và `og:image` = ảnh bìa (1200×630). Link `/status/` chỉ ra tiêu đề chung "Duc Vo (@leebin89) on X".
- Có đính kèm video thì Facebook thường bỏ khung xem trước của link (inference) → thêm một câu tiếng Việt phía trên link.
- Cách đã làm 2026-10-24: bình luận vào **bài Facebook cũ cùng chủ đề** (Cloudflare Drop), gồm 4 link; khung xem trước lấy theo link đầu tiên (Viblo). agent không đọc được bình luận Facebook khi chưa đăng nhập, nên kiểm bằng ảnh chụp user gửi.

# 5b. Ảnh bìa và video cho series
Bộ sinh ảnh bìa 1500×600 và video 16:9 / 9:16 có phụ đề nằm ở [tools/x-media/](../../tools/x-media/README.md): `node build.mjs cover <phần>` và `node build.mjs video <phần> L|P`. Nội dung từng phần nằm trong `content.mjs`. Bộ này đã dùng cho gói X phần 1–4 của series AWS Emulator (2026-12-21).

Các hàm đăng tự động cho omp nằm ở `tools/x-media/omp-x-helpers.js`. Chúng dựng Article từ `article.md`, chờ X tự lưu, đăng, kiểm bài qua fxtwitter, rồi đăng chuỗi Post A, reply, ghim, quote tiếng Việt và reply Viblo theo `posts.md`. `xPostB(part, articleUrl, label)` đăng Post B (video 9:16, mục "4 ·") kèm reply link Article. `xThreadC(part)` đăng Thread C (mục "5 ·", các khối `**Cn**`, ảnh theo `(attach \`file\`)`) thành chuỗi reply. Cả hai đo độ dài trước khi đăng và giãn cách 20 giây giữa các post (đã đăng 63 post ngày 2026-12-24, không trùng). `part` là tên thư mục trong `ROOT`, hoặc một đường dẫn tuyệt đối cho gói nằm ngoài series. Hằng `ROOT` trỏ tới thư mục của series; đổi hằng này khi làm series mới.

# 6. Sau khi đăng
- Ghi mọi URL vào `evidence/blog/<date>-<slug>-x-article.md`; cập nhật `status` trong `posts.md`, `content/index.md`, `progress.md`.
- Sau 48h: X Analytics (impressions, profile visits, link clicks).
- **Kiểm số liệu mọi kênh: chạy `evidence/blog/check-engagement.sh`** (khoảng 3 phút; cần app Orca đang mở và đã đăng nhập Builder Center). Script làm ba việc: like các bình luận của người khác trên Builder Center mà mình chưa like (anh Đức yêu cầu 2026-12-28), lấy lượt xem Builder Center (chỉ tác giả đăng nhập mới thấy), rồi chạy `engagement-stats.py` để ghi số của Builder Center, X, Viblo và DEV.to.
  - Kết quả: `engagement-stats.csv` có một dòng cho mỗi bài mỗi ngày; `engagement-comments.csv` giữ nguyên văn bình luận của người khác (Builder Center, X, DEV.to). Viblo chỉ có số bình luận.
  - Danh sách bài lấy từ link trong `evidence/` và `content/`, nên link bài mới phải được ghi vào evidence. Reply vào post không có trong repo và mention thì xem ở `x.com/notifications`.
  - Chỉ chạy khi anh Đức nhờ kiểm số liệu, không đặt lịch chạy ngầm. [AWS Site Terms](https://aws.amazon.com/terms/) không cấp phép dùng "data mining, robots, or similar data gathering and extraction tools" trên trang của AWS.
- Lịch các bài tiếp theo trong `posts.md`: video dọc ngày 2, thread ngày 4.

# Thời gian thực tế (bài #1)
Dựng gói + video khoảng 1 giờ (phần lớn là sửa bố cục video). Đăng Article khoảng 20 phút, trong đó có lần mất công vì undo và dán code. Post/reply/quote/ghim khoảng 10 phút. Làm theo runbook này lần sau ước tính dưới 30 phút cho phần đăng (inference).
