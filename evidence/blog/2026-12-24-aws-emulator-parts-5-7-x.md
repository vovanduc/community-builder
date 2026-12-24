# X — AWS Emulator phần 5, 6, 7 (@leebin89)

Phần 5, 6 và 7 của series AWS Emulator đã đăng trên X ngày 2026-12-24, khoảng 09:20–09:50 ICT. Anh Đức chọn "làm luôn" thay cho lịch bắt đầu 2027-01-05 trong các file `posts.md`. Article đang ghim là Article phần 7.

| Phần | Article | Post A (video 16:9) | Reply 1 (link) | Post tiếng Việt (quote) | Reply Viblo |
|---|---|---|---|---|---|
| 5 | [2135922420699762791](https://x.com/leebin89/article/2135922420699762791) | [2135930765208965533](https://x.com/leebin89/status/2135930765208965533) | [2135931345650212940](https://x.com/leebin89/status/2135931345650212940) | [2135931138346831998](https://x.com/leebin89/status/2135931138346831998) | [2135931187973755057](https://x.com/leebin89/status/2135931187973755057) |
| 6 | [2135932052520525993](https://x.com/leebin89/article/2135932052520525993) | [2135932165498212506](https://x.com/leebin89/status/2135932165498212506) | [2135932218774343802](https://x.com/leebin89/status/2135932218774343802) | [2135932321941631354](https://x.com/leebin89/status/2135932321941631354) | [2135932371908341982](https://x.com/leebin89/status/2135932371908341982) |
| 7 | [2135933140887912864](https://x.com/leebin89/article/2135933140887912864) | [2135933260454920686](https://x.com/leebin89/status/2135933260454920686) | [2135933313307263155](https://x.com/leebin89/status/2135933313307263155) | [2135933416084557942](https://x.com/leebin89/status/2135933416084557942) | [2135933465745051780](https://x.com/leebin89/status/2135933465745051780) |

## Kiểm chứng
- Nội dung Article đọc qua `https://api.fxtwitter.com/leebin89/status/<id>`. Số khối code và media máy chủ lưu khớp `article.md`: phần 5 có 8 code và 4 media, phần 6 có 8 code và 3 media, phần 7 có 7 code và 4 media. Khối chữ cuối khớp dòng cuối của `article.md` (link repo lab). Không còn chữ nào bị X tự biến thành link.
- Qua fxtwitter, ở cả ba phần: mọi post trả code 200, Post A có video, Reply 1 trả lời Post A và chứa link Article, post tiếng Việt quote đúng Post A, reply Viblo trả lời post tiếng Việt và chứa link `viblo.asia`.
- Trang cá nhân hiện nhãn "Pinned" trên Article phần 7. Lần thử Post A đầu tiên của phần 5 không đăng được và không để lại post trùng (đã kiểm trang cá nhân trước khi thử lại).

## Sự cố khi đăng (đã xử lý)
- **X giới hạn mỗi post 280 ký tự.** Nút Post bị khóa mà không báo lỗi; bộ đếm hiện `-61` cho Post A phần 5 (341 ký tự). Thanh bên của X hiện "Subscribe to Premium". Hôm 2026-12-21 phần 4 vẫn đăng được post 327 ký tự, nên có thể gói Premium đã hết hạn (chưa kiểm được). Article vẫn đăng được. Anh Đức chọn dùng bản rút gọn: Post A và post tiếng Việt của cả ba phần, cùng Reply 1 của phần 7, đều được viết lại dưới 280 ký tự mà giữ đúng dữ kiện. `posts.md` của từng phần đã ghi đúng nội dung đã đăng.
- **Chữ `DEV.to` bị X tính như một link (23 ký tự).** Reply 1 phần 5 vì vậy thành 291 ký tự và không đăng được ở lần đầu. Chèn ký tự nối vô hình U+2060 vào chữ đó (hàm `xSafe`) thì còn 277 và đăng được.
- **Tiêu đề Article phần 7 dài 112 ký tự**, vượt giới hạn 100 của X. Tiêu đề trên X đổi thành "61 Kinesis records, two replays, still one event: locked evidence and human review on AWS Emulator" (98 ký tự); bản DEV.to giữ tiêu đề cũ.
- Thông báo của X sau khi đăng thường không có link tới post, nên script lấy link bằng cách tìm post trên trang cá nhân theo đoạn chữ đầu. Các cách xử lý trên đã đưa vào `tools/x-media/omp-x-helpers.js` và [x-publish](../../knowledge/runbooks/x-publish.md) mục 6e.

## Việc còn lại
- Post B (video 9:16) và Thread C của từng phần, theo lịch trong `content/x/2026-12-21-aws-emulator/part-*/posts.md`. Anh Đức xác nhận gói Premium đã hết hạn. 14 post còn chờ của phần 4–7 đã được rút gọn cùng ngày; cả 55 post còn chờ đều dưới 280 ký tự theo `xLen`.
- Sau 48 giờ, ghi số liệu X Analytics.
