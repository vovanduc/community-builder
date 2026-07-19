---
type: intake-analysis
title: teamLab — A Blackboard where Little People Live (phân tích để clone/remix cho AI Riser 2026)
source_url: https://www.team-lab.com/en/blackboard/
source_author: teamLab (art collective)
source_type: docs
date_analyzed: 2026-07-18
spine_fit: 4
verdict: remix
tags: [game, agent-simulation, gemini, ai-riser-2026, canvas, cloud-run, F007]
---

# 1. Tóm tắt cốt lõi (ngắn — KHÔNG chép nguyên văn)

- **Bản chất:** KHÔNG phải game có mục tiêu thắng/thua — là **sandbox sinh thái với agent tự trị** ("little people" sống trên bảng đen, tự đi lại, không để ý người xem). Người chơi can thiệp vào thế giới thay vì điều khiển nhân vật.
- **Core loop tương tác** (3 kênh):
  1. **Vẽ** — nét phấn tự do trở thành địa hình/đường đi: người tí hon leo núi vừa vẽ, chim đậu lên dây; nét vẽ cũng là vật cản.
  2. **Chạm** — chạm mây → mưa → mọc cỏ ba lá/dâu (chuỗi nhân-quả nông nghiệp); chạm mặt trời → sáng, nhân vật phát sáng; sao vỡ → hạt giống.
  3. **Vật thể từ bong bóng** — chọc bong bóng rơi ra thang, lửa (nhân vật bỏ chạy), nấm (làm trampoline), bò (va chạm ngẫu nhiên).
- **Hành vi agent:** leo dốc, ăn cây, nhảy, né lửa, quay tròn khi tắm nắng — mô phỏng vật lý (trọng lực, va chạm) + hành vi tự nhiên (behavior state machine).
- **Công nghệ bản gốc:** projection mapping (Epson) + cảm biến chạm/chuyển động + physics engine real-time + agent AI; nhiều người chơi cùng lúc trên 1 canvas chung; lắp đặt thương mại tại các MUJI (Stockholm, One Bangkok, LECT, Parfum Nagoya, SUVLAND Chiba…) từ 2019.
- **Triết lý thiết kế:** "hành động của bạn tạo ra thế giới" — đồng sáng tạo, không có fail state, kể chuyện phát sinh (emergent), tương tác bằng cơ thể ở kích thước thật.

# 2. Điểm thật sự mới / đáng giá

- Công thức **agent tự trị + đầu vào sáng tạo của người dùng (vẽ) + chuỗi nhân-quả sinh thái** tạo cảm giác "thế giới sống" mà không cần content scripted — rất hợp thời đại LLM: Gemini có thể thay phần "hiểu nét vẽ" và "tính cách/kể chuyện" vốn phải hand-code.
- Thẩm mỹ bảng đen (line-art phấn trắng trên nền tối) là lợi thế kỹ thuật: **đồ họa rẻ mà vẫn đẹp**, hợp scope 1 tháng.

# 3. Độ hợp xương sống & tính học được

- Hợp trục "sản phẩm AI lên production": bản web = real-time canvas app + Gemini API + **deploy Cloud Run** (đúng yêu cầu AI Riser), có user thật đo được. Spine_fit 4/5 (trừ 1 vì là consumer game, không phải AI-infra content thuần).
- Làm lại hands-on được: HTML5 canvas (PixiJS/Phaser) + physics 2D (matter.js/planck) + behavior tree cho agent + Gemini API (vision cho nét vẽ, text cho tính cách/sự kiện). Không cần phần cứng — projector/camera là giai đoạn sau (đam mê dài hạn, demo offline tại GDG event).

# 4. Góc "biến tấu thành của bạn"

- [x] Bối cảnh **Việt Nam**: skin làng quê VN (con trâu thay bò, nón lá, ruộng bậc thang, chợ quê, múa lân) — vừa khác biệt bản gốc, vừa ăn điểm "impact/local" của giám khảo.
- [x] **Tích hợp AI**: Gemini multimodal nhận diện nét vẽ (vẽ gì cũng thành vật thể sống — mechanic của Sketch Town nhưng bằng LLM thay vì hand-code); Gemini sinh tính cách + thoại cho người tí hon; ra lệnh bằng tiếng Việt ("làm mưa đi").
- [x] Đào **sâu hơn**: đo chi phí/độ trễ Gemini cho game event real-time (dùng AI cho *sự kiện*, không cho *per-frame*) — chính là content production-lens cho blog.

# 5. Ranh giới nguyên gốc (bắt buộc)

- teamLab là tác phẩm nghệ thuật có bản quyền: **KHÔNG** dùng tên "Little People", không sao chép asset/art style nhận diện, không tự nhận liên quan teamLab.
- Đóng góp GỐC: chủ đề làng quê Việt Nam + cơ chế AI-native (vẽ-gì-cũng-sống bằng Gemini vision, nhân vật có tính cách LLM, lệnh tiếng Việt) + bản web công khai ai cũng chơi được (bản gốc chỉ có tại chỗ lắp đặt).
- Ghi công: giới thiệu là "lấy cảm hứng từ dòng tác phẩm Little People của teamLab" + link nguồn khi viết bài/post.

# 6. Verdict & hành động tiếp

- Verdict: **remix** — không clone y nguyên; xây sandbox "bảng làng" AI-native lấy cảm hứng từ cơ chế gốc.
- Hành động: chạy phiên brainstorming chốt spec (scope 1 tháng cho F007 AI Riser: đăng ký → kickoff 01/08 → build tuần 1–2 → user thật tuần 3–4 → nộp form trước 30/08). Idea vào ../index.md: [ ] — chờ chốt spec sau brainstorming.
- Chờ bổ sung: bản tổng hợp ChatGPT của user (link /c/ riêng tư bị 403 — cần link /share/).
