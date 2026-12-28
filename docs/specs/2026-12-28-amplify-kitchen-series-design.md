# Series "Building along with a hackathon I can't enter" — design

**Trạng thái:** anh Đức duyệt hướng ngày 2026-12-28 («ok»): một app xuyên suốt, 7 bài, bài 1 giới thiệu hackathon. Thuộc F004 (bài thực hành AWS trước đợt nộp AWS Community Builders).

## Mục đích
Người đọc học Amplify Gen 3 qua một app thật bị làm hỏng rồi đo, không phải một bài hướng dẫn nữa. Anh Đức có thêm bài AWS có code public, và có lý do tự nhiên để viết về hackathon đang được chú ý.

## App
Màn hình bếp cho quán nhỏ: nhân viên nhập món, bếp thấy đơn và đánh dấu xong, mỗi quán chỉ thấy đơn của mình. Nối tiếp app Orders của series AWS Emulator.

## Các bài
| # | Bài | Câu hỏi bài trả lời | Cần tài khoản AWS |
|---|---|---|---|
| 1 | Giới thiệu hackathon | Thi gì, chấm thế nào, kiểm gì trước khi làm, vì sao vẫn làm khi không được thi | Không |
| 2 | Dựng app trên máy | Từ thư mục trống tới app có đăng nhập mất bao lâu, cài những gì | Không |
| 3 | Quán A đọc được đơn quán B? | Mỗi lỗi phân quyền trông thế nào từ phía app | Không |
| 4 | Màn hình bếp không có WebSocket | Hỏi lại định kỳ tốn bao nhiêu, trễ bao nhiêu, so với API Gateway WebSocket trên emulator | Không |
| 5 | Agent có và không có skill Amplify | Cùng đề bài, mỗi bên mắc lỗi gì | Không |
| 6 | Lên mạng với 0 USD | Deploy, giới hạn gói Basic, quay lui | Có |
| 7 | Thêm AI và tự chấm | Bedrock tóm tắt đơn; chấm app theo 4 tiêu chí cuộc thi | Có |

Không có tài khoản AWS thì series dừng trọn ở bài 5. Bài 4 thay bài WebSocket đang chờ.

## Luật riêng của series
- Không nêu tên nước. Dùng: "The rules exclude people living in some countries, and I live in one of them."
- Không bấm Join, không gắn tag hạng mục (`#workplace-efficiency`…), không đăng vào mục Projects, không gọi app là bài dự thi.
- Mỗi bài đứng riêng được: người vào giữa series vẫn hiểu.
- Code ở repo public mới, giấy phép MIT. Tạo khi làm bài 2.
- Theo đủ [article-pipeline](../../knowledge/runbooks/article-pipeline.md); anh Đức duyệt từng bài trước khi đăng.

## Bằng chứng khả thi (2026-12-28)
Log và script: [evidence/amplify-gen3/2026-12-28/](../../evidence/amplify-gen3/2026-12-28/README.md). AWS CLI 2.44.8, không có credentials AWS trên máy. Backend chạy trong Docker, đăng ký và đăng nhập được, và năm trạng thái phân quyền tái hiện được với hai quán.

## Phương án đã cân nhắc
- **Mỗi bài một lab rời:** dễ dừng, nhưng rời rạc và dễ trùng các bài "app ghi chú" đã có trên Builder Center.
- **Nhật ký, điểm qua bài dự thi:** nhanh nhưng ít kỹ thuật.

## Để người làm quyết
Tên repo, schema, giao diện, chu kỳ hỏi lại trong bài 4, đề bài cho agent trong bài 5.

## Chưa kiểm
- Request vào Data API có tính vào mức 1 triệu CDN request của gói Basic không (cần cho bài 4 và 6).
- Màn hình hỏi liên tục có giữ backend thức và ăn hết 100 BCU-giờ mỗi tháng không (cần cho bài 4 và 6).
