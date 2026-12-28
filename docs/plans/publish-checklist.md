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
8. **No internal notes or promises in the body** — no "canonical"/"coming soon"/"Vietnamese version planned" footers; they need revisiting later. Links to versions that are already live are required: see rule 10.
9. **Voice pass (added 2026-12-21)** — after the fact review, run an editor pass against [knowledge/gotchas/ai-voice.md](../../knowledge/gotchas/ai-voice.md). EN must pass `python3 checks/ai_tells.py <file>` and VI must have no P0 flags from `vi_scan.py scan`. Run `vi_scan.py verify <before> <after>` on both, so numbers, URLs and code stay unchanged.

10. **Links to every other platform (added 2026-12-28)** — each version ends with a section linking to the same post on every other platform where it is live (DEV.to, Viblo, X Article, and AWS Builder Center for AWS posts). Add the missing links to earlier versions after the last platform is published. Steps: [article-pipeline](../../knowledge/runbooks/article-pipeline.md) step 10.

## Publish mechanics

- Prefer `DEV_TO_API_KEY` → `POST https://dev.to/api/articles` with `{ article: { title, published: false, body_markdown, tags } }`. Strip the internal frontmatter and the H1 (DEV.to renders the title).
- The POST/PUT response carries `body_html`: check for `<pre data-lang="mermaid">` there. `GET /api/articles/{id}` returns 404 while the post is unpublished; `GET /api/articles/me/unpublished` returns its `body_markdown`.
- User reviews the preview URL → `PUT https://dev.to/api/articles/{id}` with `{ article: { published: true } }`. Never paste the API key into a tracked file.
- Else box browser: sign in (user), paste markdown from the draft file, publish live.
- Record live URL back into draft frontmatter + `progress.md` + `content/index.md`.

## After publish

- Update draft `status: published` + `url: …`
- Mark content/index.md row with live link
- Track stats weekly: `DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py` appends a row to `evidence/blog/devto-stats.csv`. Then run `python3 checks/devto_stats_sync.py --write` so README.md, evidence/index.md, and the DEV.to evidence file match the CSV. `./init.sh` fails if they do not.
- Viblo VI is a **later** task — do not auto-publish VI in the same turn unless user asks. Viblo does **not** render mermaid (verified 2026-10-06 on Part 1: fences stay as code) → render PNGs with `npx -y @mermaid-js/mermaid-cli -i x.mmd -o content/drafts/assets/<slug>.png -s 2 -b white`; user drags them into the Viblo editor in place of each mermaid block. Check the post via `https://api.viblo.asia/posts/<hash>` (`status`, `contents`); the HTML page can serve a stale cache.
