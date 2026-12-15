---
type: runbook
title: Chuyển việc hằng ngày sang Grok Bot — tin nhắn dán sẵn
description: Cài và cấu hình Grok Bot (app desktop, đã cài ở /Applications/Grok Bot.app) để tiếp quản việc của repo community-builder. Grok Bot không đọc file cấu hình; Bot, skill và routine đều tạo bằng cách nhắn chat, nên ở đây có sẵn các tin nhắn để dán theo thứ tự.
tags: [runbook, grok-bot, handoff, x, automation]
timestamp: 2026-10-24T00:00:00Z
verified: 2026-10-24 (docs.x.ai/grok-bot/overview, computer-and-apps, skills-routines-and-automations; worker đọc thêm bots, team-bots, security, cursor.com/help/grok-bot/*)
---
# Grok Bot cấu hình được gì
- **Không có file cấu hình.** Bot không tự đọc AGENTS.md, CLAUDE.md hay SKILL.md. Tên Bot và nhiệm vụ đặt qua tin nhắn đầu tiên; skill tạo bằng câu "Save the process … as a skill called …"; routine tạo bằng cách nhắn Bot (tối đa 50 routine mỗi Bot, cách nhau ít nhất 5 phút).
- Bot làm việc trên **một cloud computer chung** (Debian, có git/curl/browser, có sudo). Thư mục `/workspace` được giữ lại qua các lần cập nhật. Package cài bằng apt có thể mất, nên hỏng thì cài lại.
- **Kết nối app** (`Cmd+Shift+M`): GitHub (clone/commit/push repo private), X (cần credit API trên console.x.com cho phần dữ liệu riêng tư), Google, Slack, Notion…
- Bot **đọc X public mà không cần đăng nhập**: search, đọc thread, mentions, trend.
- Tùy chọn: **Settings → Computer → Execution on this computer** cho phép Bot đọc/ghi thẳng file trên Mac. Đặt "Ask every time" để vẫn duyệt từng lần.
- Usage tính vào pool hằng tuần của The X Subscription – Premium; không cần link thêm gì.

# Bước 0: chuẩn bị (5 phút)
1. Mở **Grok Bot.app** → Sign in bằng tài khoản có gói The X Subscription.
2. **Connect apps → GitHub** → cấp quyền repo `vovanduc/community-builder` (private).
3. Repo phải được push lên GitHub thì Bot mới thấy bản mới nhất. Hiện còn thay đổi chưa commit: bảo omp "commit + push" hoặc tự push.
4. (Tùy chọn) Connect apps → X: chỉ cần khi muốn Bot đọc bookmarks/DM/home timeline. Phần này tốn credit API.

# Bước 1: Bot chính "Content Ops" (thay omp cho việc nội dung)
Bấm `Cmd+N` → Create new Bot, đặt tên **Content Ops**, rồi dán:

```
Your job: run my content operation for the repo github.com/vovanduc/community-builder (private; use the GitHub app).

Setup now:
1. Clone it to /workspace/community-builder (pull before every task).
2. Read CLAUDE.md, progress.md, feature_list.json, session-handoff.md and knowledge/index.md. These are the rules of the repo. Follow them exactly: one feature in progress at a time, state lives in files, update progress.md + feature_list.json evidence when you finish something.
3. Read knowledge/runbooks/x-playbook.md and knowledge/decisions/0005-x-first-distribution.md. X (@leebin89) is my primary channel; DEV.to and Viblo keep the full write-up.

Rules:
- Positioning: "helping devs take products to the cloud and build AI into them — not just demos". Facts over hype; cite sources; never invent numbers.
- I write in Vietnamese with you; public posts are English unless I say otherwise (plus one Vietnamese quote post per piece).
- Never publish, post, reply, DM, or email anything without my explicit approval card.
- Never push to master. Work on a branch named grokbot/<yyyy-mm-dd>-<topic> and open a pull request for me.
- Never put secrets in files.

Remember all of this for future work. Reply with a 5-line summary of the current state from progress.md.
```

# Bước 2: Bot "X Radar" (do thám + số liệu)
Tạo Bot mới tên **X Radar**, dán:

```
Your job: help @leebin89 grow on X around: Cloudflare Workers/R2/KV, AWS serverless, shipping AI/LLM apps to production, agent infrastructure. Audience: global devs + Vietnamese devs.

You read public X only (no posting). Every answer is a short list I can act on in 15 minutes.
Remember this job.
```

# Bước 3: skill (dán vào đúng Bot; mỗi khối là một tin nhắn)
**Content Ops → skill `x-package`**
```
Save this as a skill called "x-package".
When: I say a draft in content/drafts/ is ready for X.
Inputs: the draft path; the live demo URL if any.
Steps: create content/x/<yyyy-mm-dd>-<slug>/ following the example content/x/2026-10-24-stage-drop-part-1/: article.md (X Article version: short paragraphs, a bold key line per section, code in fenced blocks (inserted in X via Insert → Code), diagrams as images, [IMAGE]/[VIDEO] markers), article.html (pandoc), posts.md (teaser, pinned video post with links in first reply, Vietnamese quote post, vertical video post on day 2, decisions thread on day 4), cover.png 1500x600, and a 40-60s screen demo video in 16:9 and 9:16 with burned-in captions if there is a live demo.
Validate: every link in posts.md opens (HTTP 200); videos are H.264/AAC mp4; run ./init.sh and it prints BASELINE OK.
Return: the PR link + a 5-line summary.
Approval: opening the PR needs my OK; publishing is never part of this skill.
```

**X Radar → skill `reply-targets`**
```
Save this as a skill called "reply-targets".
Steps: search X for posts from the last 24h about my topics from accounts with real engineering audiences (Cloudflare, AWS, xAI, serverless and AI-infra engineers), skip giveaways, politics and engagement bait. Pick 10 where I can add a concrete fact or experience.
Return: a table: post link | author | why it matters | my reply angle (1 sentence, my voice, no links).
Approval: none needed; you never reply yourself.
```

**X Radar → skill `weekly-metrics`**
```
Save this as a skill called "weekly-metrics".
Steps: read my last 7 days of public posts on X (views, likes, reposts, replies), and the DEV.to article stats if I have attached them. Compare with last week.
Return: a markdown table + 3 lessons + what to post next week. Append the table to evidence/blog/x-weekly.md on a grokbot/ branch and open a PR in github.com/vovanduc/community-builder.
Approval: opening the PR needs my OK.
```

# Bước 4: routine
Nhắn cho **X Radar**:
```
Create a routine: every day at 08:00 Asia/Ho_Chi_Minh run the skill "reply-targets" and send me the result.
Create a routine: every Monday at 09:00 Asia/Ho_Chi_Minh run the skill "weekly-metrics".
```
Approval của routine hết hạn sau khoảng 10 phút. Việc chỉ đọc thì cho phép ở **Settings → General → Auto-review**; việc đăng bài, gửi mail hay mở PR thì **không** tự cho phép.

# Bản code trong repo này
App Grok Bot vẫn dùng các tin nhắn phía trên. Bản version trong git là [Community Guide](agent-sdk-community-guide.md) tại `agents/community-guide` (ADR 0006): cùng việc đọc journey và soạn kế hoạch X, nhưng không đăng bài và không thay app desktop.

# Ranh giới: Bot làm gì, omp làm gì
| Việc | Ai |
|---|---|
| Soạn nháp, dựng gói X, cập nhật state qua PR | Grok Bot (Content Ops) |
| Do thám reply, số liệu tuần, theo dõi chương trình cộng đồng | Grok Bot (X Radar) |
| Đăng chính thức lên X | **Bạn tự bấm**, hoặc omp đăng qua X API sau khi bạn duyệt (xem [x-playbook §8](x-playbook.md)) |
| Việc code nặng hoặc chạm nhiều file (lab stage-drop, Workers) | omp hoặc Cursor/Grok Build |

Bot cũng có thể đăng bằng browser sau khi bạn đăng nhập X cho nó qua "Take Over". Không khuyến nghị: đó là tự động hóa giao diện, chứ không phải API chính thức, nên dễ hỏng khi upload video hay viết Article.
