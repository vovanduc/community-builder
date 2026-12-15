---
description: Use when a draft is ready for an X package, or the person asks for the content-ops checklist. Returns a file plan. Does not write files or publish.
---

# Content ops

Use this when the person says a draft under `content/drafts/` is ready for X.

1. Call `read_journey` on the draft path and on `knowledge/runbooks/x-publish.md`.
2. Propose this folder, with today's date and a short slug: `content/x/<yyyy-mm-dd>-<slug>/`.
3. List the files to add, matching `content/x/2026-10-24-stage-drop-part-1/`:
   - `article.md` — short paragraphs, one bold key line per section, fenced code, image markers
   - `article.html` — pandoc HTML for the X Article editor
   - `posts.md` — teaser, pinned video post, Vietnamese quote post, vertical video post, decisions thread
   - `cover.png` at 1500×600
   - a 40–60s demo video in 16:9 and 9:16 only when a live demo exists
4. State the checks the person will run: every link in `posts.md` returns HTTP 200, videos are H.264/AAC mp4, `./init.sh` prints BASELINE OK.
5. Stop. Say that publishing and opening a pull request need the person's explicit approval, and that this agent does not do either.
