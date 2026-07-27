# Demo "Bảng Làng" — đàn trâu phấn trắng (prep cho F007 AI Riser 2026)

> Ghi lại các tính năng user đã yêu cầu qua 3 vòng build nhanh (2026-07-27), làm mốc lên ý tưởng tiếp.
> Demo chạy được: mở file HTML trong browser (cần internet cho CDN) hoặc `python3 -m http.server -d demos/bang-lang`.

## Bối cảnh
Remix teamLab "A Blackboard where Little People Live" (xem `content/intake/2026-07-18-teamlab-blackboard-little-people.md`) — skin làng quê VN, trâu thay người tí hon. Câu hỏi mở đầu: PixiJS hay Three.js? → Kết luận: **chuyển động nằm ở lớp sim (state machine + vị trí), renderer nào cũng vẽ được**; sim viết tách khỏi renderer thì đổi renderer không đụng logic.

## Tính năng user yêu cầu (theo thứ tự)
1. **Build nhanh PixiJS để review** — 1 màn hình, trâu xuất hiện từ trái, ramp 10 → 50 con.
2. **Đụng mép màn quay đầu** (đúng bản gốc teamLab): trâu sống trong khung, không đi xuyên ra ngoài.
3. **Random con lười**: ~25% đàn đứng gặm 8–18s (thường 1.5–4s); ngủ dậy 30% đổi hướng.
4. **1 mặt phẳng duy nhất** (side-view như teamLab, không phải nhiều hàng depth) — để sau này vẽ vạch/cầu thang thành địa hình được.
5. **Không che nhau — chồng tầng** (theo ảnh chụp bản gốc): 1 vị trí chỉ 1 con mỗi tầng, con tới sau trèo lên tầng trống thấp nhất, hết kẹt tụt xuống. Tối đa 4 tầng.
6. **Tương tác chuột = cảm ứng teamLab**: click mây → mưa 5s → cỏ mọc chỗ mưa rơi (chuỗi nhân-quả mây→mưa→cỏ).
7. **Giữ lại bản v1 nông trại** — user thấy nhiều hàng depth "thực tế hơn, như trong nông trại; ngoài đời trâu không trèo lên nhau" → giữ làm hướng ý tưởng riêng.
8. **Bản Three.js để so sánh** với PixiJS.

## 3 bản demo
| File | Mô tả |
|---|---|
| `demos/bang-lang/v1-nong-trai-pixi.html` | Nông trại: nhiều hàng depth (gần to xa nhỏ), trâu đi 1 chiều trái→phải rồi respawn. Tính năng 1–3. **User thích hướng "thực tế" này.** |
| `demos/bang-lang/v2-teamlab-pixi.html` | TeamLab-style: 1 mặt phẳng, bật mép, chồng tầng, click mây → mưa → cỏ. Tính năng 1–6. |
| `demos/bang-lang/v3-teamlab-three.html` | Cùng sim với v2, render bằng Three.js (ortho camera + LineSegments) để so sánh. |

## Kỹ thuật chung (cả 3 bản)
- Thẩm mỹ bảng đen: nét phấn trắng `#f0ead8` trên nền `#182420`, jitter ±0.9px redraw ~11fps (chalk boil — cảm giác vẽ tay).
- Trâu = line-art vẽ code (thân ellipse, bướu vai, sừng lưỡi liềm, 4 chân lệch pha, đuôi ve vẩy, đầu cúi khi gặm) — không asset ảnh.
- Behavior state machine: `walk` ↔ `graze`. Sim thuần (x, dir, state, level) tách khỏi vẽ.
- 50 con @ 60fps thoải mái. Stack resolve O(n²)/frame — lên trăm con mới cần spatial grid.

## So sánh PixiJS vs Three.js (kết quả thực nghiệm)
- **PixiJS thắng cho thể loại này**: có Graphics API vẽ nét trực tiếp (`quadraticCurveTo`, `ellipse`, stroke width/cap tùy ý). Code vẽ ngắn, nét phấn dày 2.4px đúng chất bảng đen.
- **Three.js làm được nhưng gượng**: phải tự sample đường cong thành đoạn thẳng, tự quản BufferGeometry; `LineBasicMaterial` bị giới hạn WebGL **1px** — nét mảnh, mất chất phấn (muốn nét dày phải dùng Line2/fat-lines addon). Chỉ đáng nếu sau này muốn look 3D/2.5D.
- Sim giống hệt nhau chạy trên cả 2 → xác nhận kiến trúc "core sim tách renderer" trong intake là đúng.

## Gotcha đã gặp (đáng nhớ)
- Trâu gặm cỏ khi chưa vào màn, dậy đổi hướng → đi trái vô tận. Fix: bounce mép trái vô điều kiện (`x < EDGE → dir = 1`).
- `window.innerWidth = 0` khi tab ẩn → sim hỏng (Three.js). Fix: giữ size nonzero cuối cùng. Pixi không dính vì đọc `app.screen`.
- Tab ẩn → rAF pause → verify demo phải bơm tick thủ công (`window.__step(n)` / `app.ticker.update(t)`), không tin mắt được.

## Hướng ý tưởng tiếp (chưa làm)
- v1 nông trại: user muốn phát triển hướng "thực tế" — chờ user lên ý tưởng.
- Chuỗi nhân-quả sâu hơn: mưa → cỏ → trâu kéo tới ăn → cỏ biến mất.
- Vẽ nét thành địa hình (matter.js) — cần bản 1 mặt phẳng (v2).
- Tích hợp Gemini (vẽ-gì-cũng-sống, NPC personality, lệnh tiếng Việt) — xem intake + slice AI Riser.
