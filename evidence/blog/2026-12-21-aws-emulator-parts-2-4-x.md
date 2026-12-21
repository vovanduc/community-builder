# X — AWS Emulator phần 2, 3, 4 (@leebin89)

Phần 2, 3 và 4 của series AWS Emulator đã đăng trên X ngày 2026-12-21, khoảng 13:40–14:20 ICT. Anh Đức chọn "làm hết luôn" thay cho lịch tối 22/12 và 23/12 trong các file `posts.md`. Article đang ghim là Article phần 4. Phần 1 ghi riêng ở [2026-12-21-aws-emulator-part-1-x.md](2026-12-21-aws-emulator-part-1-x.md).

| Phần | Article | Post A (video 16:9) | Reply 1 (link) | Post tiếng Việt (quote) | Reply Viblo |
|---|---|---|---|---|---|
| 2 | [2134909376527995111](https://x.com/leebin89/article/2134909376527995111) | [2134910215955140789](https://x.com/leebin89/status/2134910215955140789) | [2134910268773904668](https://x.com/leebin89/status/2134910268773904668) | [2134910370649371057](https://x.com/leebin89/status/2134910370649371057) | [2134910419798245559](https://x.com/leebin89/status/2134910419798245559) |
| 3 | [2134911266204643653](https://x.com/leebin89/article/2134911266204643653) | [2134911397893165101](https://x.com/leebin89/status/2134911397893165101) | [2134911449923473571](https://x.com/leebin89/status/2134911449923473571) | [2134911552159703069](https://x.com/leebin89/status/2134911552159703069) | [2134911600998199786](https://x.com/leebin89/status/2134911600998199786) |
| 4 | [2134912242923774269](https://x.com/leebin89/article/2134912242923774269) | [2134912361668731224](https://x.com/leebin89/status/2134912361668731224) | [2134912414311420321](https://x.com/leebin89/status/2134912414311420321) | [2134912516597907700](https://x.com/leebin89/status/2134912516597907700) | [2134912565235040423](https://x.com/leebin89/status/2134912565235040423) |

## Kiểm chứng
- Nội dung Article đọc qua `https://api.fxtwitter.com/leebin89/status/<id>`. Số khối code đã lưu khớp `article.md` ở cả ba phần: phần 2 có 11/11, phần 3 có 10/10, phần 4 có 5/5. Mỗi Article có 3 media. Khối chữ cuối cùng khớp câu cuối của `article.md`. Không còn chữ nào bị X tự biến thành link (`deploy.sh`, `DEV.to`, `*.amazonaws.com`).
- Trang Post A của cả bốn phần đều có trình phát video. Trang cá nhân hiện nhãn "Pinned" trên Article phần 4.

## Sự cố khi đăng phần 2 (đã sửa)
- Hai lần đăng đầu ra Article bị cụt: X ngừng lưu bản nháp mà không báo lỗi khi nội dung có chuỗi `/etc/passwd`. Bản nháp thử đã xác nhận nguyên nhân này. Hai Article cụt (`2134903201153577254`, `2134906210847477867`) đã bị xoá. Câu chứa chuỗi đó trong `part-2/article.md` đã được viết lại.
- Lúc xoá reply chứa link tới Article cụt, script xoá nhầm Post A phần 2 đầu tiên (`2134903271248789829`). Post tiếng Việt quote lại nó và reply Viblo của post đó cũng đã bị xoá, rồi cả chuỗi phần 2 được đăng lại như trong bảng. Mọi ID đã xoá đều hiện "doesn't exist" khi mở lại.
- Quy tắc rút ra nằm ở [knowledge/runbooks/x-publish.md](../../knowledge/runbooks/x-publish.md), mục 6a–6d.

## Việc còn lại
- Post B (video 9:16) và Thread C của từng phần, theo lịch trong `content/x/2026-12-21-aws-emulator/part-*/posts.md`.
- Sau 48 giờ, ghi số liệu X Analytics.
