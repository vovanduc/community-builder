# Có nên mở rộng song song sang Google không?

**Ngày:** 2026-12-28. Mọi link trong file được mở ngày 2026-12-28, trừ chỗ ghi khác. Trong yêu cầu, anh viết "google develop"; em hiểu đó là hệ **Google for Developers**, gồm chương trình thành viên miễn phí Google Developer Program, các nhóm địa phương Google Developer Groups (GDG) và danh hiệu Google Developer Experts (GDE). Nếu anh nói tới thứ khác, anh báo em sửa lại phạm vi.

## 1. Kết luận

**Chưa nên chạy song song. Nên lan sang Google bằng đúng một bài, sau khi anh nộp đơn AWS Community Builders và đăng xong bài 4 của [series màn hình bếp](2026-12-28-amplify-kitchen-series-design.md).** Bài đó dựng lại phần "bếp thấy đơn mới" và "quán A không đọc được đơn quán B" trên Firestore, cơ sở dữ liệu của Firebase có sẵn chức năng đẩy dữ liệu về máy khách. Nó có góc kỹ thuật thật, vì Amplify Gen 3 không có realtime. Theo tài liệu, phần này chạy được trên máy bằng emulator, không cần tạo dự án Firebase.

Lý do chưa chạy song song: em không tìm thấy danh hiệu nào của Google mà người viết bài tự nộp đơn được như AWS Community Builders. Google Developer Program thì ai cũng vào được, nhưng đó là tài khoản thành viên, không phải sự công nhận. Danh hiệu GDE phải được giới thiệu và cần thành tích trong đúng mảng Google, nên 9 bài AWS không thay thế được.

## 2. Chương trình của Google

Cột "Người ở Việt Nam" chỉ ghi điều trang gốc nói. "Trang không nói" nghĩa là không thấy câu cho phép lẫn câu loại trừ.

| Chương trình | Còn hoạt động? | Cách vào và lịch | Quyền lợi chính | Người ở Việt Nam |
|---|---|---|---|---|
| **Google Developer Program**, gói Standard | Có | Tạo hồ sơ, lúc nào cũng được, miễn phí [G1] | Codelab, huy hiệu, credit nhỏ cho một số codelab [G1] | Trang không nói tới quốc gia; ghi "for all developers" [G1] |
| Google Developer Program, gói Premium bán riêng | **Đã ngừng bán** | Quyền lợi trả phí nay đi theo gói Google AI Pro/Ultra [G2] | 10, 40 hoặc 100 USD credit mỗi tháng tùy gói [G2] | Chưa có nguồn cho phần credit |
| **Google Developer Experts (GDE)** | Có | Phải được một GDE hoặc nhân viên Google giới thiệu, rồi điền đơn và phỏng vấn; không có đợt cố định trên trang [G3] | Cơ hội nói chuyện, dự sự kiện, dùng thử sớm, có tên trong danh bạ [G3] | Trang không nói tới quốc gia. Google có giới thiệu một GDE của Việt Nam [G4] |
| **Google Cloud Champion Innovators** | **Không còn riêng**, đã gộp vào GDE từ 03/2025 [G5] | Như GDE | Như GDE | Như GDE |
| Google Cloud Innovators | **Đóng với thành viên mới** từ 02/2026 [G6] | Không vào mới được | Người cũ giữ 35 credit mỗi tháng | Không áp dụng |
| **Google Developer Groups (GDG)** | Có | Tham gia nhóm có sẵn; muốn mở nhóm mới thì nộp đơn sau khi kiểm tra khu vực đã có nhóm chưa [G7] | Sự kiện, diễn đàn, chỗ để nói chuyện | **Được.** "All developers … are welcome" [G7]; Google ghi Việt Nam có 19 nhóm ở ba thành phố [G4] |
| **Arcade Facilitator** (người dẫn nhóm học) | Đợt 2026 đã kết thúc 14/09/2026 [G8] | Chưa có thông báo đợt 2027 | Điểm và quà cho người học | Chưa có nguồn cho vai trò người dẫn nhóm |
| Google Cloud Ambassador | Có | Dành cho người làm ở **công ty đối tác** của Google Cloud [G9] | Được công nhận, có chuyên mục riêng trên diễn đàn | Trang không nói; điều kiện chính là công ty đối tác |
| AI Riser Vietnam | Đợt 2026 đã xong, kết quả công bố 08/10/2026 [G10, nguồn báo] | Không thấy đợt 2027 | Chứng nhận, quà | Đợt 2026 dành cho người ở Việt Nam ([hồ sơ trong repo](../../roadmap/ai-riser-vietnam-2026.md), đọc 2026-07-18) |
| Build with AI | Có, là chuỗi workshop do GDG tổ chức | Theo lịch từng nhóm | Học thực hành | "100+ countries" [G11]; Hà Nội có một buổi ngày 11/04/2026 [G11] |

**Điều này đổi gì trong ghi chú của repo:** `knowledge/domain/google-programs.md`, `roadmap/application-calendar.md` và `knowledge/runbooks/distribution.md` còn coi Champion Innovators là chương trình riêng để hướng tới. Nay không còn nộp vào đó được. Đã sửa ngày 2026-12-28, cùng các file khác trong `knowledge/` và `roadmap/` có nhắc tên này.

**Trích nguyên văn:**
- **[G1]** "The standard membership is available at no cost."; "The Google Developer Program is for all developers building with Google technologies or considering using Google services" ([FAQ](https://developers.google.com/profile/help/faq)). Credit nhỏ: "without adding a payment instrument", cần "a personal Google Account (`@gmail.com`) in good standing with an active Google Developer Program profile" ([Benefits](https://developers.google.com/profile/help/benefits)). [Điều khoản](https://developers.google.com/profile/terms) cũng không nhắc tới quốc gia.
- **[G2]** "The standalone Google Developer Program Premium and Enterprise subscriptions have been deprecated, and new users can no longer sign up for them." ([FAQ](https://developers.google.com/profile/help/faq)); mức credit ở trang [Benefits](https://developers.google.com/profile/help/benefits).
- **[G3]** "you need to be referred by a Google employee or an active GDE"; "Must be 18+ years old."; "Ability to interview and communicate in English"; "showcase your impact and contributions for a prolonged period of time (ideally, at least 2 years) in the technical area you apply for"; "Make sure that the activities you include are related to the product category you are applying for."; "if your community contributions are primarily organizing events, you may not be eligible" ([GDE FAQ](https://developers.google.com/community/experts/faq)). Firebase là một mảng riêng trong nhóm Cloud (cùng trang).
- **[G4]** "In Vietnam, there are a total of 19 GDG Chapters across three cities—Hanoi, Ho Chi Minh City, and Da Nang."; "As Vietnam's first female Google Developer Expert (GDE) in Machine Learning" ([Grow with Google](https://grow.google/intl/en_vn/rise-together-with-google-ai), trang không ghi ngày).
- **[G5]** "We're fully integrating Google Cloud Champion Innovators (Champions) into the Google Developer Experts (GDE) program." ([Google Cloud Blog, 03/2025](https://cloud.google.com/blog/products/ai-machine-learning/the-google-developer-experts-program-is-growing)). Địa chỉ `cloud.google.com/innovators` nay chuyển hướng sang trang Google Developer Program.
- **[G6]** "Effective February 2026 , new members will not be able to join the Cloud Innovators program."; với người cũ: "You will continue to receive your 35 no-cost learning credits for Google Skills every month." ([diễn đàn, nhân viên Google, 2026-02-11](https://discuss.google.dev/t/google-cloud-innovators-membership-updates-learning-credits-more/330318)).
- **[G7]** "All developers and those interested in Google technologies or in becoming a developer are welcome to join the GDG platform."; "Before applying to start a new chapter, have you checked if there is already a GDG chapter in your area?" ([GDG Help](https://support.google.com/developergroups/answer/2893268?hl=en)). Nhóm đang chạy: [GDG Ho Chi Minh City](https://gdg.community.dev/gdg-ho-chi-minh-city/) có DevFest ngày 13/12/2026, [GDG MienTrung](https://gdg.community.dev/gdg-mientrung/) có DevFest ngày 14/11/2026. Cả hai chưa có sự kiện sắp tới.
- **[G8]** "Program Dates: July 13, 2026 (5:00 PM) – September 14, 2026 (11:59 PM GMT+5:30)" ([diễn đàn, nhân viên Google, 2026-07-13](https://discuss.google.dev/t/the-arcade-facilitators-2026/380704)).
- **[G9]** "top-tier Google Cloud professionals who work within Google Cloud partner organizations"; "Every Ambassador has achieved multiple Professional certifications" ([trang chương trình](https://partners.cloud.google.com/google-cloud-ambassadors)).
- **[G10]** "Google held the “Growing Together with Google AI” forum on October 8 in Ho Chi Minh City, presenting the results" ([VnEconomy, 2026-10-09](http://en.vneconomy.vn/googles-ai-riser-2026-expands-ai-access-in-vietnam.htm); đây là báo, không phải trang Google).
- **[G11]** "hands-on workshops in 100+ countries" ([Build with AI](https://developers.google.com/community/build-with-ai)); [buổi ở Hà Nội](https://gdg.community.dev/events/details/google-gdg-ha-noi-presents-build-with-ai-hanoi-2026-lead-the-agentic-age).

## 3. Nơi đăng bài

**Em không tìm thấy nơi nào của Google cho người ngoài tự bấm đăng bài như AWS Builder Center.** Hai nơi nhận bài người ngoài đều nằm trên Medium và phải qua biên tập viên.

| Nơi | Người ngoài đăng được không | Bài đã có ở nơi khác | Canonical (thẻ chỉ bản gốc) |
|---|---|---|---|
| **Google Cloud - Community** (Medium) | Được, nhắn biên tập viên trên X [P1] | Trang không nói | Medium cho tác giả đặt [P2] |
| **Firebase Developers** (Medium) | Được, gửi qua form [P3]. **Không nhận nội dung AI viết** [P3] | Trang không nói | Như trên |
| Trang Medium cá nhân | Được | Được, nếu mình có quyền với bài [P2] | Công cụ Import tự thêm [P2] |
| Diễn đàn Google Developer, mục hỏi đáp | Thành viên đăng được; được dẫn link bài kèm giải thích liên quan [P4] | Cấm đăng lại nội dung **người khác** đã đăng [P4] | Không thấy nói |
| Diễn đàn, mục Community Articles | Google mô tả là bài "written by Googlers" [P5]; có bài của Ambassador. Không thấy cách gửi bài | Không thấy nói | Không thấy nói |
| Google Developer Experts (Medium, DEV.to) | DEV.to ghi là nơi cho "GDE-created content" [P6] | Không thấy nói | Không thấy nói |
| Codelab | Ai cũng tạo và tự đặt trên web của mình được [P7]; không thấy cách đưa lên trang của Google | Không áp dụng | Không áp dụng |

**Ràng buộc đáng chú ý nhất:** quy trình viết bài hiện tại để agent viết nháp ([article-pipeline](../../knowledge/runbooks/article-pipeline.md)). Vì vậy không gửi bài làm theo quy trình đó cho Firebase Developers. Muốn đăng ở đó thì anh phải tự viết. Publication này cũng ít hoạt động: bài mới nhất trên trang chủ ghi 22/10/2025.

**Trích nguyên văn:**
- **[P1]** "If you’d like to submit an article, ping @alexismp or @iRomin on Twitter! Please note that we would like to keep the articles published on this medium publication free from the Medium paywall." ([About](https://medium.com/google-cloud/about)).
- **[P2]** "Imported stories will automatically apply a canonical URL referencing the original source material."; "You may only import content from other sites for which you have the right to do so." ([Import](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium), cập nhật 12/11/2026). "Only the story's author can set a canonical link." ([Canonical](https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link), cập nhật 14/11/2026).
- **[P3]** "We’re looking for contributions from the Firebase community"; "content that goes beyond what is written in the official Firebase documentation"; "At the moment we are only publishing articles written in English."; "No CTAs: We don’t publish content that has personal call to actions."; "No AI: We won’t accept any AI generated content in our publication."; "submit it via our submission form" ([Write for us](https://medium.com/firebase-developers/write-for-us-66032505ed8b)). Trang ghi ngày 01/10/2019 nhưng đã được sửa sau đó, vì có dẫn một bài của năm 2023; trang chủ publication vẫn link tới nó.
- **[P4]** "Submit a text post linking out to your resource along with an explanation as to how the content relates to Google Cloud or Workspace."; "Avoid posting content that has already been submitted by another user, i.e. re-posts."; "It is NOT OK to over-rely on genAI" ([Community Guidelines](https://discuss.google.dev/pub/community-guidelines)).
- **[P5]** "Cloud Blogs have been renamed Community Articles . Same great content articles written by Googlers." ([diễn đàn, 2025-07-22](https://discuss.google.dev/t/welcome-to-the-new-google-developer-program-forums/242225)).
- **[P6]** "The official place for discovering GDE-created content" ([hồ sơ tổ chức trên DEV.to](https://dev.to/gde)).
- **[P7]** "the claat tool and the serving mechanism can be used by anyone to author their own codelabs" ([googlecodelabs/tools](https://github.com/googlecodelabs/tools)).

## 4. Hackathon và thử thách

**Người ở Việt Nam dự được ba cuộc thi của Google đang mở trên Kaggle, nhưng không cuộc nào khớp với app màn hình bếp.** Cuộc đáng canh là Agents for Impact, vì sắp mở và là cuộc thi dựng agent, nhưng chưa có thể lệ.

| Cuộc thi | Hạn | Giải | Người ở Việt Nam | Có nên dự |
|---|---|---|---|---|
| [Agent Harness on Physical-Engineering's Last Exam](https://www.kaggle.com/competitions/physical-engineerings-last-exam/rules) | 05/01/2027, 23:59 UTC (06:59 ngày 06/01 giờ Việt Nam) | 400.000 USD | **Được dự** [H1] | Không: còn 8 ngày, đề là bài toán kỹ thuật xây dựng, điện, cơ khí |
| [Name That LLM](https://www.kaggle.com/competitions/name-that-llm/rules) | Ghi danh 06/01, nộp 14/01/2027, 23:59 UTC | 50.000 USD | **Được dự** [H1] | Không: là bài phân loại văn bản, trùng lúc nộp đơn AWS |
| [Verifiable Quantum Circuit Compilation](https://www.kaggle.com/competitions/google-verifiable-quantum-circuit-compilation/rules) | Ghi danh 13/01, nộp 20/01/2027, 23:59 UTC | 150.000 USD, cộng 50.000 USD giải phụ | **Được dự** [H1] | Không: lượng tử, ngoài trục |
| [Agents for Impact Digital Hackathon](https://cloud.google.com/resources/agents-for-impact-2026) | "January-March 2027", nộp cuốn chiếu [H2] | Tiền mặt, không ghi mức; có thể lên sân khấu Next '27 | **Chưa kết luận được:** chưa có thể lệ. Form có "Vietnam" trong ô quốc gia, nhưng đó là form liên hệ | Đợi thể lệ. Đề là lương thực, y tế cộng đồng và sơ tán khẩn cấp [H2], không phải quán ăn |

- **DEV.to** từng có thử thách của Google (Gemma 4, Google I/O 2026); trong [danh sách đang mở](https://dev.to/challenges) ngày 28/12 không có cuộc nào của Google. [Thể lệ chung](https://dev.to/page/official-hackathon-rules) (cập nhật 16/12/2026) không có Việt Nam trong danh sách loại trừ [H3]. Nhưng "development of your Entry was started during, and not prior to, the Entry Period", nên app bếp làm từ trước không nộp lại được.
- **APAC Solution Challenge** chỉ dành cho sinh viên [H4], nên anh không dự được.
- **Devpost:** tìm chữ "google" trong các cuộc đang mở và sắp mở không ra cuộc nào do Google đứng tên.

**Trích nguyên văn:**
- **[H1]** Cả ba trang thể lệ đều ghi: "Competitions are open to residents of the United States and worldwide, except that if you are a resident of Crimea, so-called Donetsk People's Republic (DNR) or Luhansk People's Republic (LNR), Cuba, Iran, North Korea, or are subject to U.S. export controls or sanctions, you may not enter the Competition." Về giải: "If a winner is located in a country where prizes cannot be awarded, then they are not eligible to receive a prize." Thể lệ không liệt kê các nước đó.
- **[H2]** "Phase III: Digital Hackathon [January-March 2027]- Individuals will submit their agentic AI solutions for social impact on a rolling basis with cash prizes."; "food equity, public health, and emergency evacuation" ([trang chương trình](https://cloud.google.com/resources/agents-for-impact-2026), [trang đăng ký](https://cloud.google.com/resources/offers-agents-for-impact-digital-hackathon)).
- **[H3]** "open to individuals who are not residents of the following jurisdictions: Afghanistan, Belarus, Brazil, Central African Republic, Cuba, Equatorial Guinea, Iran, Iraq, Kosovo, Libya, Myanmar (Burma), North Korea, Russia, South Sudan, Sudan, Syria, Tanzania, Venezuela, Yemen".
- **[H4]** "Participants must be enrolled in a university/college of APAC region (selected locations only)." ([hack2skill](https://hack2skill.com/event/apacsolutionchallenge)).

## 5. Lan toả app màn hình bếp

### Góc kỹ thuật có thật
Hai bài trong [thiết kế series](2026-12-28-amplify-kitchen-series-design.md) có câu hỏi mà Firestore trả lời khác hẳn:

| Câu hỏi | Amplify Gen 3 | Firestore |
|---|---|---|
| Bài 4: bếp thấy đơn mới bằng cách nào? | Hỏi lại định kỳ. "has no realtime subscriptions and no GraphQL endpoint. To show changes as they happen, have your app poll the table." ([AWS docs](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api.html)) | Máy chủ đẩy về qua listener: "each time the contents change, another call updates the document snapshot" ([docs](https://firebase.google.com/docs/firestore/query-data/listen)) |
| Bài 3: thiếu quyền thì app thấy gì? | Thiếu policy đọc: truy vấn trả `[]`. Thiếu grant: lỗi `42501` ([AWS docs](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-errors.html)) | Cả truy vấn bị từ chối: "If a query could potentially return documents that the client does not have permission to read, the entire request fails." ([docs](https://firebase.google.com/docs/firestore/security/rules-query)) |

Bốn điều phải viết cho công bằng:
- Chỉ **Gen 3** không có realtime, không phải cả AWS. Amplify Gen 2 có `observeQuery` "to get a real-time list of your app data at all times" ([docs](https://docs.amplify.aws/react/frontend/data/subscribe-data/)), và series đã định đo API Gateway WebSocket ở bài 4. Hai hệ thống thiết kế khác nhau (Postgres có API so với cơ sở dữ liệu tài liệu có luật bảo mật), nên bài so cách chúng xử lý, không phân thắng thua.
- Listener chỉ chạy khi cơ sở dữ liệu bật realtime: "enabled by default for Standard edition databases in Native mode and disabled by default for Enterprise edition databases" ([docs](https://firebase.google.com/docs/firestore/query-data/listen)). Bài dùng bản Standard.
- Listener không miễn phí. Khi không bật lưu ngoại tuyến, "you will be charged … as if you had issued a brand-new query whenever the listener disconnects and reconnects" ([giá](https://firebase.google.com/docs/firestore/pricing)). Hạn mức miễn phí là 50.000 lượt đọc mỗi ngày (cùng trang).
- Thư viện phía máy chủ bỏ qua luật bảo mật: "The server client libraries bypass all Cloud Firestore Security Rules" ([docs](https://firebase.google.com/docs/firestore/security/rules-query)).

### Cái nào chạy trên máy, không cần thẻ

| Thành phần | Trên máy | Đưa lên mạng |
|---|---|---|
| **Firestore, Auth, Hosting** | **Được** bằng Firebase Emulator với mã dự án bắt đầu bằng `demo-`: "you can run the emulators without ever creating a Firebase project" ([docs](https://firebase.google.com/docs/emulator-suite/connect_firestore)) | Gói Spark: "No payment information needed to get started" ([gói giá](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)) |
| Cloud Functions | Có emulator (beta) | Cần gói Blaze, tức phải gắn tài khoản thanh toán ([docs](https://firebase.google.com/docs/functions/get-started)) |
| Cloud Run | Chạy container bằng Docker ([docs](https://docs.cloud.google.com/run/docs/testing/local)); không tái hiện được giới hạn thời gian hay nhiều instance (suy luận) | Thường cần tài khoản thanh toán. Starter Tier không cần, nhưng tài khoản phải "located in a supported territory" ([docs](https://docs.cloud.google.com/docs/starter-tier)); em chưa thấy danh sách |
| Gemini API | Không có emulator trong danh sách của Firebase | Có bậc miễn phí không cần thẻ ([docs](https://firebase.google.com/docs/ai-logic/pricing)), Việt Nam có trong [danh sách nước](https://ai.google.dev/gemini-api/docs/available-regions). Ở bậc này Google dùng nội dung gửi lên để cải thiện sản phẩm, người duyệt có thể đọc ([điều khoản](https://ai.google.dev/gemini-api/terms)), nên không gửi dữ liệu khách thật |

Đo trên emulator không nói được độ trễ mạng thật hay tiền lượt đọc (suy luận). Emulator cũng khác bản thật: "does not currently implement all transaction behavior seen in production", "does not track compound indexes", "does not enforce all limits enforced in production" ([docs](https://firebase.google.com/docs/emulator-suite/connect_firestore), mục cuối). Emulator Firestore cần Java 25 trở lên; máy anh hiện chưa có Java.

### Ba phương án

| | A. Chỉ AWS | **B. Một bài Firestore, sau AWS (em chọn)** | C. Chạy song song |
|---|---|---|---|
| Làm gì | Viết đủ 7 bài Amplify, không đụng Google | Một bài ghép câu hỏi của bài 3 và bài 4, dựng lại trên Firestore emulator | Series Firebase riêng, vào GDG, dự Agents for Impact ngay từ tháng 1 |
| Công thêm | Không | Thấp nhất trong các hướng Google: dùng lại giao diện, dữ liệu hai quán và cách đo; viết mới lớp dữ liệu, luật bảo mật và test | Cao: thêm series, kênh và sự kiện |
| Được gì | Hồ sơ AWS tập trung nhất | Một bài so sánh có số đo trên emulator và bằng chứng Google đầu tiên | Vào hệ Google sớm hơn |
| Mất gì | Chưa có bằng chứng Google | Lùi một bài AWS sau tháng 1 | Tranh thời gian đúng lúc đơn AWS có thể mở |
| Đúng luật repo | Đúng | Đúng: có góc kỹ thuật thật, làm sau khi khép việc trước | Vi phạm luật một việc mỗi lúc |

**Cách làm phương án B:**
1. Điều kiện bắt đầu: đơn AWS đã nộp **và** bài 4 đã đăng. Nếu đơn AWS mở muộn thì bài này cũng lùi.
2. Đề bài: "Cùng một màn hình bếp: hỏi lại định kỳ trên Amplify Gen 3, được đẩy về trên Firestore". Đo số request, trạng thái khi mất mạng rồi có lại, và điều app thấy khi quán A hỏi đơn quán B. Bài ghi rõ đây là kết quả trên emulator và không kết luận về độ trễ hay chi phí thật. Muốn có hai số đó thì chạy thêm một lần trên dự án Firebase gói Spark, không cần thẻ nhưng anh phải tự tạo dự án.
3. Trong lúc viết, tham gia nhóm GDG gần anh nhất và nhắn người tổ chức, đề nghị nói 15–20 phút về bài so sánh. GDE cần người giới thiệu, nên viết bài không thôi thì chưa đủ.
4. Đăng ở DEV.to, Viblo và X như thường lệ. Sau đó nhắn biên tập viên Google Cloud - Community, hỏi rõ họ có nhận bài đã đăng nơi khác và bài có AI hỗ trợ viết không.
5. Tám tuần sau khi đăng thì đánh giá. Viết bài Google thứ hai nếu có ít nhất một trong ba điều: bình luận kỹ thuật của người khác, một publication của Google nhận bài, hoặc anh đã nói ở một buổi GDG. Không có điều nào thì dừng hướng Google. Mốc tám tuần là em đề xuất, không dựa trên số liệu.

**Các hướng em loại:** WebSocket trên Cloud Run tốn công hơn và trùng phần API Gateway của bài 4. Bản Gemini của bài 7 (thêm AI) ít khác bản Bedrock. So agent có và không có skill của Firebase thì làm được, nhưng lặp lại bài 5.

## 6. Rủi ro

| Rủi ro | Mức | Cách giữ |
|---|---|---|
| **Loãng định vị.** ADR 0002 chỉ cho mở sang GCP khi có góc kỹ thuật thật | Vừa | Chỉ một bài, và là bài so sánh trên cùng một app |
| **Phạm luật một việc mỗi lúc.** F004 đang làm, F005 (nộp đơn AWS) sắp tới | Cao nếu chọn C | Không mở feature Google trước khi F005 khép |
| **Ảnh hưởng hồ sơ AWS.** Em không thấy nguồn nào nói viết về Google làm giảm điểm. Rủi ro thật là mất thời gian viết lại câu trả lời form | Vừa | Không đưa bài Google vào ba link nộp đơn; không đăng bài chê AWS lúc đang chờ xét |
| **Trùng nội dung.** Medium cảnh báo trang có quá nhiều bản sao không ghi canonical "may be penalized in search engine rankings" | Thấp | Chọn một bản gốc, bản Medium trỏ canonical về đó |
| **Quy định về AI.** Firebase Developers không nhận nội dung AI viết | Cao nếu gửi bài theo quy trình hiện tại | Không gửi, trừ khi anh tự viết |
| **Thêm kênh nhưng ít người đọc.** Tính đến 2026-12-28, 10 bài DEV.to có 152 lượt xem, 9 bài Builder Center có 305 lượt xem | Vừa | Không mở kênh mới trước khi có bài phù hợp |

## 7. Chưa có nguồn

- **Arcade Facilitator:** danh sách nước được làm người dẫn nhóm, và lịch 2027. Trang chính thức không hiện nội dung khi em mở. Một thành viên diễn đàn [nói](https://discuss.google.dev/t/infocus-this-week-google-skills-arcade-june-2026/372554) chỉ người ở Ấn Độ được chọn, nhưng đó không phải lời Google. Nên hỏi điều này trước khi anh chuẩn bị form.
- **Agents for Impact:** thể lệ, nước được dự, mức giải, có cần thẻ không, có nhận dự án làm từ trước không.
- **Credit kèm gói Google AI Pro/Ultra** có áp dụng cho tài khoản ở Việt Nam không.
- **Starter Tier của Google Cloud** có hỗ trợ Việt Nam không.
- **Hai publication trên Medium** có nhận bài đã đăng ở nơi khác không. Google Cloud - Community cũng không nói gì về bài có AI hỗ trợ.
- **Số GDE ở Việt Nam và ai có thể giới thiệu:** lọc "Vietnam" trong [danh bạ](https://me.developers.google.com/communities/experts?location=Vietnam) không ra ai, trong khi Google có giới thiệu một GDE của Việt Nam, nên bộ lọc có thể không khớp cách ghi địa điểm.
- **Thử thách của Google dành riêng cho Việt Nam năm 2027:** tìm không thấy; điều đó không chứng minh là không có.
- **Emulator chạy trọn trên máy anh:** em mới đọc tài liệu, chưa chạy thử.
- **Câu chính thức "không cần thẻ" cho emulator:** tài liệu chỉ nói không cần tạo dự án Firebase và không phát sinh chi phí với dự án `demo-`.

## 8. Quyết định của anh Đức (2026-12-28)

> **Cập nhật cùng ngày:** anh Đức chốt mở rộng ra nhiều nền tảng, bắt đầu bằng đúng bài Firestore bên dưới. Luật mới ở [ADR 0002](../../knowledge/decisions/0002-single-technical-spine.md), bản đồ ở [roadmap/ban-do-nen-tang.html](../../roadmap/ban-do-nen-tang.html). Trang danh sách nhóm của GDG hiện 21 nhóm ở Việt Nam (7 nhóm thành phố, 14 nhóm trường đại học), khác con số 19 mà Google viết ở nguồn [G4].

1. **Chọn phương án B:** đúng một bài so Amplify với Firestore, bắt đầu sau khi đã nộp đơn AWS Community Builders **và** đăng bài 4 của series màn hình bếp. Mục chờ: F014 trong `feature_list.json`.
2. **Agents for Impact:** khi có thể lệ thì đọc và báo anh; mặc định bỏ qua nếu trùng lúc nộp đơn AWS. Theo dõi ở [lịch mở đơn](../../roadmap/application-calendar.md).
3. **Champion Innovators:** sửa các file còn coi đây là chương trình riêng. Đã sửa ngày 2026-12-28.
