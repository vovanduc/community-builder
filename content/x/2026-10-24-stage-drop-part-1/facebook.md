---
channel: Facebook cá nhân (Võ Văn Đức)
status: draft — user tự đăng (Facebook cá nhân không có API đăng bài: Meta bỏ publish_actions từ 2018)
assets: video-16x9.mp4, video-9x16.mp4
---

# Đăng bài #1 (stage-drop) lên Facebook cá nhân

## Cách đăng (khoảng 5 phút)
1. Vào facebook.com → ô **"Bạn đang nghĩ gì?"** → **Ảnh/video** → chọn `video-16x9.mp4`. Upload thẳng file video, đừng dán link YouTube/X: video upload trực tiếp tự phát trên feed.
2. Dán **nội dung bài** bên dưới vào ô chữ.
3. Đối tượng: **Công khai** (biểu tượng quả địa cầu).
4. Bấm **Đăng**. Sau đó **bình luận đầu tiên** vào chính bài của mình bằng đoạn "Bình luận 1" (chứa link).
   Lý do để link ở bình luận: [INFERENCE] bài có link ngoài thường được Facebook phân phối ít hơn; Meta không công bố quy tắc này.
5. (Tùy chọn, sau 1–2 ngày) **Reels**: tạo Reel mới, chọn `video-9x16.mp4`, chú thích ngắn ở mục "Reels" bên dưới. Reels cho phép người chưa kết bạn cũng thấy bài.
6. (Tùy chọn) Chia sẻ vào 1–2 group dev Việt mà bạn đã tham gia và group cho phép chia sẻ bài kỹ thuật. Đọc luật group trước; mỗi group viết một câu mở đầu riêng, đừng đăng giống hệt nhau hàng loạt.

## Nội dung bài

```
Kéo thả 1 file zip → có ngay link web chạy thật. Không cần tạo tài khoản. Không "nhận" trong 60 phút thì site tự biến mất.

Đó là Cloudflare Drop. Mình mổ xẻ nó rồi tự dựng lại bản open source tên stage-drop, chạy trên Cloudflare Workers + R2 + KV (video demo 40 giây ở trên, quay từ lab thật).

3 quyết định thiết kế đáng nói:
1️⃣ Link "nhận site" chỉ dùng được 1 lần. Server chỉ lưu mã băm SHA-256 của token, bấm lần 2 là bị từ chối.
2️⃣ Hết hạn là cả một vòng đời, không chỉ một bộ đếm giờ: quá 60 phút trả 410 Gone, cron 5 phút/lần dọn file + metadata.
3️⃣ Chặn lạm dụng ở mức tối thiểu và nói rõ giới hạn: tối đa 10 MB, 500 file, chặn zip-slip, giới hạn theo IP. Chưa có quét mã độc hay chống phishing, vì đó là việc của sản phẩm thật chứ không phải bản clone.

Đây là phần 1/4 của series "đưa sản phẩm lên production trên cloud": phần 2 đi sâu Workers, phần 3 chạy y hệt trên AWS rồi so chi phí/độ trễ, phần 4 làm cho AI agent tự deploy được (llms.txt + MCP).

Link bài đầy đủ + mã nguồn ở bình luận 👇
```

## Bình luận 1

```
📖 Bài đầy đủ (tiếng Việt, Viblo): https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr
🌏 English (X Article): https://x.com/leebin89/article/2113839004202520780
💻 Mã nguồn (MIT): https://github.com/vovanduc/stage-drop
🧪 Thử ngay: https://lab.vovanduc.tech/stage-drop/
```

## Reels (chú thích ngắn)

```
Link "nhận site" dùng 1 lần, bấm lần 2 là bị từ chối 🔒 Mình tự dựng lại Cloudflare Drop bản open source. Link ở bình luận.
```

## Sau khi đăng
Gửi omp link bài Facebook để ghi vào `evidence/blog/2026-10-24-stage-drop-part-1-x-article.md`. Sau 48h ghi số lượt xem/tương tác.
