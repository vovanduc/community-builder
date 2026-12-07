---
type: runbook
title: Gardening — lỗi lặp thành luật được kiểm
description: Mỗi lỗi agent đã lặp lại trở thành một luật ở mức cao nhất còn chạy được. Ba luật hiện có nằm trong ./init.sh.
tags: [runbook, gardening, agent, checks]
timestamp: 2026-12-07T00:00:00Z
---
# Gardening

Lỗi đã lặp thì không thêm một câu dặn. Biến nó thành luật ở mức cao nhất còn hiệu lực:

1. **Cấu trúc** — một nguồn sự thật, xóa bản sao chép tay.
2. **Schema / kiểu** — dạng dữ liệu không nhận giá trị sai.
3. **Check** trong `./init.sh` hoặc CI. Dòng lỗi chỉ đúng lệnh sửa.
4. **Văn xuôi** (CLAUDE.md, handoff) chỉ cho phán đoán không kiểm được bằng máy.

# Ba luật đang chạy

`./init.sh` in `BASELINE OK` khi cả ba đậu. Chạy riêng:

| Luật | PR | Lệnh |
|---|---|---|
| `evidence/blog/devto-stats.csv` là nguồn duy nhất cho số DEV.to. Bảng README và câu trong evidence được sinh từ CSV. | [#12](https://github.com/vovanduc/community-builder/pull/12) | `python3 checks/devto_stats_sync.py` — lệch thì `--write` |
| Email và số điện thoại ngoài allowlist thì fail. Allowlist chỉ hộp thư của tổ chức (`checks/contact-allowlist.txt`); freemail không được thêm. | [#13](https://github.com/vovanduc/community-builder/pull/13) | `python3 checks/no_personal_contact.py` |
| Số trong README và `evidence/index.md` phải là ô của CSV, hoặc cùng dòng phải link tới file evidence có ngày mà file đó chứa đúng số. Hàng ví dụ, placeholder `(url)`, và số viết bằng hậu tố k bị từ chối. | [#14](https://github.com/vovanduc/community-builder/pull/14) | `python3 checks/cited_figures.py` |

Check liên hệ chỉ in đường dẫn file và số lần khớp, không in giá trị khớp được.
