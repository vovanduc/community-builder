---
type: decision
title: 0006 — Community Guide là bản code của Grok Bot Content Ops
status: accepted
date: 2026-11-24
---
# Bối cảnh
App Grok Bot không đọc file cấu hình. Bot, skill và routine được tạo bằng tin nhắn chat ([grok-bot-handoff](../runbooks/grok-bot-handoff.md)). Agent SDK thì ngược lại: hành vi là Markdown và TypeScript trong git, chạy cùng harness với Bugbot.

User muốn một bản đủ bề mặt SDK, gắn vào repo này, để vừa học cách build agent vừa dùng cho journey. Lệnh import `agent-sdk init --from grokbot:…` đã bị gỡ, nên không có đường copy tự động từ app Grok Bot.

# Quyết định
- Dự án nằm tại `agents/community-guide` (slug `community-guide`), package `@grok/agent-sdk` 0.7.2.
- Việc của nó: đọc journey, ghi chú học, giải thích từng file SDK. Nó không đăng bài, không push, không mở pull request.
- App Grok Bot vẫn là đường không-code (tin nhắn dán sẵn). Community Guide là đường version được trong git.
- Shell, edit và delete tắt. Có shell thì file tool đọc được credential trên máy chủ.
- Slack, Teams, GitHub và MCP chưa gắn. Chúng cần tài khoản riêng.
- F004 vẫn là feature nội dung duy nhất đang `in-progress`. F012 là feature agent này và đã khép khi validate xanh.

# Hệ quả
- Runbook vận hành và bản đồ file: [agent-sdk-community-guide](../runbooks/agent-sdk-community-guide.md).
- Model turn cần Cursor credential trên máy người chạy (`agent-sdk login` hoặc `CURSOR_API_KEY`). Validate và tool call không cần key.
- Deploy do người chạy trong terminal của họ. Alias token in một lần, không đưa vào chat.
