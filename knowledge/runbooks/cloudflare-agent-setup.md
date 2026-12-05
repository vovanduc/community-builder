# Runbook — Cloudflare agent setup (portable)

**Updated:** 2026-09-23

## Purpose
One place to point any agent (Claude, OpenCode/OMP, Orca, Cursor, Windsurf, Codex, …) at Cloudflare’s official agent tooling — **not** locked to a single IDE plugin.

## Source of truth
1. Official Cloudflare prompt: https://developers.cloudflare.com/agent-setup/prompt.md
2. Project doc (stage-drop): https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md

## Skills
```bash
npx -y skills add cloudflare/skills --skill '*' --yes --global
```
→ lands in `~/.agents/skills/`

## MCP URLs (register in your agent’s config)
| Name | URL |
|------|-----|
| cloudflare | https://mcp.cloudflare.com/mcp |
| cloudflare-docs | https://docs.mcp.cloudflare.com/mcp |
| cloudflare-bindings | https://bindings.mcp.cloudflare.com/mcp |
| cloudflare-builds | https://builds.mcp.cloudflare.com/mcp |
| cloudflare-observability | https://observability.mcp.cloudflare.com/mcp |

Host-specific JSON/CLI snippets: follow the official prompt (do not invent Cursor-only plugins as primary).

## Account note (2026-09-23)
Connected account <cloudflare-account-email>: **0 Workers**; zone **vovanduc.tech not on account yet**. Wrangler in-repo + lab `lab.vovanduc.tech/stage-drop/` = bài #2.

## Related
- Plan: [docs/plans/2026-09-23-bai-1-stage-drop.md](../../docs/plans/2026-09-23-bai-1-stage-drop.md)
- Skills repo: https://github.com/cloudflare/skills
