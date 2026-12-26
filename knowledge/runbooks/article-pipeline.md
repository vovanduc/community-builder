---
type: runbook
title: Quy trình làm một bài kỹ thuật, từ lab chạy thật tới lúc đăng
description: Quy trình chuẩn anh Đức chốt ngày 2026-12-21 cho mọi bài sau. Lab chạy thật, log làm bằng chứng, soát dữ kiện độc lập, sửa giọng văn, quét bí mật, clip và video ngắn, nháp DEV.to chờ duyệt, rồi Viblo và X.
tags: [runbook, content, publish, aws, video, x, devto, viblo]
timestamp: 2026-12-21T00:00:00Z
when: bắt đầu bất kỳ bài kỹ thuật mới nào; khi giao worker viết hoặc chạy lab cho một bài; trước khi đăng lên DEV.to, Viblo, X hay AWS Builder Center
verified: 2026-12-21 (series 3 bài AWS Emulator, evidence/blog/2026-12-21-aws-emulator-series-devto.md)
---
# Tóm tắt
Anh Đức yêu cầu ngày 2026-12-21: mọi bài sau làm đúng như series AWS Emulator, có thêm video ngắn, và bản đăng X phải sinh động, trực quan và có chiều sâu kỹ thuật. Bài nào cũng đi đủ 10 bước dưới đây. Không bỏ bước vì bài ngắn.

# Các bước
1. **Spec và plan ngắn.** Spec ở `docs/specs/YYYY-MM-DD-<chủ-đề>-design.md`, plan ở `docs/plans/`. Plan ghi hợp đồng dùng chung (tên tài nguyên, API), cổng của từng worker, và ai sở hữu file nào. Gửi plan cho model khác họ góp ý (Fable, Grok, GPT Sol) trước khi chạy.
2. **Lab chạy thật.** Code nằm ở repo public riêng (hiện là [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs)), mỗi bài một thư mục chạy độc lập có `deploy.sh`, `destroy.sh`, pytest và README. Mỗi worker chạy một emulator riêng. Các cổng chính phải cách nhau hơn 20, vì mỗi emulator giữ thêm 20 cổng kế tiếp.
3. **Log làm bằng chứng.** Lệnh thật và output thật (dùng `tee`) lưu ở `evidence/<chủ-đề>/<ngày>/`. Thân bài không nhắc tên file log.
4. **Viết EN và VI** theo [ai-voice](../gotchas/ai-voice.md) ngay từ bản nháp đầu. Mỗi bài có ít nhất 2 sơ đồ mermaid. Không hứa bài sau.
5. **Soát dữ kiện độc lập** bằng agent `reviewer` (model khác họ người viết). Reviewer chạy lại lab trên emulator mới, đối chiếu từng con số với log và từng câu trích với trang gốc.
6. **Sửa theo review và sửa giọng văn.** Bản EN phải qua `python3 checks/ai_tells.py`. Bản VI không còn cờ P0 của `vi_scan.py scan`. `vi_scan.py verify` so bản trước và bản sau để chắc dữ kiện không đổi.
7. **Quét bí mật và dấu vết** trước khi đẩy repo lab: `gitleaks git .` và `gitleaks dir .` phải báo `no leaks found`. Grep thêm `/Users/`, email cá nhân, tên công cụ AI, chữ "coordinator/worker", và cổng riêng của worker. Commit repo lab bằng email noreply của GitHub (GitHub Settings → Emails, đặt bằng `git config user.email` trong repo lab).
8. **Clip và video ngắn.**
   - Clip terminal quay bằng `vhs` (kịch bản `.tape` nằm trong `docs/media/` của repo lab). Chạy với `HOME=/Users/Shared/emudemo` và dấu nhắc `$ `. Xuất GIF cho DEV.to và MP4 cho X. Mỗi clip dưới 35 giây.
   - Đổi `HOME` thì Docker mất context của Kiri và báo `failed to connect to the docker API`. Vì vậy phải giữ `DOCKER_CONFIG=$HOME/.docker` khi chạy cả emulator lẫn `vhs`: `DOCKER_CONFIG=$HOME/.docker HOME=/Users/Shared/emudemo emulator/start.sh 9297`, rồi `DOCKER_CONFIG=$HOME/.docker HOME=/Users/Shared/emudemo vhs docs/media/<clip>.tape` (đã gặp ngày 2026-12-21).
   - Sau lệnh có `$(…)` trong tape, đợi ít nhất 3 giây rồi mới gõ lệnh kế. Đợi ít hơn thì lệnh kế bị gõ trước khi dấu nhắc hiện, và trên clip thành dòng `../.venv$ ../.venv/bin/python …`.
   - Máy cần `aws` CLI, `vhs` và `gitleaks`. Máy này phải cài lại ngày 2026-12-21 bằng `brew install awscli gitleaks vhs`.
   - Video cho X dài 30–60 giây, có bản 16:9 và 9:16. Video gồm thẻ tiêu đề, sơ đồ kiến trúc, cảnh terminal thật và phụ đề in sẵn (feed X tự phát ở chế độ tắt tiếng).
   - Trích vài khung hình ra xem tận mắt trước khi đăng, để chắc không lộ đường dẫn hay key.
9. **Đăng DEV.to qua API.** Key nằm trong Keychain service `devto`; kiểm bằng `GET /api/users/me`. Tạo nháp `published: false`, bỏ frontmatter, H1 và mọi HTML comment, gom vào một `series`. Anh duyệt preview rồi mới `PUT published: true`, theo thứ tự các phần. Sau mỗi phần, thay chữ "Part N" ở phần sau bằng link thật.
10. **Phân phối và ghi bằng chứng.**
    - Viblo (VI): sơ đồ phải là ảnh PNG, cuối bài link về bản DEV.to. Trình soạn (`viblo.asia/publish/post`): ô `input[placeholder="Tiêu đề"]`; nội dung đặt bằng `document.querySelector('.CodeMirror').CodeMirror.setValue(body)`; tag gõ từng cái vào `input[placeholder^="Gắn thẻ"]` rồi Enter, xóa ô trước mỗi tag (chữ còn sót sẽ dính vào tag sau, vd. `pythontesting`). Bảng "Xuất bản bài viết" chọn sẵn **Chỉ mình tôi**: phải bấm "Công khai" trước khi bấm "Xuất bản". (2026-12-24, phần 8)
    - X: Article với ảnh bìa 5:2, cùng video và thread theo [x-publish](x-publish.md).
    - AWS Builder Center: đăng tay cho các bài AWS. Đăng nhập nằm trong trình duyệt nhúng của Orca (profile Default, tài khoản "Duc Vo", hồ sơ `@duc`), điều khiển bằng `orca` CLI. Create → Article mở `https://builder.aws.com/create/content`, gồm ô Title, Description (bắt buộc), công tắc Markdown, ảnh bìa, Tags (tối đa 5), và mục More options có Canonical URL cùng Series. Đặt Canonical URL về bài DEV.to và gom các phần vào một Series. Mở trình soạn mà không nhập gì thì không tạo nháp (kiểm 2026-12-25 tại `/profile/content?tab=draft`).
      Bốn điều đã gặp khi đăng 8 phần AWS Emulator (2026-12-25): (1) Ảnh link ngoài bị từ chối ("Invalid image URL", và bản nháp không lưu được): mọi ảnh phải qua nút "Insert image" (jpg, png, webp, ≤ 2 MB), nút này chèn `![alt](https://prod-assets.cosmic.aws.dev/...)` vào ô Markdown. Mermaid không hiển thị, nên dùng PNG đã render. (2) Ảnh động bị đổi thành một khung tĩnh, kể cả WebP động, nên GIF terminal được thay bằng khung cuối (`ffmpeg -i x.gif -update 1 x-last.png`), kèm dòng link tới GIF trên GitHub. (3) Ảnh bìa bị cắt về 16:9 (khuyến nghị 1200×675): ảnh bìa X tỉ lệ 5:2 phải đệm thành 1200×675 bằng màu nền `#0e1320`. (4) Giới hạn tạo bài: sau 4 bài trong khoảng một giờ thì gặp "You've reached the create limit for articles… in an hour". Phần 5 tạo được lúc khoảng 15:00, khi bài đầu đã qua một giờ, còn phần 6 bị chặn lúc 15:02. Suy ra giới hạn là khoảng 4 bài trong mỗi 60 phút trượt (suy luận, AWS không công bố). **Quy tắc:** mỗi bài mới cách bài trước ít nhất 15 phút, không quá 4 bài mỗi giờ; gặp hộp thoại thì chờ 10 phút rồi thử lại, đừng bấm liên tục. Sửa bài đã đăng (Show more → Edit) vẫn làm được trong lúc đang bị chặn: đã sửa phần 1–4 trong khoảng 14:47–15:05 mà không gặp hộp thoại này. Bấm Edit từ trang Preview sẽ tắt công tắc Markdown nhưng nội dung vẫn giữ nguyên; đừng bật lại Markdown trên bản đã lưu. Muốn thêm một mục vào bài đã đăng (2026-12-26): trong ô soạn (Slate), đặt con trỏ ở cuối rồi gửi `InputEvent('beforeinput', {inputType: 'insertFromPaste', dataTransfer})` có `text/html`; sự kiện `paste` thường thì bị bỏ qua. Nút "Show more" có hai bản trên trang, và hộp chia sẻ còn mở sau khi đăng sẽ che nó: tải lại trang trước. Trước khi đăng, Builder Center tự kiểm link hỏng, link độc hại, từ ngữ thô tục, tiêu đề và mô tả; nó chỉ gợi ý (không chặn) khi tiêu đề dài quá 60 ký tự.
    - Ghi URL vào `evidence/blog/`, `evidence/index.md`, `content/index.md`, `progress.md` và `feature_list.json`. Chạy `./init.sh` rồi commit.

# Liên quan
[ai-voice](../gotchas/ai-voice.md) · [publish-checklist](../../docs/plans/publish-checklist.md) · [x-publish](x-publish.md) · [distribution](distribution.md) · [aws-emulator](../domain/aws-emulator.md)
