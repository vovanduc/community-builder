---
title: "Lấy embedding Bedrock thật bằng sandbox AWS miễn phí của workshop"
date: 2026-12-26
status: published
lang: vi
platform: Viblo
source_en: "https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox"
tags: [aws, bedrock, ai, python]
code_rev: "f8b2ef4"
---

Ở [phần 4 của series AWS Emulator](https://viblo.asia/p/semantic-search-13-ms-khong-can-tai-khoan-aws-s3-vectors-tren-aws-emulator-va-thu-duy-nhat-no-khong-gia-duoc-la-bedrock-embeddings-kY4gDanqJAe), mình dựng tìm kiếm sản phẩm theo ngữ nghĩa ngay trên laptop và kẹt đúng một lệnh gọi. Emulator không biến được văn bản thành vector:

```text
ModelErrorException - No model runs in this Amazon Bedrock Runtime emulator, so it serves no embedding inference for amazon.titan-embed-text-v2:0.
```

Lúc đó mình dùng một model nhỏ chạy local, và ghi rõ là chưa thử được nhánh Bedrock. Ngày 2026-12-25 mình đã thử. Tài khoản lấy từ một workshop của AWS, dùng được 8 giờ, không hỏi thẻ tín dụng. Nó gọi được Bedrock nhưng bị từ chối ở hầu hết những chỗ khác mà lab của mình cần. Vậy là đủ, vì mình chỉ thiếu một bước.

## Xin tài khoản tạm

Một số workshop trên [AWS Builder Center](https://builder.aws.com/build/workshops) có kèm sandbox. Hôm mình xem thì có 12 trên 214 workshop. [Trang FAQ](https://builder.aws.com/faq#workshops) (đọc ngày 2026-12-25) mô tả đây là "a free, pre-provisioned, time-limited AWS account" để làm bài workshop, viết code và thử nghiệm mà không cần tài khoản AWS cá nhân hay thẻ tín dụng, cũng không lo phát sinh chi phí.

Bạn bấm xin ở trang workshop, đồng ý điều khoản rồi vào sự kiện. Trang sự kiện có link "Get AWS CLI credentials" để lấy key tạm.

Có hai giới hạn cần tính trước. Mỗi tuần được một sandbox, lượt tính lại vào Chủ nhật. Hết 8 giờ thì tài khoản cùng mọi thứ bên trong bị xóa. Nếu bạn muốn học chính workshop đó thì làm nó trước, vì thử nghiệm kiểu này dùng chung lượt của tuần.

Mình chọn workshop "AWS Quick for Energy & Utilities". Phần dưới đây không thuộc nội dung workshop, và AWS không tham gia bài viết này. Trước khi viết, mình đã đọc các điều khoản công khai và không thấy câu nào giới hạn tài khoản trong bài tập của workshop. Đó là cách mình hiểu, bạn vẫn nên đọc điều khoản mà mình bấm đồng ý.

## Xem role làm được gì rồi hẵng lên kế hoạch

Ban đầu mình định deploy cả lab lên đó. Vài lệnh chỉ đọc cho thấy không được:

| Operation | Kết quả trong sandbox |
|---|---|
| `bedrock:InvokeModel` (Titan Text Embeddings V2) | chạy được |
| `iam:ListRoles` | chạy được, 18 role |
| `s3:ListAllMyBuckets` | chạy được, 0 bucket |
| `lambda:ListFunctions` | bị từ chối |
| `dynamodb:ListTables` | bị từ chối |
| `sqs:ListQueues` | bị từ chối |
| `cloudformation:ListStacks` | bị từ chối |
| API Gateway `GetApis` | bị từ chối |
| `bedrock:ListFoundationModels` | bị từ chối |

`ListFunctions` bị từ chối thì chỉ chứng minh được là `ListFunctions` bị từ chối. Nhưng role này đọc được IAM, nên mình đọc luôn các policy của chính nó. Không policy nào cho phép action của Lambda, mà lab của mình cần Lambda. Workshop khác có thể cấp quyền khác.

Dòng cuối bảng suýt làm mình hiểu sai. Nếu thử quyền Bedrock bằng `aws bedrock list-foundation-models`, bạn sẽ kết luận tài khoản này không dùng được Bedrock. Policy của workshop có ghi action đó, nhưng cấp trên resource cụ thể:

```json
{
  "Sid": "BedrockWorkshopAccess",
  "Effect": "Allow",
  "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream",
             "bedrock:ListFoundationModels", "bedrock:GetFoundationModel"],
  "Resource": ["arn:aws:bedrock:*::foundation-model/*",
               "arn:aws:bedrock:*:*:inference-profile/*"]
}
```

`ListFoundationModels` [không có resource type](https://docs.aws.amazon.com/service-authorization/latest/reference/list_bedrock.html), và với loại action này IAM [đòi `"*"`](https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html). Ghi ARN vào đó thì câu Allow không có tác dụng với nó. `InvokeModel` thì nhận ARN của model nên chạy được.

Emulator thì ngược hẳn: nó liệt kê 126 model nhưng không chạy model nào. Muốn biết một lệnh có chạy được không thì thử đúng lệnh đó.

## Thay một bước, giữ nguyên phần còn lại

Chỉ bước embedding đi tới AWS. Bedrock nhận tên, mô tả từng sản phẩm và nội dung từng câu hỏi ở dạng văn bản. Cả hai index và mọi lần tìm kiếm vector vẫn chạy trên emulator ở Mac của mình.

```mermaid
flowchart LR
  subgraph mac["My Mac"]
    C["catalog.json, 40 products<br/>8 queries"]
    P["bedrock_compare.py"]
    B["BGE small<br/>local CPU model"]
    subgraph emu["AWS Emulator"]
      V1[("S3 Vectors index<br/>products, 384 dims")]
      V2[("S3 Vectors index<br/>products-titan, 1024 dims")]
    end
  end
  subgraph aws["AWS sandbox account, us-east-1"]
    T["Bedrock InvokeModel<br/>Titan Text Embeddings V2"]
  end
  C --> P
  P <-->|"text in, 384 floats out"| B
  P <-->|"text in, 1024 floats out"| T
  P -->|"QueryVectors"| V1
  P -->|"PutVectors, QueryVectors"| V2
```

Một script giờ nói chuyện với hai endpoint "AWS". Chỗ này dễ nhầm, vì phần cài đặt emulator export `AWS_ENDPOINT_URL` và `AWS_CA_BUNDLE`, và boto3 áp chúng cho mọi client. Vì vậy client Bedrock phải được ghi rõ endpoint, CA bundle và key:

```python
bedrock = boto3.Session(
    aws_access_key_id=os.environ["SANDBOX_AWS_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["SANDBOX_AWS_SECRET_ACCESS_KEY"],
    aws_session_token=os.environ["SANDBOX_AWS_SESSION_TOKEN"],
    region_name="us-east-1",
).client("bedrock-runtime", endpoint_url="https://bedrock-runtime.us-east-1.amazonaws.com", verify=certifi.where())
s3v = boto3.client("s3vectors")  # the emulator, via env.sh
```

Request có cùng cấu trúc với cái emulator từ chối ở phần 4, chỉ khác nội dung và dùng 1.024 chiều thay cho 256:

```json
{"inputText": "shoes for muddy forest paths", "dimensions": 1024, "normalize": true}
```

Lần này nó trả về 1.024 số thực và `"inputTextTokenCount": 7`. Mỗi index có số chiều cố định, nên Titan có index riêng. Sau đó mỗi câu hỏi đi qua cả hai model:

```mermaid
sequenceDiagram
  participant P as bedrock_compare.py
  participant B as BGE small (local)
  participant T as Titan V2 (AWS)
  participant V as S3 Vectors (emulator)
  P->>B: embed the query
  B-->>P: 384 floats
  P->>T: InvokeModel
  T-->>P: 1024 floats
  P->>V: QueryVectors on products
  V-->>P: BGE top 3
  P->>V: QueryVectors on products-titan
  V-->>P: Titan top 3
```

## Kết quả

Mình viết sẵn 8 câu hỏi và sản phẩm mong đợi trước lần chạy đầu tiên. Ba câu lấy từ phần 4, năm câu mới.

![Output terminal của bedrock_compare.py: với mỗi câu trong 8 câu hỏi, top 3 sản phẩm và khoảng cách cosine của BGE và Titan. Sản phẩm mong đợi nằm trong top 3: cả hai đạt 8/8. Đứng thứ nhất: BGE 6/8, Titan 7/8](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-bge-vs-titan.png)

*Output của lần chạy ngày 2026-12-25, dựng lại thành ảnh và bỏ các dòng đầu. Sản phẩm mong đợi có màu xanh.*

Cả hai model lần nào cũng đưa một sản phẩm mong đợi vào top 3. Vị trí thứ nhất thì khác nhau ở ba câu:

| Câu hỏi | BGE small xếp đầu | Titan V2 xếp đầu | Mong đợi |
|---|---|---|---|
| shoes for muddy forest paths | trail-runners | hiking-boots | hiking-boots |
| sleep warm under the stars in the mountains | throw-blanket | sleeping-bag | sleeping-bag |
| light to see the trail at night | headlamp | trail-runners | headlamp |

Ngủ đêm trên núi mà gợi ý chăn đắp sofa thì dở, và Titan sửa được chỗ này. Nhưng khi hỏi đèn thì Titan lại xếp giày chạy trail trên đèn đội đầu. Mình đoán chữ "trail" kéo đôi giày lên, chưa kiểm chứng.

Đây không phải benchmark. Tám câu hỏi trên 40 sản phẩm do mình tự viết không đủ để xếp hạng hai model, chỉ cần một câu trả lời khác đi là điểm đã đổi. Bạn cũng chỉ nên so thứ hạng. Khoảng cách của hai model nằm trên hai thang khác nhau, BGE từ 0,28 đến 0,44 còn Titan từ 0,56 đến 0,88.

Thời gian mới là chỗ chênh nhiều. Trung vị cho một câu hỏi là 362 ms với Titan (357 đến 388) và 16 ms với BGE (4 đến 23). Số của Titan là cả vòng đi về từ Việt Nam tới `us-east-1`, gồm cả đường mạng, nên nó không cho biết model nhanh hay chậm hoặc một Lambda đặt cùng region sẽ mất bao lâu. Con số 16 ms cũng chậm hơn trung vị 2,3 ms ở phần 4, nơi mình chạy 50 câu liên tiếp. Mình chưa tìm hiểu vì sao.

Embedding 40 sản phẩm mất 16,2 giây, gọi `InvokeModel` lần lượt từng cái. Cả lần chạy dùng 953 token đầu vào. Chạy lại lần hai cho cùng thứ hạng.

## Trước khi tài khoản biến mất

Chép ra ngoài những thứ cần giữ khi còn giờ: script, output, và cả policy nếu bạn định viết về chúng. Lần chạy cuối của mình xong trước giờ hết hạn khoảng 6 tiếng, nên vẫn kịp chạy lại nếu cần.

Sau đó tìm số tài khoản và key trước khi đưa bất cứ gì lên repo public. ARN chứa số tài khoản, còn thông báo lỗi thì chứa ARN.

```bash
grep -rnE '[0-9]{12}|ASIA[A-Z0-9]{12}' my-notes/
```

Script cũng dừng với thông báo rõ ràng khi Bedrock từ chối key tạm, trước khi so bất cứ gì. Mình đã thử với key sai, chưa thử với key hết hạn.

## Tự chạy thử

Code là file `bedrock_compare.py` trong [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `04-semantic-search/`, lệnh chạy có trong README. Mình chạy ở commit `f8b2ef4` với AWS Emulator `1.0.1344`, `amazon.titan-embed-text-v2:0` và bản ONNX của BGE small, `Qdrant/bge-small-en-v1.5-onnx-Q@aa8f8b06`. SHA-256 của `catalog.json` bắt đầu bằng `53991054c7ff6488`. Tài khoản nào cho phép `bedrock:InvokeModel` ở `us-east-1` cũng dùng được, nhưng tài khoản cá nhân thì phải trả tiền cho các lệnh gọi.

Mình vẫn chưa thấy cả ứng dụng chạy trên AWS. Lambda, HTTP API và chính S3 Vectors ở đó mình chưa đụng tới. Điều nói được bây giờ là cấu trúc request Titan ở phần 4 dùng được, và vector nó trả về lưu và tìm được trong index S3 Vectors trên emulator.

<!-- Nguồn số liệu: giống bản EN (evidence/aws-sandbox/2026-12-25/ run3, run4, probe-readonly, policy, log, terms; knowledge/domain/aws-programs.md; nháp phần 4) -->

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox-21db): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2136727393549025301): bản tiếng Anh
