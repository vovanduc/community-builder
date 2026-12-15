---
type: runbook
title: Community Guide — Agent SDK trong repo này
description: Cách chạy và đọc agents/community-guide, bản code của Grok Bot Content Ops. Agent này học journey và giải thích SDK. Nó không đăng bài.
tags: [runbook, agent-sdk, grok-bot, learning]
timestamp: 2026-11-24T00:00:00Z
verified: 2026-11-24 (validate 0 diagnostics, tsc ok, tool read_journey và save_note; model turn chưa có Cursor credential)
---
# Việc của agent
Community Guide trả lời câu hỏi về journey (feature, progress, evidence) và chỉ cho từng file của chính nó. Định vị và luật repo giữ nguyên: một feature `in-progress`, sự thật nằm trong file, không bịa số.

Nó không thay app Grok Bot. App đó vẫn cấu hình bằng chat ([grok-bot-handoff](grok-bot-handoff.md)). Quyết định tách hai đường: [ADR 0006](../decisions/0006-agent-sdk-guide.md).

# Bản đồ — khái niệm Grok Bot sang file
| Ý Grok Bot | File | Ghi chú |
| --- | --- | --- |
| Lời dặn bot | `bot/instructions.md` | Luôn có trong prompt |
| Model | `bot/agent.ts` | `grok-4.7`, `reasoning_effort=high`, `fast=true` |
| Skill | `bot/skills/content-ops/`, `bot/skills/sdk-tour/` | Model chỉ đọc khi mô tả khớp |
| Routine thứ Hai 09:00 Asia/Ho_Chi_Minh | `bot/schedules/monday-digest.md` | Cron `0 2 * * 1` UTC. `dev` không tự chạy |
| Nhắc lại một hội thoại | `builtinTools.reminders` và `bot/reminders/draft_recheck.ts` | Prompt reminder khác named handler |
| Đọc repo | `bot/tools/read_journey.ts` | Chỉ `.md` và `.json` trong checkout; chặn `..` |
| Ghi nhớ một ý | `bot/tools/save_note.ts` | `ctx.host.kv`, khoá `note:<slug>` |
| Nhật ký mọi turn | `bot/hooks/memory.ts` | File `memory/journal.jsonl` trong workspace |
| Hook tự viết | `bot/hooks/study.ts` | Ghi `study:last-turn`, bỏ qua eval |
| Kết quả bền | `bot/artifacts.ts` | Kind `study-note`, tool `tag_artifact` |
| Chuyên gia đọc nhiều file | `bot/subagents/researcher/` | Parent gọi bằng tool `task` |
| Inbox HTTP | `bot/channels/study.ts` | `POST /v1/channels/study/ask`, chỉ loopback, trả 202 |
| Bài kiểm | `evals/smoke.eval.ts` | Phải gọi `read_journey` và nhắc F004 |

File tool của harness (`read`, `grep`, `glob`, `ls`) chỉ thấy workspace của session, kể cả `bot/sandbox/workspace/SDK-MAP.md`. Checkout journey chỉ đi qua `read_journey`.

# Chưa gắn
- Slack, Teams, GitHub, GitLab, Bitbucket, PagerDuty. Cần tài khoản và skill setup tương ứng trên https://cursor.com/docs/agent-sdk.
- MCP. Khi có URL, thêm một file trong `bot/mcp-connections/`. File account không được đặt tên `cursor.ts`.
- Shell, edit, delete. Bật shell thì turn đọc được credential trên host.
- Deploy. Chưa chạy.

# Chạy local
Cần Node 22.13 trở lên. Trong `agents/community-guide`:

```bash
npx @grok/agent-sdk validate
npx @grok/agent-sdk info --json
npx @grok/agent-sdk tool call read_journey --input '{}'
npm run check
npx @grok/agent-sdk dev
```

Playground: `http://127.0.0.1:3000/playground`.

Model turn cần credential. Trong terminal của bạn:

```bash
npx @grok/agent-sdk login
npx @grok/agent-sdk run --message "Feature nào đang in-progress?"
npx @grok/agent-sdk eval
```

Lịch thứ Hai không tự chạy khi `dev`. Bấm dispatch trong playground, hoặc `POST /v1/dev/schedules/monday-digest` trên server local.

Checkout được tìm bằng cách đi lên từ project cho tới khi thấy `feature_list.json`. Máy khác: đặt `COMMUNITY_BUILDER_ROOT`.

# Deploy
Làm trong terminal của bạn, để alias token không lọt vào log chat.

1. `npx @grok/agent-sdk validate`
2. `npx @grok/agent-sdk deploy --dry-run`
3. `npx @grok/agent-sdk deploy`
4. Cất alias token vào trình quản lý mật khẩu.
5. `npx @grok/agent-sdk session create --slug community-guide --message "Feature nào đang in-progress?" --wait`

Trang quản lý: https://cursor.com/dashboard/deployed-agents.

Hosted deploy không kèm checkout journey. `read_journey` chỉ thấy repo khi process có cây file đó, hoặc khi `COMMUNITY_BUILDER_ROOT` trỏ tới nó.
