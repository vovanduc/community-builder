---
type: decision
title: 0005 — X là kênh xuất bản chính
status: accepted
date: 2026-10-24
supersedes: một phần runbooks/distribution.md (vai trò của X: từ kênh amplify thành kênh chính)
---
# Bối cảnh
User mua The X Subscription – Premium (2026-10-22). Gói này có đủ quyền lợi X Premium+: Articles, video dài, ưu tiên reply cao nhất, X Pro, Grok Bot. User quyết định (2026-10-24): X là nơi đăng bài chính vì lan tỏa mạnh hơn.

# Quyết định
- Mỗi bài trong series ra **trên X trước**: X Article + video native + thread.
- **DEV.to (EN) và Viblo (VI) vẫn đăng bản đầy đủ** và vẫn là canonical cho bằng chứng hồ sơ:
  - Người chưa đăng nhập X bị giới hạn khi đọc, nên link X kém bền làm bằng chứng.
  - Articles không render mermaid (sơ đồ phải là ảnh) và không có canonical URL, nên bản kỹ thuật đầy đủ vẫn cần một nơi khác.
  - AWS CB/Cloudflare đánh giá bằng link public; bài blog dễ kiểm hơn post mạng xã hội. [INFERENCE]
- Link ngoài để ở reply đầu tiên, không đặt trong post chính. [INFERENCE: thuật toán tối ưu thời gian ở lại trên X]

# Hệ quả
- Playbook vận hành: [x-playbook](../runbooks/x-playbook.md).
- Gói nội dung mỗi bài nằm trong `content/x/<date>-<slug>/`: article.md/html, posts.md, video 16:9 + 9:16, ảnh bìa, ảnh code.
- Bước 5 của runbook distribution chuyển từ "amplify" thành "xuất bản chính trên X".
