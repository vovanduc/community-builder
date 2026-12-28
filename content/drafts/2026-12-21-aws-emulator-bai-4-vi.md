---
title: "Semantic search 13 ms không cần tài khoản AWS: S3 Vectors trên AWS Emulator, và thứ duy nhất nó không giả được là Bedrock embeddings"
date: 2026-12-21
status: draft
lang: vi
platform: Viblo
source_en: ""
series: "AWS Emulator series, phần 4"
tags: [aws, ai, machinelearning, python]
code_rev: ""
---

*Phần 4 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. [Phần 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) cài đặt nó, [phần 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) dựng một Orders API, còn [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) biến nó thành event-driven rồi cố ý làm hỏng. Phần này dựng tính năng tìm kiếm sản phẩm theo ngữ nghĩa.*

Mình bắt đầu lab này bằng cách xin emulator một embedding. Lệnh gọi `amazon.titan-embed-text-v2:0` trả về HTTP 424:

```text
ModelErrorException - No model runs in this Amazon Bedrock Runtime emulator, so it serves no embedding inference for amazon.titan-embed-text-v2:0.
```

`cohere.embed-english-v3` nhận cùng một câu trả lời. `Converse` với `us.amazon.nova-micro-v1:0` trả HTTP 200 với response giả này: "No language model runs in this emulator. amazon.nova-micro-v1:0 generated no text for this request. The request carried 1 message(s) and 6 input token(s)." Khối usage báo 39 output token cho toàn bộ response. Cùng lệnh gọi với model ID trần `amazon.nova-micro-v1:0` thì bị từ chối bằng HTTP 400, yêu cầu dùng inference profile. Trong khi đó `aws bedrock list-foundation-models` liệt kê 126 model, trong đó 13 model embedding. Nghĩa là control plane trông đầy đủ, còn phía sau không có gì tính toán cả.

![Terminal: lệnh InvokeModel gọi amazon.titan-embed-text-v2:0 trên emulator kết thúc bằng ModelErrorException 424](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-bedrock-stub.gif)

*Lệnh gọi Titan Text Embeddings V2 ở trên. Quay bằng [vhs](https://github.com/charmbracelet/vhs) trên một emulator mới.*

Điều đó quyết định thiết kế. Nếu Bedrock không biến được text thành số ở đây thì phải có thứ khác làm việc đó. Mình chạy một model mã nguồn mở nhỏ ngay trên CPU của máy, đặt các vector vào [Amazon S3 Vectors](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors.html) trên emulator, rồi đặt một Lambda và một HTTP API phía trước. Tìm "shoes for muddy forest paths" trả về giày trail và bốt đi bộ đường dài. Trung vị của cả vòng (embed, HTTP API, Lambda, `QueryVectors`) là 12,6 ms sau 50 lần chạy. Con số đó đến từ emulator, một catalog 40 món và cái laptop của mình. Nó không nói gì về AWS.

Mình chạy mọi thứ ngày 2026-12-21 trên AWS Emulator `1.0.1344` (phát hành 2026-12-20), bản Docker image, trên Mac chip Apple silicon. Code nằm ở [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `04-semantic-search/`. Không cần tài khoản AWS.

## Chia việc: cái gì chạy ở đâu

Model là `BAAI/bge-small-en-v1.5`, chạy qua [fastembed](https://github.com/qdrant/fastembed) dưới dạng file ONNX int8. Nó có 384 chiều, nặng 65 MB trên đĩa, và `embed.py` ghim đúng revision nên máy nào cũng nhận cùng bộ trọng số. Mọi thứ là lệnh gọi API AWS đều đi tới emulator. Mọi thứ cần model thì ở lại trên Mac.

```mermaid
flowchart LR
  subgraph mac["My Mac"]
    M["BGE small<br/>local CPU model"]
    C["catalog.json<br/>40 products"]
    S["search.py"]
  end
  subgraph emu["AWS Emulator"]
    V[("S3 Vectors<br/>index: products")]
    G["HTTP API<br/>POST /search"] --> L["Lambda<br/>search-api"]
  end
  C -->|"ingest.py: embed"| M
  M -->|"PutVectors + metadata"| V
  S -->|"embed the query"| M
  S -->|"vector + optional filter"| G
  L -->|"QueryVectors<br/>topK + metadata filter"| V
```

Lambda không bao giờ thấy text. Client gửi lên một query vector đã tính sẵn, kèm category và giá tối đa nếu có, rồi Lambda biến hai trường đó thành metadata filter. Một request tìm kiếm đi như sau:

```mermaid
sequenceDiagram
  participant U as search.py
  participant M as BGE small (local)
  participant G as HTTP API
  participant L as Lambda search-api
  participant V as S3 Vectors
  U->>M: embed the query text
  M-->>U: 384 floats
  U->>G: POST /search (vector, topK, category, maxPrice)
  G->>L: invoke
  L->>L: validate, build the filter
  L->>V: QueryVectors(topK, filter, returnMetadata)
  V-->>L: keys, distances, metadata
  L-->>G: 200 results
  G-->>U: JSON
```

Mình không thử chạy model bên trong Lambda. Virtual environment có fastembed và onnxruntime nặng 201 MB, quá lớn cho một function package trong một lab muốn giữ nhỏ gọn, nên việc nó chạy được trên runtime Lambda của emulator hay không vẫn là câu hỏi mở.

## Dựng nó

Catalog gồm 40 sản phẩm chia trong 8 category, mỗi món có id, tên, mô tả, category và giá. Tên của sản phẩm mong đợi trong các query test bên dưới không trùng từ nào với query. Phần mô tả thì có trùng đôi chút: bốt có chữ "for" và bình có chữ "hot". `deploy.sh` là AWS CLI thuần, gồm năm bước. Bước 1 tạo vector bucket và index:

```bash
aws s3vectors create-vector-bucket --vector-bucket-name "$VECTOR_BUCKET" --query vectorBucketArn --output text
# description is stored with each vector but not filterable; category and price are
aws s3vectors create-index --vector-bucket-name "$VECTOR_BUCKET" --index-name "$VECTOR_INDEX" \
  --data-type float32 --dimension 384 --distance-metric cosine \
  --metadata-configuration '{"nonFilterableMetadataKeys":["description"]}' --query indexArn --output text
```

Số chiều và distance metric được cố định lúc tạo index, danh sách key non-filterable cũng vậy. [Trang metadata filtering](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-metadata-filtering.html) nói một key đã khai báo non-filterable lúc tạo thì sau này không đổi lại thành filterable được. Mô tả sản phẩm dài và mình không bao giờ lọc theo nó, nên nó vào danh sách đó. Trên emulator, filter theo một key non-filterable chỉ trả `ValidationException: Invalid filter` và không thêm gì nữa, nên đoán sai ở đây sẽ khó debug. `get-index` cũng báo `"indexMode": "ENHANCED"`, khớp với tài liệu cho các bucket tạo từ ngày 30 tháng 9 năm 2026 trở đi.

Bước 2 đến 4 tạo IAM role, Lambda và một HTTP API có một route `POST /search`, cùng cách phần 2 làm. Bước 5 chạy `ingest.py`, nó embed mỗi sản phẩm dưới dạng tên cộng mô tả và lưu vector cùng metadata:

```python
vectors = embed.embed_docs(model, [f"{i['name']}. {i['description']}" for i in items])
...
records = [
    {"key": i["id"], "data": {"float32": v},
     # category and price are filterable; description is declared non-filterable on the index
     "metadata": {"name": i["name"], "description": i["description"], "category": i["category"], "price": i["price"]}}
    for i, v in zip(items, vectors)
]
...
for start in range(0, len(records), 500):  # PutVectors takes at most 500 vectors per call
    s3v.put_vectors(vectorBucketName=BUCKET, indexName=INDEX, vectors=records[start:start + 500])
```

Lần deploy đầu, chưa cache model, mất tổng cộng 10,0 s thời gian thực. Tải và load model chiếm 4,09 s trong đó. Embed 40 đoạn text mất 104 ms. Tạo client S3 Vectors rồi đưa cả 40 vector lên trong một request mất 91 ms.

Lambda dài 48 dòng, phần lớn là kiểm tra request. Đoạn quan trọng dựng filter rồi hỏi S3 Vectors:

```python
def build_filter(category, max_price):
    conds = []
    if category is not None:
        conds.append({"category": {"$eq": category}})
    if max_price is not None:
        conds.append({"price": {"$lte": max_price}})
    return {"$and": conds} if len(conds) > 1 else conds[0] if conds else None
```

```python
    args = dict(vectorBucketName=BUCKET, indexName=INDEX, queryVector={"float32": vec},
                topK=top_k, returnMetadata=True, returnDistance=True)
    flt = build_filter(category, max_price)
    if flt:
        args["filter"] = flt
    out = s3v.query_vectors(**args)
    return respond(200, {"results": [
        {"id": v["key"], "distance": v["distance"], **v["metadata"]} for v in out["vectors"]]})
```

Handler trả 400 nếu vector không phải danh sách 384 số hoặc `topK` nằm ngoài khoảng 1 đến 30. Mức trần 30 là lựa chọn của mình. Phía client còn ngắn hơn:

```python
vector = embed.embed_query(model, text)
body = {"vector": vector, "topK": top, "category": category, "maxPrice": max_price}
r = requests.post(f"{api_url()}/search", json={k: v for k, v in body.items() if v is not None},
                  verify=os.environ["AWS_CA_BUNDLE"])
```

Để chạy: bật emulator, `source` file `emulator/env.sh` với đúng port, tạo virtual environment từ `requirements.txt`, rồi `./deploy.sh` và `.venv/bin/python search.py "shoes for muddy forest paths"`. README của lab có lệnh đầy đủ, và `./destroy.sh` xóa mọi thứ nó đã tạo.

## Kết quả

![Terminal: query về đồ uống trả bình giữ nhiệt đứng đầu, rồi cùng query đó với category kitchen và giá tối đa 30](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-semantic-search.gif)

*Query về đồ uống, rồi cùng query đó với filter category và giá. Mỗi lần chạy `search.py` là một process mới, nên thời gian end-to-end nó in ra (khoảng 80 đến 90 ms) không so được với trung vị 12,6 ms của `bench.py` ở dưới. Quay bằng [vhs](https://github.com/charmbracelet/vhs) trên một emulator mới.*

Mình viết ba query và sản phẩm mong đợi của từng query trước lần chạy đầu tiên, và file test có ghi như vậy. Khoảng cách trong bảng là cosine distance do `QueryVectors` trả về, nên càng nhỏ càng gần:

| Query | 1 | 2 | 3 |
|---|---|---|---|
| shoes for muddy forest paths | Trail running shoes 0.277 | **Waterproof hiking boots** 0.323 | Rubber rain boots 0.345 |
| something to keep my drink cold on a hot day | **Insulated steel bottle** 0.280 | Ultrasonic humidifier 0.353 | Gooseneck kettle 0.378 |
| a quiet way to listen to music on a long flight | **Noise cancelling headphones** 0.325 | Portable Bluetooth speaker 0.332 | USB studio microphone 0.394 |

Cả ba sản phẩm mong đợi (in đậm) đều nằm trong top 3, và 8 test pytest pass sau 0,56 s. Nhưng thứ hạng kém đẹp hơn cách nói "trúng cả". Bốt đứng thứ hai, sau một đôi giày chạy trail mà có thể coi là câu trả lời tốt không kém. Bình giữ nhiệt và tai nghe đứng nhất. Sau kết quả đầu tiên, chất lượng tụt rất nhanh. Mình đọc là model nhỏ không còn thứ gì khác gần với "keep my drink cold", nên nó trả về máy tạo ẩm và ấm đun nước.

Mình cũng chạy thêm một query thứ tư không nằm trong test: "a present for a friend who loves making coffee", top 5. Ba kết quả đầu là bình French press, phễu pour-over và máy xay cà phê bằng tay. Kết quả thứ năm là một chiếc đèn bàn LED ở khoảng cách 0.394, đúng bằng khoảng cách của chiếc micro đứng thứ ba trong query tai nghe. Một con số khoảng cách không cho biết độ liên quan dừng ở đâu. Muốn có ngưỡng cắt thì phải tinh chỉnh trên query thật, mà với 40 sản phẩm mình không có gì để tinh chỉnh.

Filter chạy đúng như mong đợi, trừ một cái bẫy. `--category shoes --max-price 100` trên query đầu loại đôi bốt giá 140 và trả giày trail (89), bốt cao su (55) và giày canvas (45). Category `garden`, thứ không có trong catalog, trả về danh sách rỗng với HTTP 200. Nhưng cũng query đó với `--category audio` lại trả tai nghe nhét tai, một chiếc loa và tai nghe chụp, ở khoảng cách từ 0.437 đến 0.520. Filter thu hẹp tập ứng viên, rồi tìm kiếm trả về những món gần nhất trong số còn lại, xa tới đâu cũng được. Handler không đặt ngưỡng khoảng cách nào.

### Latency

Mình đo từng bước 50 lần bằng `bench.py`:

| Bước | Trung vị | p95 |
|---|---|---|
| Embed một query (CPU local) | 2,3 ms | 2,5 ms |
| `QueryVectors` trực tiếp, không filter | 2,7 ms | 4,5 ms |
| `QueryVectors` trực tiếp, filter category và giá | 4,7 ms | 6,7 ms |
| Embed, rồi `POST /search` (HTTP API, Lambda, `QueryVectors`) | 12,6 ms | 17,7 ms |

Ở lần chạy gốc, filter tốn thêm khoảng 2 ms ở mức trung vị, và một lần chạy sau đó trên emulator mới không tái hiện được khoảng chênh này. Mọi con số đều là số của emulator trên 40 vector, nên không con số nào dự đoán được latency của S3 Vectors trên AWS, và chính tài liệu cũng nói chi phí của một query có filter phụ thuộc vào kích thước index, filter và số constraint.

Các số đo này cần hai lưu ý. Lần gọi đầu sau deploy mất 155 ms trong một process mới, và các lần chạy `search.py` lẻ sau đó mất từ 73 đến 84 ms. `search.py` phân giải endpoint của API bên trong đoạn được tính giờ, còn `bench.py` làm việc đó bên ngoài, nên những số này không so được với 12,6 ms. Mình không tách được Lambda cold start khỏi phần khởi tạo của chính process.

Và khi mình deploy lại cùng ngày hôm đó, cùng 40 đoạn text mất 1.716 ms để embed thay vì 104 ms. Mình không biết vì sao. Đoán của mình là lúc đó có việc khác đang chiếm máy, nhưng mình chưa kiểm tra.

## Lỗi permission: GetVectors

IAM role trong `deploy.sh` cấp hai action trên index:

```bash
aws iam put-role-policy --role-name search-api-role --policy-name vectors \
  --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"s3vectors:QueryVectors\",\"s3vectors:GetVectors\"],\"Resource\":\"$INDEX_ARN\"}]}"
```

Action thứ hai trông thừa. Mình bỏ nó đi để xem. Khi role chỉ có `s3vectors:QueryVectors`, HTTP API trả 500 với `{"message":"Internal Server Error"}`, và log của emulator chỉ có một cảnh báo: "this route's function ended in an unhandled error, so the integration produced no response". Nguyên nhân chỉ lộ ra khi mình gọi thẳng function:

```text
AccessDeniedException: An error occurred (AccessDeniedException) when calling the QueryVectors operation: User: arn:aws:sts::000000000000:assumed-role/search-api-role/search-api is not authorized to perform: s3vectors:GetVectors on resource: arn:aws:s3vectors:us-east-1:000000000000:bucket/products-vectors/index/products because no identity-based policy allows the s3vectors:GetVectors action
```

[Tài liệu API của QueryVectors](https://docs.aws.amazon.com/AmazonS3/latest/API/API_S3VectorBuckets_QueryVectors.html) giải thích chuyện này. Để dùng `queryTexts`, một metadata filter, hoặc `returnMetadata` đặt là true, bạn cần cả `s3vectors:QueryVectors` lẫn `s3vectors:GetVectors`, và thiếu `GetVectors` thì service trả `AccessDeniedException`. Emulator theo đúng quy tắc đó. Handler của mình luôn đặt `returnMetadata=True`, nên query không filter cũng fail y như vậy. Mình đã tưởng chỉ query có filter mới cần quyền thứ hai, và với handler này thì tưởng sai. `test_filtered_query_needs_get_vectors_permission` đổi policy của role sang chỉ còn `QueryVectors`, assert ra 500, rồi khôi phục policy.

Đây là hình ảnh phản chiếu của [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4). Ở đó ba lệnh gọi thành công và lỗi nằm im, nên phải chủ động đi tìm. Ở đây lỗi thì ồn ào nhưng không cho biết nguyên nhân. Người gọi chỉ thấy một cái 500 trơ trọi, còn nguyên nhân nằm trong output của chính function. Nếu bạn đặt một Lambda tìm kiếm sau HTTP API, hãy log exception ngay trong handler. Emulator cũng không cho bạn biết policy có đúng trên AWS thật hay không. Hướng dẫn của chính nó nói nó [không đánh giá policy theo cách AWS làm](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html), vì vậy mình đối chiếu quy tắc này với tài liệu API thay vì chỉ tin emulator.

## Trên AWS thật thì đổi gì

Trên AWS, Lambda sẽ tự embed query bằng một model Bedrock. [Trang Titan Text Embeddings](https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html) ghi kích thước vector đầu ra của `amazon.titan-embed-text-v2:0` là 1.024 mặc định, với 512 và 256 là hai lựa chọn còn lại. [Trang tham số request](https://docs.aws.amazon.com/bedrock/latest/userguide/model-parameters-titan-embed-text.html) ghi `inputText` là bắt buộc còn `dimensions` và `normalize` là tùy chọn. Đây cũng là dạng body mà `bedrock_probe.py` gửi cho emulator. Với request này mình chỉ nhận được 424, nên chưa thấy nó chạy được ở bên nào.

Có ba thay đổi.

1. Thay `embed.embed_query` bằng một lệnh gọi Bedrock và chuyển nó vào Lambda, để client gửi text thay vì vector. `embed_docs` trong `ingest.py` cũng thành một lệnh gọi Bedrock.
2. Dựng lại index. Số chiều của index cố định lúc tạo, nên 384 thành 256, 512 hoặc 1024. Cả ba đều nằm trong [giới hạn của S3 Vectors](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-limitations.html) là 1 đến 4.096. Emulator áp đúng khoảng đó: số chiều 5000 bị từ chối với "Member must be between 1 and 4096, inclusive". Embed lại catalog bằng cùng một model, vì vector của hai model không nên nằm chung một index. Vế sau là suy luận của mình và mình chưa kiểm tra.
3. Cấp cho role của Lambda quyền gọi model. Mình chưa kiểm tra tên action của Bedrock nên sẽ không liệt kê ở đây.

Các giới hạn về batch cũng khớp tài liệu ở những chỗ mình đã thử. 501 vector trong một lệnh `PutVectors` bị từ chối với "Member must have length between 1 and 500", và trang giới hạn ghi tối đa 500. `topK` 1000 được chấp nhận trên index 60 vector và trả về đủ 60, còn trang tài liệu cho phép tới 10.000. Mình chưa thử 10.001.

Mình đã đo embed local, nhưng chưa đo một request embedding Bedrock nào chạy thành công, nên không định lượng được latency thay đổi bao nhiêu. Embed local mất 2,3 ms ở mức trung vị, còn một lệnh gọi Bedrock thêm một vòng đi qua mạng cộng với chi phí của chính model.

## Bài này không chứng minh gì

Đây là emulator, chạy một model tiếng Anh nhỏ trên catalog do chính mình viết. Chất lượng tìm kiếm ở đây thuộc về BGE small và 40 mô tả ngắn. Nó không nói gì về Titan embeddings, về dữ liệu của bạn, hay về cách S3 Vectors xếp hạng trên một index lớn. Mình không đối chiếu kết quả của emulator với dịch vụ thật.

Các con số latency là số của emulator trên 40 vector. Đường đi qua Bedrock, thứ duy nhất đổi khi lên AWS, hoàn toàn chưa được kiểm tra: các request embedding Titan V2 và Cohere mình đã thử đều trả 424, và mình chưa bao giờ thấy một embedding nào từ Bedrock trả về.

Có một kiểm tra về tính di động đã pass. Một container `linux/amd64` (Python 3.12) và chiếc Mac (arm64, Python 3.13) cho cùng top 3 và cùng khoảng cách tới ba chữ số thập phân với cả ba query. Checksum mà script in ra trên các vector của catalog thì lệch nhẹ, 4,5081 trên x86_64 và 4,5064 trên arm64. Mình đọc là các vector gần nhau nhưng không giống hệt từng bit, đây là suy luận của mình. Điều kiểm tra này cho thấy là thứ hạng giữ nguyên qua hai kiến trúc với ba query đó. Nó không cho thấy các vector khớp tuyệt đối.

Lab này là ví dụ về cách nối các dịch vụ. Nó không có phân trang, không có ngưỡng khoảng cách, không có xác thực trên route của API, và role của Lambda chỉ bao một index.

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2134912242923774269): bản tiếng Anh
