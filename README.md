# Community Builder Journey — Đưa sản phẩm AI lên production

> Repo tổng hợp **nội dung + lộ trình + bằng chứng** trên hành trình trở thành *Community Builder* của một developer/PO Việt Nam.
> Một xương sống kỹ thuật duy nhất — **đưa sản phẩm AI lên production trên cloud, build cloud-native, vận hành đáng tin cậy** — dùng chung cho mọi danh hiệu (AWS, Google, Microsoft và hơn thế).

**Định vị (một câu):** *"Người giúp dev Việt Nam đưa sản phẩm AI ra production — không chỉ demo."*
Danh hiệu là **hệ quả**, không phải mục tiêu.

---

## Repo này dùng để làm gì

1. **Lộ trình** rõ ràng, dễ → khó, AWS-first → mở rộng.
2. **Content engine** dùng chung: một nội dung → 3 lớp (blog + repo demo + talk/clip) → tái sử dụng cho mọi danh hiệu.
3. **Kho bằng chứng (evidence)** tập trung: mọi bài viết, demo, talk, đóng góp OSS, Q&A, mentoring đều có nơi lưu + liên kết, để khi nộp đơn chỉ việc gom.
4. **Lịch mở đơn** của các chương trình có nộp hồ sơ; ghi chú riêng cho các chương trình chỉ-được-mời/đề-cử.
5. **Lớp tri thức OKF** (Open Knowledge Format của Google Cloud) — tri thức lâu bền về từng chương trình, quyết định chiến lược, quy trình.

## Cấu trúc

```
community-builder-journey/
├── README.md                     # bạn đang đọc
├── roadmap/
│   ├── roadmap.md                # lộ trình đầy đủ (AWS-first · 90 ngày · dễ→khó)
│   └── application-calendar.md   # lịch mở đơn + ghi chú chương trình được mời
├── tracker/
│   └── Community_Builder_Tracker.xlsx   # bảng theo dõi (mở bằng Excel/Sheets)
├── content/                      # "content engine" — bài viết & bản nháp
│   ├── index.md
│   └── _template.md              # mẫu bài: blog → repo demo → talk
├── evidence/                     # KHO BẰNG CHỨNG (link + mô tả tác động)
│   ├── index.md                  # catalog tổng
│   ├── blog/  talks/  demos/  open-source/  community/
├── knowledge/                    # OKF bundle (Open Knowledge Format)
│   ├── index.md   log.md
│   ├── domain/  decisions/  runbooks/  gotchas/
└── agents/community-guide/       # Agent SDK — bản code của Content Ops (không đăng bài)
```

## Bắt đầu từ đâu

1. Đọc `roadmap/roadmap.md` → nắm lộ trình & kế hoạch 90 ngày.
2. Xem `roadmap/application-calendar.md` → vào waitlist/đánh dấu lịch mở đơn.
3. Mở `tracker/Community_Builder_Tracker.xlsx` → bắt đầu log đóng góp.
4. Mỗi bài viết mới: copy `content/_template.md`, và lưu link vào `evidence/`.

## Đẩy lên GitHub

```bash
cd community-builder-journey
git init
git add .
git commit -m "chore: khởi tạo repo community builder journey (OKF)"
git branch -M main
git remote add origin git@github.com:<user>/community-builder-journey.git
git push -u origin main
```

> Cập nhật lần cuối: 2026-07-16. Mọi lịch mở đơn cần **kiểm tra lại trên trang chính thức** trước khi nộp (xem cột "Nguồn").
