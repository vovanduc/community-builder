# Community Builder Journey

A working system for helping developers in Vietnam take their products to the cloud and build AI into them — build cloud-native, operate them reliably — not stop at a demo.

**One line:** *The person who helps Vietnamese developers take products to the cloud and build AI into them, not just demos.*

Badges (AWS Community Builders and others) are a consequence of that work, not the goal. The spine is AWS-first, then the same evidence is reused for Google, Microsoft, Cloudflare, and related programs. Author: Duc Vo (Vo Van Duc), Ho Chi Minh City, DCNET. Public handles used in this repo: GitHub [`vovanduc`](https://github.com/vovanduc), X [`@leebin89`](https://x.com/leebin89).

This repository holds the plan, the writing, and the evidence. It is not the product code. The product demo lives in [`stage-drop`](https://github.com/vovanduc/stage-drop).

---

## What this repo is

1. **Roadmap** — one technical spine, easy to hard, AWS-first then wider. See [`roadmap/roadmap.md`](roadmap/roadmap.md).
2. **Content engine** — one piece becomes three layers: a technical post, a runnable demo repo, and a talk or short clip. Drafts live in `content/`.
3. **Evidence locker** — every post, demo, talk, application, and metric has a dated record in `evidence/`, so an application is assembly, not a hunt.
4. **Application calendar** — which programs take applications, which are invite-only, and what has actually been submitted. See [`roadmap/application-calendar.md`](roadmap/application-calendar.md). Dates there were checked against official pages; re-check before applying.
5. **Knowledge layer** — durable notes in Open Knowledge Format (OKF): domain facts, decisions, runbooks, gotchas. Start at [`knowledge/index.md`](knowledge/index.md).

State lives in files: `feature_list.json` (one feature in progress), `progress.md`, `session-handoff.md`. `./init.sh` checks that the required files exist, the JSON is valid, and internal Markdown links resolve.

## Grok Bot as the community ops desk

Day-to-day ops are written down for Grok Bot in [`knowledge/runbooks/grok-bot-handoff.md`](knowledge/runbooks/grok-bot-handoff.md) (2026-10-24). Two bots share the desk:

| Bot | Job | Does not do |
|---|---|---|
| **Content Ops** | Reads the repo rules, drafts the X package for a post, updates state on a branch, opens a pull request | Publish, post, reply, DM, or email |
| **X Radar** | Reads public X, suggests reply targets (`reply-targets`), compiles weekly metrics (`weekly-metrics`) | Reply or post on its own |

A person approves every publish and every merge. The handoff text is explicit: never publish without an approval card, never push to `master`, open a pull request instead, and do not put secrets in files. Routines may auto-review read-only work. Posting, email, and opening a pull request stay manual. The same rule is in the publish checklist: no auto-publish.

X ([`@leebin89`](https://x.com/leebin89)) is the primary distribution channel from 2026-10-24 ([ADR 0005](knowledge/decisions/0005-x-first-distribution.md)). DEV.to keeps the English article. Viblo keeps the Vietnamese article.

## stage-drop series

The in-progress content feature (F004) is a four-part teardown of Cloudflare Drop and an open-source clone:

| Part | Topic | State in this repo |
|---|---|---|
| 1 | Tear down Drop and build a portable clone (local + Pages) | Published |
| 2 | Cloudflare Workers lab (R2 / KV) | Lab live 2026-10-01; [EN](content/drafts/2026-12-07-stage-drop-bai-2-en.md) / [VI](content/drafts/2026-12-07-stage-drop-bai-2-vi.md) drafts, not published |
| 3 | AWS serverless comparison | Planned |
| 4 | Agent-first: `llms.txt`, API, MCP | Planned |

**Part 1 is public in three places:**

- English, DEV.to, published 2026-10-06: [Instant static staging without an account: tearing down Cloudflare Drop and building stage-drop](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep) (DEV.to id `4805499`).
- Vietnamese, Viblo, published 2026-10-06: [Staging web tĩnh tức thì, không cần tài khoản](https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr).
- English X Article, published 2026-10-24: [I rebuilt Cloudflare Drop in a weekend. Here's what "no account" really costs.](https://x.com/leebin89/article/2113839004202520780).

Code and lab:

- Repo: https://github.com/vovanduc/stage-drop
- GitHub Pages (redirect to the repo, cut over 2026-10-01): https://vovanduc.github.io/stage-drop/
- Live lab, health checked 2026-10-01 and again 2026-12-07 (`{"ok":true}`): https://lab.vovanduc.tech/stage-drop/

## Weekly evidence

Metrics are copied from the platform into `evidence/`, with the date of the snapshot. This README does not invent later numbers.

DEV.to article `4805499`. This table is generated from [`evidence/blog/devto-stats.csv`](evidence/blog/devto-stats.csv). After a new CSV row, run `python3 checks/devto_stats_sync.py --write` (`./init.sh` fails if the table is still the old one):

<!-- devto-stats:begin -->
| Snapshot | Views | Reactions | Comments |
|---|---:|---:|---:|
| 2026-10-06 | 0 | 0 | 0 |
| 2026-10-08 | 14 | 0 | 0 |
| 2026-10-27 | 44 | 0 | 0 |
| 2026-11-09 | 44 | 0 | 0 |
| 2026-11-11 | 44 | 0 | 0 |
| 2026-11-16 | 44 | 0 | 0 |
| 2026-11-23 | 54 | 0 | 0 |
| 2026-11-30 | 54 | 0 | 0 |
| 2026-12-07 | 54 | 0 | 0 |
| 2026-12-14 | 54 | 0 | 0 |
| 2026-12-21 | 54 | 0 | 0 |
<!-- devto-stats:end -->

Viblo, counted by hand on 2026-10-08 ([`evidence/blog/2026-10-06-stage-drop-part-1-viblo.md`](evidence/blog/2026-10-06-stage-drop-part-1-viblo.md)): 20 views, 0 points, 0 clips, 0 comments. Not rechecked after that date in this repo.

X Article: published 2026-10-24. This repo records that the URL returned HTTP 200 that day. It does not record a view count.

The weekly habit (requested 2026-10-06) is: pull DEV.to stats into the CSV, update the impact column in `evidence/index.md`, read Viblo on the post page, and read X Analytics separately. The API key stays in the local keychain, not in git.

## Application roadmap

[`roadmap/roadmap.md`](roadmap/roadmap.md) is the path: a public portfolio, then 3–4 technical posts with real demos, then apply to Community Builder programs, starting with AWS. Invite-only titles (GitHub Stars, AWS Heroes, GDE) are treated as outcomes, not applications.

[`roadmap/application-calendar.md`](roadmap/application-calendar.md) (updated 2026-10-31) is the tracker. Submitted and still waiting, as recorded — none of these are acceptances:

- AWS Community Builders waitlist, 2026-07-16. Next window noted as early January 2027.
- Cloudflare Developer Expert, submitted 2026-07-20 (rolling).
- Cloudflare Ambassador, submitted 2026-08-17.
- Devin (Windsurf/Cognition) Ambassador, submitted 2026-09-14.
- SpaceXSI Ambassador, submitted about 2026-10-29.
- Grok for Builders, submitted 2026-10-31, role Builder or creator, work link this repo. https://grok.com/builders

## Repo map

```
community-builder/
├── README.md                  # this file
├── LICENSE                    # MIT, Copyright 2026 Vo Van Duc
├── CLAUDE.md                  # how an agent should work in this repo
├── feature_list.json          # features; one in-progress at a time
├── progress.md                # verified state
├── session-handoff.md         # what the next session should pick up
├── init.sh                    # baseline check
├── roadmap/                   # path + application calendar
├── tracker/                   # Community_Builder_Tracker.xlsx
├── content/                   # drafts, intake notes, X packages
│   ├── drafts/                # long EN/VI drafts
│   ├── intake/                # source analysis before writing
│   └── x/                     # per-post X package (article, video, posts)
├── evidence/                  # dated proof: posts, stats, applications
├── knowledge/                 # OKF: domain, decisions, runbooks, gotchas
├── docs/
│   ├── specs/                 # design intent
│   └── plans/                 # publish plans and checklists
└── agents/community-guide/    # Agent SDK — coded Content Ops (does not publish)
```

## License

[MIT](LICENSE). Copyright (c) 2026 Vo Van Duc. The permission text matches [stage-drop](https://github.com/vovanduc/stage-drop/blob/master/LICENSE).

---

# Hành trình Community Builder

Hệ thống để giúp dev Việt Nam đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy — không dừng ở demo.

**Một câu:** *Người giúp dev Việt Nam đưa sản phẩm lên cloud và kết hợp AI — không chỉ demo.*

Danh hiệu (AWS Community Builders và các chương trình khác) là hệ quả, không phải mục tiêu. Xương sống là AWS trước, rồi dùng lại cùng bằng chứng cho Google, Microsoft, Cloudflare và các chương trình liên quan. Tác giả: Duc Vo (Vo Van Duc), Thành phố Hồ Chí Minh, DCNET. Handle công khai trong repo: GitHub [`vovanduc`](https://github.com/vovanduc), X [`@leebin89`](https://x.com/leebin89).

Repo này giữ kế hoạch, bài viết và bằng chứng. Đây không phải code sản phẩm. Demo nằm ở [`stage-drop`](https://github.com/vovanduc/stage-drop).

---

## Repo này dùng để làm gì

1. **Lộ trình** — một xương sống kỹ thuật, dễ đến khó, AWS trước rồi mới mở rộng. Xem [`roadmap/roadmap.md`](roadmap/roadmap.md).
2. **Content engine** — một nội dung thành ba lớp: bài kỹ thuật, repo demo chạy được, talk hoặc clip ngắn. Bản nháp ở `content/`.
3. **Kho bằng chứng** — mỗi bài, demo, talk, đơn và số liệu có bản ghi kèm ngày trong `evidence/`. Nộp đơn là việc gom, không phải đi tìm.
4. **Lịch mở đơn** — chương trình nào nộp được, chương trình nào chỉ được mời, và đơn nào đã gửi. Xem [`roadmap/application-calendar.md`](roadmap/application-calendar.md). Ngày trong file đã đối với trang chính thức; kiểm tra lại trước khi nộp.
5. **Lớp tri thức** — ghi chú lâu bền theo Open Knowledge Format (OKF): domain, quyết định, runbook, gotcha. Bắt đầu ở [`knowledge/index.md`](knowledge/index.md).

Trạng thái nằm ở file: `feature_list.json` (một feature đang làm), `progress.md`, `session-handoff.md`. `./init.sh` kiểm tra file bắt buộc, JSON hợp lệ, và link Markdown nội bộ.

## Grok Bot là bàn vận hành cộng đồng

Việc hằng ngày được viết sẵn cho Grok Bot trong [`knowledge/runbooks/grok-bot-handoff.md`](knowledge/runbooks/grok-bot-handoff.md) (2026-10-24). Hai bot chia bàn:

| Bot | Việc | Không làm |
|---|---|---|
| **Content Ops** | Đọc luật repo, soạn gói bài cho X, cập nhật state trên nhánh, mở pull request | Đăng bài, reply, DM, email |
| **X Radar** | Đọc X công khai, gợi ý chỗ reply (`reply-targets`), gom số liệu tuần (`weekly-metrics`) | Tự reply hoặc tự đăng |

Người duyệt mọi lần đăng và mọi lần merge. Lời bàn giao nói rõ: không đăng khi chưa có thẻ duyệt, không push lên `master`, mở pull request thay vào đó, không ghi secret vào file. Routine có thể tự duyệt việc chỉ đọc. Đăng bài, gửi mail và mở pull request vẫn phải duyệt tay. Checklist xuất bản cũng ghi: không auto-publish.

X ([`@leebin89`](https://x.com/leebin89)) là kênh phân phối chính từ 2026-10-24 ([ADR 0005](knowledge/decisions/0005-x-first-distribution.md)). DEV.to giữ bài tiếng Anh. Viblo giữ bài tiếng Việt.

## Series stage-drop

Feature nội dung đang làm (F004) là series bốn phần: mổ xẻ Cloudflare Drop và dựng bản clone mã nguồn mở.

| Phần | Chủ đề | Trạng thái trong repo này |
|---|---|---|
| 1 | Mổ Drop và dựng clone chạy được (local + Pages) | Đã đăng |
| 2 | Lab Cloudflare Workers (R2 / KV) | Lab sống 2026-10-01; nháp [EN](content/drafts/2026-12-07-stage-drop-bai-2-en.md) / [VI](content/drafts/2026-12-07-stage-drop-bai-2-vi.md), chưa đăng |
| 3 | So sánh AWS serverless | Kế hoạch |
| 4 | Agent-first: `llms.txt`, API, MCP | Kế hoạch |

**Phần 1 đã công khai ở ba nơi:**

- Tiếng Anh, DEV.to, đăng 2026-10-06: [Instant static staging without an account: tearing down Cloudflare Drop and building stage-drop](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep) (DEV.to id `4805499`).
- Tiếng Việt, Viblo, đăng 2026-10-06: [Staging web tĩnh tức thì, không cần tài khoản](https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr).
- X Article tiếng Anh, đăng 2026-10-24: [I rebuilt Cloudflare Drop in a weekend. Here's what "no account" really costs.](https://x.com/leebin89/article/2113839004202520780).

Code và lab:

- Repo: https://github.com/vovanduc/stage-drop
- GitHub Pages (redirect về repo, chuyển 2026-10-01): https://vovanduc.github.io/stage-drop/
- Lab thật, health kiểm 2026-10-01 và lại 2026-12-07 (`{"ok":true}`): https://lab.vovanduc.tech/stage-drop/

## Bằng chứng hằng tuần

Số liệu được chép từ nền tảng vào `evidence/`, kèm ngày snapshot. README này không bịa số mới hơn.

Bài DEV.to `4805499`. Bảng này sinh từ [`evidence/blog/devto-stats.csv`](evidence/blog/devto-stats.csv). Sau mỗi dòng CSV mới, chạy `python3 checks/devto_stats_sync.py --write` (`./init.sh` fail nếu bảng còn số cũ):

<!-- devto-stats:begin -->
| Snapshot | Views | Reactions | Comments |
|---|---:|---:|---:|
| 2026-10-06 | 0 | 0 | 0 |
| 2026-10-08 | 14 | 0 | 0 |
| 2026-10-27 | 44 | 0 | 0 |
| 2026-11-09 | 44 | 0 | 0 |
| 2026-11-11 | 44 | 0 | 0 |
| 2026-11-16 | 44 | 0 | 0 |
| 2026-11-23 | 54 | 0 | 0 |
| 2026-11-30 | 54 | 0 | 0 |
| 2026-12-07 | 54 | 0 | 0 |
| 2026-12-14 | 54 | 0 | 0 |
| 2026-12-21 | 54 | 0 | 0 |
<!-- devto-stats:end -->

Viblo, đếm tay ngày 2026-10-08 ([`evidence/blog/2026-10-06-stage-drop-part-1-viblo.md`](evidence/blog/2026-10-06-stage-drop-part-1-viblo.md)): 20 views, 0 points, 0 clips, 0 comments. Repo này không có lần đếm lại sau ngày đó.

X Article: đăng 2026-10-24. Repo ghi URL trả HTTP 200 trong ngày. Repo không ghi số view.

Thói quen tuần (yêu cầu 2026-10-06): kéo stats DEV.to vào CSV, cập nhật cột tác động trong `evidence/index.md`, đọc Viblo trên trang bài, và đọc X Analytics riêng. API key nằm trong keychain máy, không nằm trong git.

## Lộ trình nộp đơn

[`roadmap/roadmap.md`](roadmap/roadmap.md) là đường đi: portfolio công khai, rồi 3–4 bài kỹ thuật có demo thật, rồi nộp các chương trình Community Builder, bắt đầu từ AWS. Danh hiệu chỉ-được-mời (GitHub Stars, AWS Heroes, GDE) được coi là hệ quả, không phải đơn nộp.

[`roadmap/application-calendar.md`](roadmap/application-calendar.md) (cập nhật 2026-10-31) là bảng theo dõi. Đã nộp và còn chờ, đúng như đã ghi — không mục nào dưới đây là thư chấp thuận:

- Waitlist AWS Community Builders, 2026-07-16. Đợt sau ghi trong lịch là đầu tháng 1/2027.
- Cloudflare Developer Expert, nộp 2026-07-20 (rolling).
- Cloudflare Ambassador, nộp 2026-08-17.
- Devin (Windsurf/Cognition) Ambassador, nộp 2026-09-14.
- SpaceXSI Ambassador, nộp khoảng 2026-10-29.
- Grok for Builders, nộp 2026-10-31, vai trò Builder or creator, link việc là repo này. https://grok.com/builders

## Bản đồ repo

```
community-builder/
├── README.md                  # file này
├── LICENSE                    # MIT, Copyright 2026 Vo Van Duc
├── CLAUDE.md                  # cách agent làm việc trong repo
├── feature_list.json          # feature; một việc in-progress
├── progress.md                # trạng thái đã kiểm
├── session-handoff.md         # việc phiên sau nên nhận
├── init.sh                    # kiểm baseline
├── roadmap/                   # lộ trình + lịch mở đơn
├── tracker/                   # Community_Builder_Tracker.xlsx
├── content/                   # nháp, intake, gói X
│   ├── drafts/                # bản EN/VI dài
│   ├── intake/                # phân tích nguồn trước khi viết
│   └── x/                     # gói X từng bài (article, video, posts)
├── evidence/                  # bằng chứng có ngày: bài, số liệu, đơn
├── knowledge/                 # OKF: domain, decisions, runbooks, gotchas
├── docs/
│   ├── specs/                 # ý thiết kế
│   └── plans/                 # kế hoạch đăng và checklist
└── agents/community-guide/    # Agent SDK — bản code của Content Ops (không đăng bài)
```

## Giấy phép

[MIT](LICENSE). Copyright (c) 2026 Vo Van Duc. Phần cho phép dùng lại trùng với [stage-drop](https://github.com/vovanduc/stage-drop/blob/master/LICENSE).
