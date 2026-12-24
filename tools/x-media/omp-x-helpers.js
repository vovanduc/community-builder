// X Article + post helpers for omp eval. Open a headed tab named "xpost" and log in first, then:
//   await (await import("<repo>/tools/x-media/omp-x-helpers.js")).setup(browser)
// Flow per part: xBuildArticle(part) -> check -> xPublishArticle() (same session, no reload) -> xFx(id) -> xPostsAfterArticle(part, articleUrl)
export async function setup(browser) {
  const G = globalThis;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const tab = browser.tab("xpost");
  G.xtab = tab;
  const ROOT = "/Users/vovanduc/Code/community-builder/content/x/2026-12-21-aws-emulator/";
  const WJ = "\u2060";

  G.xInject = async (selector, path, mime) => {
    const b64 = Buffer.from(await Bun.file(path).arrayBuffer()).toString("base64");
    const name = path.split("/").pop();
    return tab.evaluate(([sel, b64, name, mime]) => {
      const input = document.querySelector(sel); if (!input) return "no input";
      const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const file = new File([u8], name, { type: mime });
      const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files;
      input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true }));
      return input.files.length + " " + file.size;
    }, [selector, b64, name, mime]);
  };

  // X turns domain-like words (deploy.sh, DEV.to, lambda.amazonaws.com) and $word into links at display time; a word joiner breaks that.
  G.xSafe = (s) => s
    .replace(/(?<![\/\w.:@-])([A-Za-z0-9_-]+)\.(sh|py|to|md|json|ya?ml|txt|ts|js|mjs|zip|toml|ini|cfg|io|ai|co|me|app|dev|pem|log|env|csv|png|gif|mp4|tf)\b/g, (m, a, b) => a + "." + WJ + b)
    .replace(/(?<![\/\w.:@-])([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.amazonaws)\.(com)\b/g, (m, a, b) => a + "." + WJ + b)
    .replace(/(^|[^\w])\$([A-Za-z_])/g, (m, p, c) => p + "$" + WJ + c);

  G.xParse = async (dir) => {
    let md = await Bun.file(dir + "article.md").text();
    md = md.replace(/^---\n[\s\S]*?\n---\n/, "");
    const title = (md.match(/^\s*# (.*)\n/) || [])[1];
    md = md.replace(/^\s*# .*\n/, "");
    const segs = []; let buf = []; const lines = md.split("\n");
    const flush = () => { const t = buf.join("\n").trim(); if (t) segs.push({ type: "text", md: t }); buf = []; };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]; let m;
      if ((m = l.match(/^\[(VIDEO|IMAGE): (.+)\]$/))) { flush(); segs.push({ type: "media", file: m[2].trim() }); continue; }
      if ((m = l.match(/^\[CODE: (\w+)\]$/))) { flush(); while (i + 1 < lines.length && lines[i + 1].trim() === "") i++; if (!lines[++i].startsWith("```")) throw new Error("fence " + i); const code = []; while (!lines[++i].startsWith("```")) code.push(lines[i]); segs.push({ type: "code", lang: m[1], code: code.join("\n") }); continue; }
      buf.push(l);
    }
    flush();
    for (const s of segs) if (s.type === "text") {
      const p = Bun.spawnSync(["pandoc", "-f", "markdown-smart", "-t", "html", "--wrap=none"], { stdin: Buffer.from(s.md) });
      s.html = p.stdout.toString().replace(/>([^<]+)</g, (m, t) => ">" + G.xSafe(t) + "<"); s.plain = G.xSafe(s.md);
    }
    return { title, segs };
  };

  const focusEnd = () => tab.evaluate(() => { const c = document.querySelector("[data-testid=composer]"); c.focus(); const bl = c.querySelectorAll("[data-block=true]"); const r = document.createRange(); r.selectNodeContents(bl[bl.length - 1]); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  const toEnd = async () => { await focusEnd(); await tab.press("Meta+ArrowDown").catch(() => {}); };
  const paste = (html, plain) => tab.evaluate(([h, p]) => { const c = document.querySelector("[data-testid=composer]"); const dt = new DataTransfer(); dt.setData("text/html", h); dt.setData("text/plain", p); c.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, [html, plain]);
  const waitMedia = async () => { for (let i = 0; i < 120; i++) { if (!(await tab.evaluate(() => /Processing media|Uploading/i.test(document.body.innerText)))) return i; await sleep(1000); } return "timeout"; };
  const clickBtn = (label) => tab.evaluate((label) => { const d = document.querySelector("[role=dialog]"); const b = [...d.querySelectorAll("button,[role=button]")].find(b => b.innerText.trim() === label); if (!b) return false; b.click(); return true; }, label);
  const openInsert = async (item) => { await toEnd(); await tab.click("text/Insert"); await sleep(800); await tab.evaluate((item) => [...document.querySelectorAll("[role=menuitem]")].find(e => e.innerText.trim() === item).click(), item); await sleep(1200); };
  const pickLang = async (lang) => {
    await tab.type("[role=dialog] input", lang === "text" ? "Plain" : lang); await sleep(1200);
    if (lang === "text") return (await clickBtn("Plain Text")) ? "Plain Text" : null;
    return tab.evaluate((lang) => { const d = document.querySelector("[role=dialog]"); const b = [...d.querySelectorAll("button,[role=button]")].find(e => e.innerText.trim().toLowerCase() === lang.toLowerCase()); if (!b) return null; b.click(); return b.innerText.trim(); }, lang);
  };
  const mediaAt = async (dir, file) => {
    await openInsert("Media");
    await tab.evaluate(() => { const ins = [...document.querySelectorAll("input[type=file]")]; const v = ins.find(i => /video|mp4/.test(i.accept)) || ins[ins.length - 1]; v.setAttribute("data-omp", "media"); });
    const r = await G.xInject('input[data-omp="media"]', dir + file, file.endsWith(".mp4") ? "video/mp4" : "image/png");
    await sleep(3000); const w = await waitMedia(); await tab.evaluate(() => document.querySelectorAll("[data-omp]").forEach(e => e.removeAttribute("data-omp"))); return [r, w];
  };
  G.xComposerCheck = () => tab.evaluate(() => { const c = document.querySelector("[data-testid=composer]"); const t = c.innerText; return { words: [...document.querySelectorAll("div,span")].map(e => e.innerText).find(t => /^\d[\d,]* words$/.test(t || "")), video: c.querySelectorAll("video").length, img: c.querySelectorAll("img").length, pre: c.querySelectorAll("pre").length, stars: (t.match(/\*\*/g) || []).length, atLinks: [...c.querySelectorAll("a")].filter(a => a.innerText.trim().startsWith("@")).map(a => a.innerText), links: [...new Set([...c.querySelectorAll("a[href]")].map(a => a.href))], tail: t.slice(-160) }; });
  // Publish uses the server-side draft, so wait until autosave has caught up with the last edit.
  G.xWaitSaved = async (minMs = 20000) => {
    const t0 = Date.now(); let last = "";
    while (Date.now() - t0 < 120000) {
      await sleep(2000);
      last = await tab.evaluate(() => (document.body.innerText.match(/Last saved[^\n]*|Saving[^\n]*/) || [""])[0]);
      if (Date.now() - t0 >= minMs && /just now|seconds? ago/.test(last) && !/Saving/.test(last)) return last;
    }
    return "timeout: " + last;
  };

  G.xBuildArticle = async (part) => {
    const dir = ROOT + part + "/";
    const { title, segs } = await G.xParse(dir);
    if (title.length > 100) throw new Error("title too long " + title.length);
    await tab.goto("https://x.com/compose/articles"); await sleep(4000);
    await tab.evaluate(() => [...document.querySelectorAll("button,[role=button],a")].find(b => b.innerText.trim() === "Write").click());
    for (let i = 0; i < 20 && !/\/edit\//.test(await tab.url()); i++) await sleep(1000);
    await sleep(2000);
    await G.xInject('input[data-testid="fileInput"]', dir + "cover.png", "image/png"); await sleep(4000);
    await tab.click('role/button[name="Apply"]'); await sleep(3000);
    await tab.click('textarea[placeholder="Add a title"]'); await tab.type('textarea[placeholder="Add a title"]', title); await sleep(1500);
    const log = [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.type === "media") log.push(`${i} media ${JSON.stringify(await mediaAt(dir, s.file))}`);
      else if (s.type === "code") {
        await openInsert("Code"); const p = await pickLang(s.lang); await sleep(800);
        if (!p) return { error: "lang not picked", i, lang: s.lang, log };
        await tab.fill("[role=dialog] textarea", s.code); await sleep(400); await clickBtn("Insert"); await sleep(1500); log.push(`${i} code ${p}`);
      } else { await toEnd(); await paste(s.html, s.plain); await sleep(1500); log.push(`${i} text`); }
      await sleep(800);
    }
    const expect = { media: segs.filter(s => s.type === "media").length, code: segs.filter(s => s.type === "code").length, lastText: segs.filter(s => s.type === "text").at(-1).md.split("\n").at(-1).slice(-40) };
    const saved = await G.xWaitSaved();
    return { title, editUrl: await tab.url(), expect, check: await G.xComposerCheck(), saved, log };
  };

  G.xDeleteDraft = async () => {
    await tab.evaluate(() => [...document.querySelectorAll("[role=button],button")].find(b => b.getAttribute("aria-label") === "More" && b.getBoundingClientRect().top < 60).click()); await sleep(1000);
    await tab.evaluate(() => [...document.querySelectorAll("[role=menuitem]")].find(e => /^Delete/.test(e.innerText.trim())).click()); await sleep(1200);
    await tab.evaluate(() => document.querySelector('[data-testid="confirmationSheetConfirm"]').click()); await sleep(3000);
  };

  G.xPublishArticle = async () => {
    const en = await tab.evaluate(() => [...document.querySelectorAll("button,[role=button]")].find(b => b.innerText.trim() === "Publish" && b.getBoundingClientRect().top < 60)?.getAttribute("aria-disabled"));
    if (en === "true") throw new Error("Publish disabled");
    await tab.evaluate(() => [...document.querySelectorAll("button,[role=button]")].find(b => b.innerText.trim() === "Publish" && b.getBoundingClientRect().top < 60).click()); await sleep(2500);
    await tab.evaluate(() => { const d = document.querySelector("[role=dialog]"); [...d.querySelectorAll("button,[role=button]")].find(b => b.innerText.trim() === "Publish").click(); });
    let art = null;
    for (let i = 0; i < 25 && !art; i++) { await sleep(1000); art = await tab.evaluate(() => [...document.querySelectorAll('a[href*="/article/"]')].map(a => a.href).find(h => /\/article\/\d+$/.test(h)) || null); }
    await tab.evaluate(() => { const b = [...document.querySelectorAll("button,[role=button]")].find(b => b.innerText.trim() === "Maybe Later"); b && b.click(); });
    return art;
  };

  // Published Article as the server stores it (public API), to catch truncation.
  G.xFx = async (statusId) => {
    const d = await (await fetch(`https://api.fxtwitter.com/leebin89/status/${statusId}`)).json();
    const c = d.tweet?.article?.content || {}; const ents = c.entityMap || {}; const items = Array.isArray(ents) ? ents : Object.values(ents);
    const kinds = {}; for (const e of items) { const v = e.value || e; kinds[v.type] = (kinds[v.type] || 0) + 1; }
    const txt = (c.blocks || []).map(b => b.text).join("\n");
    return { code: d.code, title: d.tweet?.article?.title, blocks: (c.blocks || []).length, kinds, tail: txt.slice(-160), hasRawDomain: /\b(deploy|app)\.(sh|py)\b|DEV\.to|amazonaws\.com/.test(txt) };
  };

  G.xCompose = async (text, mediaPath, mime) => {
    const ta = '[data-testid="tweetTextarea_0"]';
    await tab.waitForSelector(ta, { timeout: 20000 }); await tab.click(ta); await sleep(500);
    await tab.evaluate(([sel, t]) => { const el = document.querySelector(sel); el.focus(); const dt = new DataTransfer(); dt.setData("text/plain", t); el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, [ta, text]);
    await sleep(1500);
    if (mediaPath) {
      await G.xInject('[role=dialog] input[data-testid="fileInput"], input[data-testid="fileInput"]', mediaPath, mime);
      for (let i = 0; i < 180; i++) { await sleep(1000); const ok = await tab.evaluate(() => !/Uploading|Processing|uploaded \(\d+%\)/i.test((document.querySelector("[role=dialog]") || document.body).innerText) && !!document.querySelector('[data-testid="tweetButton"]:not([aria-disabled="true"])')); if (ok && i > 3) break; }
    }
    return tab.evaluate((sel) => document.querySelector(sel).innerText, ta);
  };
  G.xSend = async () => {
    for (let i = 0; i < 120; i++) { const ok = await tab.evaluate(() => { const b = document.querySelector('[data-testid="tweetButton"]'); return b && b.getAttribute("aria-disabled") !== "true"; }); if (ok) break; await sleep(1000); }
    await sleep(2000); await tab.click('[data-testid="tweetButton"]');
    for (let i = 0; i < 30; i++) { await sleep(1000); const a = await tab.evaluate(() => [...document.querySelectorAll('[data-testid="toast"] a')].map(a => a.href)); if (a.length) return a.find(h => /status\/\d+$/.test(h)) || a[0]; }
    return null;
  };
  G.xReply = async (statusUrl, text, imagePath) => {
    await tab.goto(statusUrl); await sleep(5000);
    const ta = '[data-testid="tweetTextarea_0"]';
    await tab.waitForSelector(ta, { timeout: 20000 }); await tab.click(ta); await sleep(600);
    await tab.evaluate(([sel, t]) => { const el = document.querySelector(sel); el.focus(); const dt = new DataTransfer(); dt.setData("text/plain", t); el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, [ta, text]);
    await sleep(2500);
    if (imagePath) {
      await G.xInject('input[data-testid="fileInput"]', imagePath, "image/png");
      for (let i = 0; i < 60; i++) { await sleep(1000); if (await tab.evaluate(() => { const b = document.querySelector('[data-testid="tweetButtonInline"]'); return b && b.getAttribute("aria-disabled") !== "true" && !!document.querySelector('[data-testid="attachments"] img'); })) break; }
    }
    // An attached image pushes the button below the fold, where a pointer click times out.
    await tab.evaluate(() => document.querySelector('[data-testid="tweetButtonInline"]').scrollIntoView({ block: "center" })); await sleep(800);
    await tab.click('[data-testid="tweetButtonInline"]');
    for (let i = 0; i < 20; i++) { await sleep(1000); const a = await tab.evaluate(() => [...document.querySelectorAll('[data-testid="toast"] a')].map(a => a.href)); if (a.length) return a.find(h => /status\/\d+$/.test(h)) || a[0]; }
    return null;
  };
  G.xPin = async (statusUrl) => {
    await tab.goto(statusUrl); await sleep(5000);
    await tab.evaluate(() => document.querySelector('[data-testid="caret"]').click()); await sleep(1200);
    const hit = await tab.evaluate(() => { const m = [...document.querySelectorAll("[role=menuitem]")].find(e => /Pin to your profile/i.test(e.innerText)); if (!m) return false; m.click(); return true; });
    await sleep(1200); if (hit) await tab.evaluate(() => document.querySelector('[data-testid="confirmationSheetConfirm"]')?.click());
    await sleep(2000); return hit;
  };
  G.xQuote = async (statusUrl, text) => {
    await tab.goto(statusUrl); await sleep(5000);
    await tab.evaluate(() => document.querySelector('article [data-testid="retweet"]').click()); await sleep(1200);
    await tab.evaluate(() => [...document.querySelectorAll("[role=menuitem]")].find(e => /^Quote/.test(e.innerText.trim())).click()); await sleep(2500);
    await G.xCompose(text, null, null); return G.xSend();
  };
  G.xPostsSpec = async (part) => {
    const md = await Bun.file(ROOT + part + "/posts.md").text();
    const sec = (h) => md.split(/\n## /).find(s => s.startsWith(h));
    const blocks = (s) => [...s.matchAll(/```\n([\s\S]*?)\n```/g)].map(m => m[1]);
    const s2 = sec("2 ·"), s3 = sec("3 ·");
    return { postA: blocks(s2)[0], reply1: blocks(s2)[1], vi: blocks(s3)[0], viblo: s3.match(/\*\*Reply:\*\* `([^`]+)`/)[1] };
  };
  // X weighted length: a URL or bare domain (DEV.to) counts 23, Vietnamese letters with diacritics count 2.
  // Without an active Premium the limit is 280 and the Post button stays disabled with no error (2026-12-24).
  G.xLen = (t) => {
    t = t.replace(/https?:\/\/\S+/g, "x".repeat(23)).replace(/(?<![\/\w.:@\u2060-])[A-Za-z0-9-]+\.(to|com|io|dev|sh|py|ai|co)\b(\/\S*)?/g, "x".repeat(23));
    let n = 0; for (const ch of t) { const c = ch.codePointAt(0); n += (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247)) ? 1 : 2; }
    return n;
  };
  // The toast often has no status link, so find the new post on the profile by its opening words.
  G.xFindMine = async (text, page = "with_replies") => {
    // X renders links differently from the typed URL, so match only the words before the first link.
    const want = text.split(/https?:\/\//)[0].replace(/\u2060/g, "").replace(/\s+/g, " ").trim().slice(0, 50);
    for (let k = 0; k < 4; k++) {
      await tab.goto(`https://x.com/leebin89/${page}`); await sleep(7000);
      const hit = await tab.evaluate((want) => { for (const a of document.querySelectorAll("article")) { if (a.innerText.replace(/\u2060/g, "").replace(/\s+/g, " ").includes(want)) return [...a.querySelectorAll("a[href]")].map(x => x.href).find(h => /\/leebin89\/status\/\d+$/.test(h)) || null; } return null; }, want);
      if (hit) return hit;
    }
    return null;
  };
  // Day 2 and day 4 of a posting plan: section "4 ·" is Post B (9:16 video), section "5 ·" is Thread C (**Cn** blocks, optional attach).
  const dirOf = (part) => part.startsWith("/") ? part.replace(/\/?$/, "/") : ROOT + part + "/";
  G.xLaterSpec = async (part) => {
    const md = await Bun.file(dirOf(part) + "posts.md").text();
    const sec = (h) => md.split(/\n## /).find(s => s.startsWith(h));
    const postB = sec("4 ·").match(/```\n([\s\S]*?)\n```/)[1];
    const thread = [...sec("5 ·").matchAll(/\*\*C(\d+)\*\*(?: \(attach `([^`]+)`\))?\s*\n```\n([\s\S]*?)\n```/g)].map(m => ({ n: +m[1], img: m[2] || null, text: G.xSafe(m[3]) }));
    return { postB: G.xSafe(postB), thread };
  };
  G.xPostB = async (part, article, label, gapMs = 20000) => {
    const dir = dirOf(part), sp = await G.xLaterSpec(part);
    const reply = `Full write-up${label ? ", " + label : ""} (X Article): ${article}`;
    for (const [k, v] of Object.entries({ postB: sp.postB, reply })) if (G.xLen(v) > 280) throw new Error(`${part} ${k} is ${G.xLen(v)} > 280`);
    await tab.goto("https://x.com/compose/post"); await sleep(4000);
    await G.xCompose(sp.postB, dir + "video-9x16.mp4", "video/mp4");
    const postB = await G.xSend() || await G.xFindMine(sp.postB, "");
    if (!postB) throw new Error("Post B not found; check the profile before retrying");
    await sleep(gapMs);
    return { postB, reply: await G.xReply(postB, reply) || await G.xFindMine(reply) };
  };
  G.xThreadC = async (part, gapMs = 20000) => {
    const dir = dirOf(part), { thread } = await G.xLaterSpec(part);
    for (const t of thread) if (G.xLen(t.text) > 280) throw new Error(`${part} C${t.n} is ${G.xLen(t.text)} > 280`);
    const out = [];
    await tab.goto("https://x.com/compose/post"); await sleep(4000);
    await G.xCompose(thread[0].text, thread[0].img && dir + thread[0].img, "image/png");
    out.push(await G.xSend() || await G.xFindMine(thread[0].text, ""));
    if (!out[0]) throw new Error("C1 not found; check the profile before retrying");
    for (const t of thread.slice(1)) {
      await sleep(gapMs);
      const id = await G.xReply(out.at(-1), t.text, t.img && dir + t.img) || await G.xFindMine(t.text);
      if (!id) throw new Error(`C${t.n} not found after ${JSON.stringify(out)}; check the thread before retrying`);
      out.push(id);
    }
    return out;
  };
  G.xPostsAfterArticle = async (part, article, maxLen = 280) => {
    const sp = await G.xPostsSpec(part); const out = { article, articleStatus: article.replace("/article/", "/status/") };
    const postA = G.xSafe(sp.postA), reply1 = G.xSafe(sp.reply1.replace("[Article link]", article)), vi = G.xSafe(sp.vi);
    for (const [k, v] of Object.entries({ postA, reply1, vi })) if (G.xLen(v) > maxLen) throw new Error(`${part} ${k} is ${G.xLen(v)} > ${maxLen}; shorten it in posts.md`);
    await tab.goto("https://x.com/compose/post"); await sleep(4000);
    await G.xCompose(postA, ROOT + part + "/video-16x9.mp4", "video/mp4");
    out.postA = await G.xSend() || await G.xFindMine(postA, "");
    if (!out.postA) throw new Error("Post A not found; check the profile before retrying");
    await sleep(3000);
    out.reply1 = await G.xReply(out.postA, reply1) || await G.xFindMine(reply1);
    out.pinned = await G.xPin(out.articleStatus);
    out.vi = await G.xQuote(out.postA, vi) || await G.xFindMine(vi, "");
    if (!out.vi) throw new Error("Vietnamese post not found; check the profile before retrying");
    await sleep(2000);
    out.viblo = await G.xReply(out.vi, sp.viblo) || await G.xFindMine(sp.viblo.slice(8, 60));
    return out;
  };
  return Object.keys(G).filter(k => /^x[A-Z]/.test(k));
}
