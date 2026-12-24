# Blog — series AWS Emulator, phần 8 (nháp DEV.to, chờ duyệt)

Phần 8 "6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator" đã có nháp trên DEV.to ngày 2026-12-24, **chưa đăng**: id `5355064`, `published: false`, series "AWS Emulator hands-on", tags `aws, serverless, python, testing`. Anh Đức duyệt preview rồi mới `PUT published: true`.

## Kiểm chứng
- Lab ở repo public [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs) commit `84108f5`, thư mục `08-payment-webhook/`. CI run `51519940977` xanh (bước `07-evidence-pipeline` và `08-payment-webhook` đều success).
- Bốn lần chạy trên emulator mới (1.0.1344) cho cùng bảng: naive cộng 3/9 điểm và 10 message vào DLQ, fixed 9/9 và 1; cuộc đua có điểm dừng: naive 20 điểm, fixed 10. Lần của người dựng lab: `20 passed in 242.32s`; lần chạy lại độc lập: `20 passed in 244.18s`; hai lần `scenarios.sh` sau đó (một lần quay clip, một lần sau khi sửa `scenarios.py`) cho cùng số.
- Reviewer GPT-6.1 Sol soát dữ kiện: mọi con số trong bản EN, VI và README khớp log; mọi URL docs AWS nói đúng điều bài trích; link phần 1–7 đúng. Ba điểm đã sửa: thứ tự lệnh trong README, câu "same work", và câu 5xx khi `SendMessage` lỗi (nay dẫn docs 502 và ghi rõ chưa chạy thử).
- EN: `checks/ai_tells.py` → OK (1291 từ). VI: `vi_scan.py` 2/100, chỉ cờ P2 cho hai dòng `---` của frontmatter.
- 17 link trong bài trả HTTP 200. gitleaks (`git` và `dir`) trên repo lab: no leaks found.
- Clip `docs/media/08-payment-webhook.{gif,mp4}` dài 34,76 giây; đoạn chờ giao lại của batch được cắt, chú thích ghi rõ.

## Nguồn
Log: [evidence/aws-emulator/2026-12-24/lab-08/](../aws-emulator/2026-12-24/lab-08/) · Spike: [evidence/aws-emulator/2026-12-24/spike/](../aws-emulator/2026-12-24/spike/README.md) · Nháp: [EN](../../content/drafts/2026-12-24-aws-emulator-bai-8-en.md), [VI](../../content/drafts/2026-12-24-aws-emulator-bai-8-vi.md) · Spec: [docs/specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md](../../docs/specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md) · Plan: [docs/plans/2026-12-24-aws-emulator-lab-8-payment-webhook.md](../../docs/plans/2026-12-24-aws-emulator-lab-8-payment-webhook.md)

## Còn lại
Sau khi anh duyệt và đăng DEV.to: điền `source_en` bản VI, đăng Viblo (sơ đồ dùng PNG `docs/diagrams/08-architecture.png`, `08-race-sequence.png`), gói X (Article ảnh bìa 5:2, video 16:9 và 9:16), AWS Builder Center.
