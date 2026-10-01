# Publish checklist — F004 blog series (DEV.to EN → Viblo VI)

**Locked 2026-10-01** (bài #1 stage-drop). Applies to bài #2 Workers, #3 AWS, #4 agent-first, and later posts.

## Before every publish

1. **Body from repo `.md`** — Canonical draft lives under `community-builder/content/drafts/`. Edit + commit there first; paste that markdown into DEV.to (or POST Articles API). Do not invent a one-off body in the browser.
2. **Mermaid architecture diagrams (required)** — Always include fenced ```mermaid blocks in the post body (request flowchart + state machine at minimum when the product has a lifecycle). Forem/DEV.to renders mermaid natively (~2026-08+). Prefer real mermaid fences over PNG fallbacks unless preview fails. **Do not skip diagrams** on later posts (bài #2 Workers, #3 AWS, etc.).
3. **Tip section = two links only**
   - https://vovanduc.github.io/stage-drop/ (Pages → GitHub repo redirect)
   - https://lab.vovanduc.tech/stage-drop/ (live lab demo)
   - Optional health: https://lab.vovanduc.tech/stage-drop/health
   - **Do not** promote a separate Pages landing essay (intro landing retired).
4. **Lab facts stay accurate** — R2 blobs + KV keys `meta:` / `claim:` / `exp:`; TTL 60 min; cron `*/5`; Worker base `lab.vovanduc.tech/stage-drop/`.
5. **Hub then spoke** — Publish **DEV.to EN first** (temporary canonical), then **Viblo VI**. Do not reverse that order without an explicit PO decision.
6. **Tags** — DEV.to max 4. Prefer: `cloudflare`, `workers`, `typescript`, `opensource` (adjust per bài).
7. **No Worker/code drive-by** — Blog publish must not change Worker runtime unless the post’s milestone explicitly includes a deploy.

## Publish mechanics

- Prefer `DEV_TO_API_KEY` → `POST https://dev.to/api/articles` with `{ article: { title, published: true, body_markdown, tags } }`.
- Else box browser: sign in (user), paste markdown from the draft file, publish live.
- Record live URL back into draft frontmatter + `progress.md` + `content/index.md`.

## After publish

- Update draft `status: published` + `url: …`
- Mark content/index.md row with live link
- Viblo VI is a **later** task — do not auto-publish VI in the same turn unless user asks
