# Community Guide

Agent SDK project that studies this repo. It is the code-defined version of the Content Ops bot in [the Grok Bot handoff](../../knowledge/runbooks/grok-bot-handoff.md).

It can read journey files, save a study note, delegate research, tag a takeaway, and explain its own layout. It does not publish, push, or open a pull request.

The runbook is [agent-sdk-community-guide](../../knowledge/runbooks/agent-sdk-community-guide.md).

## Test it locally

From this directory, with Node 22.13 or newer:

```bash
npx @grok/agent-sdk validate
npx @grok/agent-sdk info --json
npx @grok/agent-sdk tool call read_journey --input '{}'
npm run check
npx @grok/agent-sdk dev
```

`dev` serves the playground at `http://127.0.0.1:3000/playground`. A model turn needs a Cursor credential (`npx @grok/agent-sdk login` in your terminal).

```bash
npx @grok/agent-sdk run --message "Feature nào đang in-progress?"
npx @grok/agent-sdk eval
```

The Monday schedule does not fire under `dev`. Dispatch it from the playground or `POST /v1/dev/schedules/monday-digest` on the local server.

## Deploy it

Deploy from your own terminal so the alias token is not printed into a chat log.

1. `npx @grok/agent-sdk validate`
2. `npx @grok/agent-sdk deploy --dry-run`
3. `npx @grok/agent-sdk deploy`
4. Save the alias token in a password manager.
5. `npx @grok/agent-sdk session create --slug community-guide --message "Feature nào đang in-progress?" --wait`

Manage the agent at https://cursor.com/dashboard/deployed-agents.

Hosted runs do not contain the journey checkout unless `COMMUNITY_BUILDER_ROOT` points at one. Local runs find it by walking up from this project.
