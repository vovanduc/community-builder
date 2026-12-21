---
type: gotcha
title: Giọng văn lộ dấu AI trong bài đăng
description: Luật biên tập để bài EN và VI không đọc như máy viết, rút từ ba repo humanize, kèm hai máy quét chạy trước khi đăng.
tags: [gotcha, writing, content, publish, ai-voice]
timestamp: 2026-12-21T00:00:00Z
when: trước khi đăng bất kỳ bài nào do agent viết hoặc sửa (DEV.to, Viblo, X, Builder Center)
---
# Cạm bẫy
Anh Đức yêu cầu ngày 2026-12-21: bài đăng phải hạn chế tối đa dấu hiệu "AI viết". Nháp do agent viết thường lặp cùng một nhóm dấu hiệu, và model viết nháp tự kiểm thì hay bỏ sót, vì nó coi bản của mình là sạch. Vì vậy phải có một lượt biên tập riêng sau lượt soát dữ kiện, kèm máy quét đếm được.

# Luật cho bản tiếng Anh
Nguồn: [harshaneel/humanize](https://github.com/harshaneel/humanize) (MIT, 9 "đòn bẩy" rút từ tài liệu nghiên cứu về phát hiện văn AI) và [blader/humanizer](https://github.com/blader/humanizer) (MIT, dựa trên trang "Signs of AI writing" của Wikipedia).
- **Dấu câu:** tối đa một gạch ngang dài (em dash) trên 300 từ. Không dùng dấu chấm phẩy. Chỉ dùng nháy thẳng, không dùng nháy cong.
- **Từ sáo:** bỏ delve, leverage, robust, seamless, comprehensive, crucial, landscape, furthermore, moreover, "let's dive in", "under the hood", "the real win"… Danh sách đầy đủ nằm trong `checks/ai_tells.py`.
- **Không đóng kịch:** không dùng "not just X, it's Y", câu một dòng chốt bài học ở cuối đoạn, câu dẫn trước khi vào ý ("Here's the thing"), bộ ba cho đủ nhịp, hay câu phản bác một ý chẳng ai nêu.
- **Nhịp câu:** độ dài câu phải chênh nhau rõ. Dưới một nửa số câu được nằm trong khoảng 10–20 từ. Có câu rất ngắn và có câu dài trên 25 từ.
- **Cụ thể thay cho chung chung:** mỗi đoạn có ít nhất một số đo, tên lệnh, thông báo lỗi hoặc mốc thời gian thật lấy từ log. Không bịa chi tiết để nghe "thật".
- **Giọng người làm:** ngôi thứ nhất ("I ran…", "on my Mac"), viết tắt kiểu "don't", "it's". Không mở bằng "In this article". Không kết bằng đoạn tóm tắt hay câu triết lý.
- **Bớt bullet:** viết văn xuôi khi các ý nối nhau. Hạn chế bullet có nhãn in đậm.

# Luật cho bản tiếng Việt
Nguồn: [cuongducle/viet-humanize](https://github.com/cuongducle/viet-humanize) (MIT, commit `f87e899`). Repo này cố ý **không dùng danh sách từ cấm** cho tiếng Việt. Nó xét từng câu theo ngữ cảnh.
- Giữ dữ kiện, điều kiện, mức chắc chắn. Không đổi "có thể" thành khẳng định.
- Không thêm lỗi, tiếng lóng, trợ từ hay từ láy để giả giọng người.
- Bỏ gạch ngang dài nối câu, dấu chấm phẩy (rất hiếm trong văn người Việt), đường kẻ ngang ngăn phần và mở câu lặp.
- Câu vòng vo và câu dịch máy từ tiếng Anh thì viết lại theo cách dev Việt nói. Thuật ngữ AWS giữ nguyên tiếng Anh.

# Cách kiểm trước khi đăng
1. Lưu bản trước khi biên tập, ví dụ `/tmp/<bai>-truoc.md`.
2. Bản EN: `python3 checks/ai_tells.py <file>`. Bản này phải hết `FAIL`.
3. Bản VI: `python3 /tmp/viet-humanize/scripts/vi_scan.py scan <file>`. Lần đầu cần clone repo: `git clone --depth 1 https://github.com/cuongducle/viet-humanize /tmp/viet-humanize`. Cờ P0 phải hết. Cờ P1 và P2 phải được đọc lại từng cái, vì cờ của máy quét không phải lệnh xóa.
4. Cả hai bản: `python3 /tmp/viet-humanize/scripts/vi_scan.py verify <truoc> <sau>`. Lệnh này so số liệu, URL, code và frontmatter, để chắc lượt biên tập không làm hỏng dữ kiện.

Điểm quét thấp không chứng minh bài hay hay bài đúng. Không công cụ nào bảo đảm qua được máy dò AI; cả ba repo đều ghi rõ như vậy.

# Liên quan
[Nguyên gốc & ghi nguồn](originality-attribution.md) · [Publish checklist](../../docs/plans/publish-checklist.md)
