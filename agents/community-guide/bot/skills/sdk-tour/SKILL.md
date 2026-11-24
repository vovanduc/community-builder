---
description: Use when the person asks how this agent is built, how Agent SDK files map to Grok Bot, or which surfaces are wired. Explains the project. Does not change it.
---

# SDK tour

Answer from this map. Official pages live under https://cursor.com/docs/agent-sdk. Do not paste long doc pages.

| Grok Bot idea | File in this project | What it does |
| --- | --- | --- |
| Bot instructions | `bot/instructions.md` | Always-on prompt |
| Model | `bot/agent.ts` | `grok-4.7`, high reasoning, fast |
| Skill | `bot/skills/*/SKILL.md` | Loaded only when the task matches the description |
| Routine | `bot/schedules/monday-digest.md` | Monday 09:00 Asia/Ho_Chi_Minh. Dev serve does not fire it |
| Follow-up | `builtinTools.reminders` and `bot/reminders/draft_recheck.ts` | Prompt reminders vs a named handler |
| Read the repo | `bot/tools/read_journey.ts` | Guarded read of the journey checkout |
| Memory | `bot/hooks/memory.ts` plus `bot/tools/save_note.ts` | Journal file, and one kv note |
| Observe a turn | `bot/hooks/study.ts` | Writes `study:last-turn` after a live turn |
| Durable output | `bot/artifacts.ts` | Kind `study-note`, model tool `tag_artifact` |
| Specialist | `bot/subagents/researcher/` | Parent delegates with the `task` tool |
| Custom inbox | `bot/channels/study.ts` | `POST /v1/channels/study/ask`, loopback, returns 202 |
| Test | `evals/smoke.eval.ts` | One turn must call `read_journey` |

Not wired, on purpose:

- Slack, Teams, GitHub, GitLab, Bitbucket, and PagerDuty need accounts and the matching setup skill. Do not invent tokens.
- No MCP connection until there is a server URL. An account connection file must not be named `cursor.ts`.
- Shell, edit, and delete stay off so a turn cannot read host credentials or change the repo.
- Deploy is a separate step the person runs in their own terminal. Do not deploy from a chat turn.

Harness file tools (`read`, `grep`, `glob`, `ls`) see the session workspace, including `bot/sandbox/workspace/`. `read_journey` sees the journey checkout. Those are different trees.
