# Blog — embedding Bedrock thật trong sandbox AWS miễn phí (Builder Center, DEV.to, Viblo, X)

Bài "Real Bedrock embeddings in a free AWS workshop sandbox" đã đăng ngày 2026-12-26 trên cả bốn kênh, sau khi anh Đức duyệt ("duyệt, đăng làm tiếp nào"). Builder Center là bản gốc; bài đứng riêng, không nằm trong series "AWS Emulator hands-on".

| Kênh | Link công khai | Ghi chú |
|---|---|---|
| AWS Builder Center (EN, bản gốc) | [builder.aws.com](https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox) | tags `amazon-bedrock, amazon-s3-vectors, vector-search, generative-ai, python` |
| DEV.to (EN) | [dev.to](https://dev.to/vovanduc/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox-21db) | id `5374530`, `canonical_url` trỏ về Builder Center, tags `aws, ai, python, machinelearning` |
| Viblo (VI) | [viblo.asia](https://viblo.asia/p/lay-embedding-bedrock-that-bang-sandbox-aws-mien-phi-cua-workshop-13VM9z9QVY7) | id `13VM9z9QVY7`, tags `aws, bedrock, ai, python` |
| X Article (ghim) | [x.com](https://x.com/leebin89/article/2136727393549025301) | `2136727393549025301` |

Chuỗi post trên X (@leebin89):
- Post A, video 16:9: [2136727520628318378](https://x.com/leebin89/status/2136727520628318378); reply link: [2136727578119692647](https://x.com/leebin89/status/2136727578119692647).
- Post tiếng Việt quote Post A: [2136727680653627561](https://x.com/leebin89/status/2136727680653627561); reply link Viblo: [2136727733480911185](https://x.com/leebin89/status/2136727733480911185).
- Post B, video 9:16: [2136727888993071227](https://x.com/leebin89/status/2136727888993071227); reply link Article: [2136728016592281701](https://x.com/leebin89/status/2136728016592281701).
- Thread C (C1–C5): [2136728143830614172](https://x.com/leebin89/status/2136728143830614172), [2136728273136840880](https://x.com/leebin89/status/2136728273136840880), [2136728402086474085](https://x.com/leebin89/status/2136728402086474085), [2136728537759674456](https://x.com/leebin89/status/2136728537759674456), [2136728668219342860](https://x.com/leebin89/status/2136728668219342860).

## Kiểm chứng
- Repo lab đã push commit `7df6743` trước khi đăng; `gitleaks git .` và `gitleaks dir .` báo `no leaks found`; ba ảnh của bài tải được từ GitHub (HTTP 200).
- Builder Center: HTTP 200, canonical trỏ về chính nó, 4 ảnh tải được, 5 khối code, 2 bảng. Mục "This post on other sites" được thêm bằng Edit sau khi đăng, và trang công khai có đủ 3 link.
- DEV.to: HTTP 200, 2 khối mermaid, `rel="canonical"` trỏ về Builder Center.
- Viblo: API trả `status: public`, 9.274 ký tự, 3 ảnh.
- X Article: `api.fxtwitter.com` trả 200, 4 MEDIA và 5 MARKDOWN, câu cuối đúng. 11 post trả 200, reply nối đúng post cha, quote đúng Post A. Mọi post ≤ 280 ký tự (`xLen`).
- Video 37,2 giây không có cảnh terminal: không có bản quay terminal của lần chạy, và sandbox đã hết hạn nên không quay lại được. Thay bằng bảng so sản phẩm xếp đầu của hai model, số lấy từ `bge-vs-titan-run3.txt`.

## Phục vụ
AWS Community Builders: bài có Bedrock thật (AI Engineering), code public và bằng chứng chạy thật, đăng trên kênh chính chủ của AWS.

## Nguồn
Log và điều khoản: [evidence/aws-sandbox/2026-12-25/](../aws-sandbox/2026-12-25/log.md) · Nháp: [EN](../../content/drafts/2026-12-26-aws-sandbox-bedrock-embeddings-en.md), [VI](../../content/drafts/2026-12-26-aws-sandbox-bedrock-embeddings-vi.md) · Bản Viblo: [content/viblo/](../../content/viblo/2026-12-26-aws-sandbox-bedrock-embeddings.md) · Gói X: [posts.md](../../content/x/2026-12-26-aws-sandbox/posts.md)
