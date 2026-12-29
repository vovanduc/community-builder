---
type: runbook
title: Tìm bài kỹ thuật trên X và Reddit bằng Treg
description: Dùng Treg miễn phí để tìm thảo luận công khai, lọc kết quả và lưu nguồn cho ý tưởng bài viết.
tags: [research, treg, x, reddit, threads, content]
timestamp: 2026-12-29T00:00:00Z
when:
  - "Đang tìm ý bài kỹ thuật và muốn biết dev trên X hay Reddit đang bàn gì"
  - "Tìm một cụm kỹ thuật trên Threads không có kết quả hoặc kết quả X quá nhiễu"
---
# Tìm bài kỹ thuật bằng Treg

Dùng **Reddit** để tìm câu hỏi và thảo luận có chiều sâu. Dùng **X** để tìm bài mới và thông báo. Chỉ thêm **Threads** khi cần thảo luận rộng hơn: lần quét đầu tiên không có kết quả cho năm cụm kỹ thuật, nhưng `firebase` có 20 bài ([bằng chứng](../../evidence/blog/2026-12-29-treg-google-research.md)). Dùng trang chính thức để kiểm tính năng và điều kiện sử dụng, không dùng bài mạng xã hội làm nguồn duy nhất.

## Gọi miễn phí

Trên máy đã cài Treg, chạy `~/.local/bin/treg whoami` để kiểm phiên đăng nhập. Nếu chưa đăng nhập, chạy `~/.local/bin/treg login` và để chủ tài khoản xác nhận trên trình duyệt. Nếu chưa có Treg, xem [hướng dẫn của nhà cung cấp](https://treg.to/llms.txt). Không chép token vào chat, repo hoặc câu lệnh lưu lại. Nếu token từng được gửi qua chat, thu hồi nó trong Treg rồi đăng nhập lại. Chỉ gửi từ khóa công khai, không gửi thông tin khách hàng hay nội bộ.

```sh
~/.local/bin/treg --json call treg.x.search.posts:free --method POST --data '{"q":"firestore realtime"}'
~/.local/bin/treg --json call treg.reddit.search.posts:free --method POST --data '{"q":"firestore realtime"}'
~/.local/bin/treg --json call scrapecreators.v1-threads-search:free --query query=firebase
```

1. Giữ `:free` trên mọi lượt gọi. Không bỏ đuôi đó khi hết hạn mức. [Treg Free Social](https://treg.to/free/social-media-api) ghi 200 lượt/ngày, 50 lượt/giờ và 6.000 lượt/tháng dùng chung cho nhóm mạng xã hội tại thời điểm kiểm.
2. Gọi tuần tự. Nếu Treg báo `429` vì nhiều lượt chạy cùng lúc, đợi theo thông báo rồi gọi lại tuần tự. Lần quét đầu báo đợi 5 giây ([bằng chứng](../../evidence/blog/2026-12-29-treg-google-research.md)).
3. Kiểm `_treg.http_status` và `_treg.charged_micro` trước khi dùng dữ liệu. X và Reddit để bài trong `.result.output.posts`; Threads dùng `.result.posts`. Mẫu lệnh và trường tính phí: [hướng dẫn Treg](https://treg.to/skill.md).
4. Lọc trùng theo URL, bỏ quảng cáo và bài không liên quan. Lọc ngày đăng sau khi nhận kết quả. Với Reddit, mở bài và bình luận nếu API chỉ trả tiêu đề. Ghi link, ngày và tín hiệu tương tác tách theo kênh.
5. Tách tin ra mắt khỏi bài tự làm. Điểm của một tin ra mắt không cho biết độc giả có quan tâm đến bài thực hành hay không. Lưu nguồn và góc riêng theo [Content Intake](content-intake.md).
