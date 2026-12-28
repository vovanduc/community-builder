import fs from 'fs';
import path from 'path';
import { C, SANS, MONO, mermaidPage } from './lib.mjs';
import { P, REPO } from './content.mjs';

export const SZ = { L: { W: 1920, H: 1080 }, P: { W: 1080, H: 1920 } };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Layout numbers per orientation, shared by static assets and animated scenes.
export const LAY = {
  L: { pad: 96, tagTop: 60, area: { x: 96, y: 130, w: 1728, h: 700 }, cap: { x: 96, y: 878, w: 1728, h: 132, fs: 42 },
       win: { x: 96, y: 110, w: 1260, bar: 44, vw: 1260, vh: 756 } },
  P: { pad: 60, tagTop: 64, area: { x: 60, y: 170, w: 960, h: 1120 }, cap: { x: 60, y: 1330, w: 960, h: 400, fs: 56 },
       win: { x: 24, y: 150, w: 1032, bar: 44, vw: 1032, vh: 885 } },
};

function baseCSS(o) {
  const { W, H } = SZ[o];
  return `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${C.bg};color:${C.text};font-family:${SANS};-webkit-font-smoothing:antialiased}
.abs{position:absolute}
.tag{position:absolute;left:${LAY[o].pad}px;top:${LAY[o].tagTop}px;right:${LAY[o].pad}px;display:flex;justify-content:space-between;align-items:center;font:600 ${o==='L'?24:26}px ${MONO};letter-spacing:.1em;color:${C.amber}}
.pips{display:flex;gap:10px}.pip{width:${o==='L'?44:40}px;height:8px;border-radius:4px;background:${C.line}}.pip.on{background:${C.amber}}
.cap{position:absolute;left:${LAY[o].cap.x}px;top:${LAY[o].cap.y}px;width:${LAY[o].cap.w}px;min-height:${o==='L'?LAY[o].cap.h:0}px;display:flex;align-items:center;padding:${o==='L'?'20px 40px':'36px 44px'};background:${C.panel};border-left:8px solid ${C.amber};border-radius:6px;font:500 ${LAY[o].cap.fs}px/1.28 ${SANS};color:${C.text}}
.cap b{color:${C.amber};font-weight:600}
@keyframes up{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes capIn{0%{opacity:0;transform:translateY(12px)}12%{opacity:1;transform:none}88%{opacity:1}100%{opacity:0}}
@keyframes capHold{0%{opacity:0;transform:translateY(12px)}12%,100%{opacity:1;transform:none}}
@keyframes veilIn{from{opacity:1}to{opacity:0}}
@keyframes veilOut{from{opacity:0}to{opacity:1}}
@keyframes bad{to{stroke:${C.red};stroke-width:3px}}
.in{animation:up .7s cubic-bezier(.2,.7,.2,1) var(--d,0s) both}
.fi{animation:fade .6s ease-out var(--d,0s) both}
.veil{position:fixed;inset:0;background:${C.bg};pointer-events:none}
.v1{animation:veilIn .35s linear 0s both}
.v2{animation:veilOut .35s linear var(--end) both}
.mono{font-family:${MONO}}
`;
}

function tagHTML(n) {
  return `<div class="tag"><span>${esc(P[n].tag || `AWS EMULATOR SERIES · PART ${n}`)}</span></div>`;
}
const veils = (dur) => `<div class="veil v1"></div><div class="veil v2" style="--end:${(dur - 0.35).toFixed(2)}s"></div>`;
const page = (o, css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${baseCSS(o)}${css}</style></head><body>${body}</body></html>`;

// ---------- scene builders: return { html, dur, setup? } ----------
export function titleScene(part, o) {
  const d = P[part], L = o === 'L', dur = 4.4;
  const css = `
.blk{position:absolute;left:${LAY[o].pad}px;width:${L ? 1728 : 900}px;top:${L ? 150 : 300}px;height:${L ? 540 : 800}px;display:flex;flex-direction:column;justify-content:center;gap:${L ? 34 : 44}px}
.h1{font:700 ${L ? 104 : 96}px/1.04 ${SANS};letter-spacing:-.02em}
.sub{font:400 ${L ? 40 : 44}px/1.3 ${SANS};color:${C.muted}}
.stat{position:absolute;left:${LAY[o].pad}px;top:${L ? 730 : 1230}px;display:flex;align-items:baseline;gap:36px;flex-wrap:wrap;padding-top:34px;border-top:2px solid ${C.line};width:${L ? 1728 : 960}px}
.stat .n{font:700 ${L ? (d.statSize > 100 ? 128 : 66) : (d.statSize > 100 ? 150 : 70)}px ${MONO};color:${C.amber};letter-spacing:-.03em}
.stat .l{font:500 ${L ? 38 : 42}px ${SANS};color:${C.text}}`;
  const body = `${tagHTML(part)}
<div class="blk"><div class="h1 in" style="--d:.25s">${esc(d.title)}</div>
<div class="sub in" style="--d:.65s">${esc(d.vsub)}</div></div>
<div class="stat in" style="--d:1.2s"><span class="n">${esc(d.stat)}</span><span class="l">${esc(d.statLabel)}</span></div>${veils(dur)}`;
  return { html: page(o, css, body), dur };
}

export function endScene(part, o) {
  const d = P[part], L = o === 'L', dur = 4.6;
  const css = `
.k{position:absolute;left:${LAY[o].pad}px;top:${L ? 300 : 620}px;font:600 ${L ? 30 : 32}px ${MONO};color:${C.muted};letter-spacing:.08em}
.repo{position:absolute;left:${LAY[o].pad}px;width:${L ? 1728 : 960}px;top:${L ? 360 : 690}px;font:700 ${L ? 70 : 64}px/1.15 ${MONO};color:${C.text};letter-spacing:-.02em;word-break:break-all}
.repo span{color:${C.amber}}
.det{position:absolute;left:${LAY[o].pad}px;width:${L ? 1500 : 900}px;top:${L ? 600 : 960}px;font:400 ${L ? 36 : 40}px/1.4 ${SANS};color:${C.muted}}
.det b{color:${C.text};font-weight:600}`;
  const body = `${tagHTML(part)}
<div class="k in" style="--d:.2s">CODE, SCRIPTS AND LOGS</div>
<div class="repo in" style="--d:.4s">github.com/vovanduc/${L ? '' : '<br>'}<span>aws-emulator-labs</span></div>
<div class="det in" style="--d:1.0s"><b>${esc(d.next)}</b><br>Release ${esc(d.release || 'v1.0.1344')}, Apple-silicon Mac, ${esc(d.date || '2026-12-21')}. Full write-up on ${esc(d.hub || 'DEV.to')}.</div>${veils(dur)}`;
  return { html: page(o, css, body), dur };
}

export function diagramScene(part, o) {
  const d = P[part], L = o === 'L', A = LAY[o].area, STEP = 2.1, T0 = 0.7;
  const dur = T0 + d.stages.length * STEP + 0.9;
  const css = `
#dia{position:absolute;left:${A.x}px;top:${A.y}px;width:${A.w}px;height:${A.h}px;display:flex;align-items:center;justify-content:center}
#dia svg{max-width:none}
.capw{position:absolute;inset:0}
.capw .cap{opacity:0}`;
  const caps = d.stages.map((s, i) => {
    const last = i === d.stages.length - 1, t = T0 + i * STEP;
    return `<div class="cap" style="animation:${last ? 'capHold' : 'capIn'} ${last ? .5 : STEP}s linear ${t.toFixed(2)}s both">${esc(s.cap)}</div>`;
  }).join('');
  const body = `${tagHTML(part)}<div id="dia"></div><div class="capw">${caps}</div>${veils(dur)}`;
  const setup = async (pg) => {
    await mermaidPage(pg, d.diagram[o], '#dia', (o === 'P' ? { nodeSpacing: 26, rankSpacing: 30, padding: 16 } : { nodeSpacing: 30, rankSpacing: 44, padding: 18 }));
    await pg.evaluate(([stages, T0, STEP, A, red]) => {
      const svg = document.querySelector('#dia svg'); const vb = svg.viewBox.baseVal;
      const s = Math.min(A.w / vb.width, A.h / vb.height, 3.2);
      svg.style.width = vb.width * s + 'px'; svg.style.height = vb.height * s + 'px';
      const at = {};
      stages.forEach((st, i) => (st.show || []).forEach(id => { at[id] = T0 + i * STEP; }));
      const fade = (el, t) => { el.style.animation = `fade .55s ease-out ${t.toFixed(2)}s both`; };
      svg.querySelectorAll('g.node, g.cluster').forEach(el => {
        const t = at[el.getAttribute('data-id')]; if (t === undefined) { el.style.opacity = 0; } else fade(el, t);
      });
      const edgeT = {};
      svg.querySelectorAll('g.edge').forEach(el => {
        const m = /^e:(.+)>(.+)$/.exec(el.getAttribute('data-ast') || ''); if (!m) return;
        const t = Math.max(at[m[1]] ?? Infinity, at[m[2]] ?? Infinity);
        edgeT[el.getAttribute('data-id')] = t;
        if (!isFinite(t)) el.style.opacity = 0; else fade(el, t + 0.35);
      });
      svg.querySelectorAll('g.edgeLabel').forEach(el => {
        const t = edgeT[el.getAttribute('data-id')];
        if (t === undefined || !isFinite(t)) el.style.opacity = 0; else fade(el, t + 0.35);
      });
      stages.forEach((st, i) => (st.mark || []).forEach(id => {
        const t = T0 + i * STEP;
        const els = id.startsWith('e:') ? svg.querySelectorAll(`g.edge[data-ast^="${id}"] path:not(.marker)`) : svg.querySelectorAll(`g.node[data-id="${id}"] rect, g.node[data-id="${id}"] path, g.node[data-id="${id}"] polygon`);
        els.forEach(e => { e.style.animation = `bad .5s ease-out ${t.toFixed(2)}s both`; });
        if (id.startsWith('e:')) svg.querySelectorAll(`g.edge[data-ast^="${id}"] .marker`).forEach(e => { e.style.fill = red; });
      }));
    }, [d.stages, T0, STEP, A, C.red]);
  };
  return { html: page(o, css, body), dur, setup };
}

// Which product each model ranked first; stands in for the terminal scene when a part has no clip.
export function ranksScene(part, o) {
  const d = P[part], L = o === 'L', dur = 11;
  const css = `
.rows{position:absolute;left:${LAY[o].pad}px;top:${L ? 150 : 200}px;width:${L ? 1728 : 960}px;display:flex;flex-direction:column;gap:${L ? 26 : 32}px}
.r{background:${C.panel};border:2px solid ${C.line};border-radius:10px;padding:${L ? '28px 36px' : '32px 36px'}}
.q{font:600 ${L ? 38 : 42}px/1.25 ${SANS};margin-bottom:16px}
.m{display:grid;grid-template-columns:1fr 1fr;gap:28px;font:500 ${L ? 34 : 34}px/1.3 ${MONO}}
.m small{display:block;font:600 ${L ? 20 : 24}px ${MONO};letter-spacing:.08em;color:${C.muted};margin-bottom:4px}
.ok{color:${C.teal}}.bd{color:${C.red}}`;
  const html = d.ranks.rows.map(([q, a, b, want], i) => {
    const cell = (name, v) => `<div class="${v === want ? 'ok' : 'bd'}"><small>${name}</small>${esc(v)}</div>`;
    return `<div class="r in" style="--d:${(0.4 + i * 2.4).toFixed(1)}s"><div class="q">${esc(q)}</div><div class="m">${cell('BGE SMALL, FIRST', a)}${cell('TITAN V2, FIRST', b)}</div></div>`;
  }).join('');
  const body = `${tagHTML(part)}<div class="rows">${html}</div><div class="cap fi" style="--d:7.4s">${esc(d.ranks.cap)}</div>${veils(dur)}`;
  return { html: page(o, css, body), dur };
}

// Numbers / failure / cases cards.
export function cardScene(part, o) {
  const d = P[part], L = o === 'L', k = d.card.kind;
  if (k === 'numbers') return numbersCard(d, part, o, L);
  if (k === 'failure') return failureCard(d, part, o, L);
  return casesCard(d, part, o, L);
}
function numbersCard(d, part, o, L) {
  const dur = d.card.dur;
  const css = `
.grid{position:absolute;left:${LAY[o].pad}px;top:${L ? 190 : 230}px;width:${L ? 1728 : 960}px;display:grid;grid-template-columns:${L ? '1fr 1fr' : '1fr'};gap:${L ? 36 : 28}px}
.t{background:${C.panel};border:2px solid ${C.line};border-radius:10px;padding:${L ? '34px 44px' : '30px 40px'};display:flex;align-items:baseline;gap:${L ? 36 : 28}px}
.t .n{font:700 ${L ? 100 : 92}px ${MONO};color:${C.amber};letter-spacing:-.03em;min-width:${L ? 330 : 290}px;flex:none}
.t .l{font:500 ${L ? 38 : 38}px/1.25 ${SANS}}`;
  const tiles = d.card.items.map((it, i) => `<div class="t in" style="--d:${(0.5 + i * 0.7).toFixed(1)}s"><span class="n">${esc(it[0])}</span><span class="l">${esc(it[1])}</span></div>`).join('');
  const body = `${tagHTML(part)}<div class="grid">${tiles}</div><div class="cap fi" style="--d:3.4s;${L ? '' : 'top:1560px;'}">${esc(d.card.cap)}</div>${veils(dur)}`;
  return { html: page(o, css, body), dur };
}
function termBlock(lines) {
  return lines.map(l => `<div class="ln ${l.c || ''}" style="--d:${l.d}s">${l.t}</div>`).join('');
}
function failureCard(d, part, o, L) {
  const dur = d.card.dur, fs = L ? 30 : 29;
  const css = `
.term{position:absolute;left:${LAY[o].pad}px;top:${L ? 150 : 200}px;width:${L ? 1728 : 960}px;background:${C.panel};border:2px solid ${C.line};border-radius:12px;padding:${L ? '30px 44px' : '28px 32px'};font:500 ${fs}px/1.5 ${MONO};white-space:pre-wrap;word-break:break-all}
.ln{opacity:0;animation:fade .01s linear var(--d) both}
.dim{color:${C.muted}}.err{color:${C.red}}.ok{color:${C.teal}}.am{color:${C.amber}}`;
  const sec = (title, lines) => `<div class="sec">${termBlock(lines)}</div>`;
  const lines = [
    { t: `<span class="dim">$ curl -i --cacert "$AWS_CA_BUNDLE" "$API/orders"</span>`, d: .6 },
    { t: `HTTP/1.1 <span class="err">500 Internal Server Error</span>`, d: 1.4 },
    { t: `{"message":"Internal Server Error"}`, d: 1.8 },
    { t: ` `, d: 1.8 },
    { t: `<span class="dim">emulator log:</span>`, d: 3.9 },
    { t: `<span class="am">refusing an invoke: this route's function allows the gateway no invocation for it, so none was made</span>`, d: 4.3 },
    { t: ` `, d: 4.3 },
    { t: `<span class="dim">$ aws lambda add-permission --function-name orders-api \\\n    --statement-id apigw-invoke --principal apigateway.amazonaws.com ...</span>`, d: 6.4 },
    { t: `<span class="dim">$ curl -i ... "$API/orders"</span>`, d: 7.8 },
    { t: `HTTP/1.1 <span class="ok">200</span>   []`, d: 8.4 },
  ];
  const caps = [
    ['Forget add-permission and every route returns 500 with no detail.', .5, 4.2],
    ['The emulator log names the reason: no invocation was made.', 3.8, 6.6],
    ['Add the permission, repeat the GET: 200.', 6.3, dur - .1],
  ];
  const capHtml = caps.map((c, i) => `<div class="cap" style="${L ? '' : 'top:1250px;'}opacity:0;animation:${i === caps.length - 1 ? 'capHold .5s' : `capIn ${(c[2] - c[1]).toFixed(2)}s`} linear ${c[1]}s both">${esc(c[0])}</div>`).join('');
  const body = `${tagHTML(part)}<div class="term">${termBlock(lines)}</div>${capHtml}${veils(dur)}`;
  return { html: page(o, css, body), dur };
}
function casesCard(d, part, o, L) {
  const dur = d.card.dur;
  const css = `
.rows{position:absolute;left:${LAY[o].pad}px;top:${L ? 120 : 190}px;width:${L ? 1728 : 960}px;display:flex;flex-direction:column;gap:${L ? 18 : 28}px}
.r{background:${C.panel};border:2px solid ${C.line};border-radius:10px;padding:${L ? '20px 34px' : '32px 36px'};display:grid;grid-template-columns:${L ? '420px 1fr 1fr' : '1fr'};gap:${L ? 28 : 12}px;align-items:start}
.r .c{font:700 ${L ? 34 : 42}px/1.2 ${SANS}}.r .c i{font:700 ${L ? 34 : 42}px ${MONO};color:${C.amber};font-style:normal;margin-right:14px}
.r .w{font:500 ${L ? 31 : 37}px/1.3 ${SANS};color:${C.text}}.r .w small{display:block;font:600 ${L ? 20 : 24}px ${MONO};letter-spacing:.08em;margin-bottom:6px}
.ok small{color:${C.teal}}.bd small{color:${C.red}}.bd{font-family:${MONO}}.r .bd{font:500 ${L ? 27 : 32}px/1.3 ${MONO}}`;
  const rows = [
    ['1', 'SNS to SQS<br>queue has no policy for SNS', 'sns publish prints a MessageId', 'message never arrives, emulator log WARN'],
    ['2', 'State machine role<br>does not trust Step Functions', 'create-state-machine prints an ARN', 'execution FAILED: The principal states.amazonaws.com is not authorized to assume the provided role'],
    ['3', 'EventBridge to SQS<br>queue has no policy for EventBridge', 'PutEvents: FailedEntryCount 0', 'no delivery, FailedInvocations Sum 1.0, log WARN'],
  ];
  const html = rows.map((r, i) => `<div class="r in" style="--d:${(0.4 + i * 2.2).toFixed(1)}s"><div class="c"><i>${r[0]}</i>${r[1]}</div><div class="w ok"><small>THE CALLER SEES</small>${esc(r[2])}</div><div class="w bd"><small>IT SHOWS UP HERE</small>${esc(r[3])}</div></div>`).join('');
  const body = `${tagHTML(part)}<div class="rows">${html}</div><div class="cap fi" style="--d:7s;${L ? '' : 'top:1630px;'}">${L ? 'The call that makes the mistake succeeds. Test the delivery, not the call.' : 'The call that makes the mistake succeeds. Test the delivery.'}</div>${veils(dur)}`;
  return { html: page(o, css, body), dur };
}

// ---------- static assets for terminal scenes ----------
export function termBgHTML(part, o) {
  const d = P[part], w = LAY[o].win, L = o === 'L';
  const css = `
.win{position:absolute;left:${w.x}px;top:${w.y}px;width:${w.vw + 4}px;height:${w.bar + w.vh + 4}px;border:2px solid ${C.line};border-radius:12px;background:#1e1e2e;overflow:hidden}
.bar{height:${w.bar}px;background:${C.panel};display:flex;align-items:center;gap:10px;padding:0 18px;font:500 18px ${MONO};color:${C.muted}}
.dot{width:14px;height:14px;border-radius:50%;background:${C.line}}`;
  const body = `${tagHTML(part)}<div class="win"><div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span style="margin-left:14px">aws-emulator-labs</span></div></div>`;
  return page(o, css + 'html,body{background:' + C.bg + '}', body);
}
export function termCapHTML(part, o, rangeIdx) {
  const d = P[part], r = d.term.ranges[rangeIdx], steps = d.term.steps, L = o === 'L', w = LAY[o].win;
  let css = ``, extra = '';
  if (L) {
    const x = w.x + w.w + 44, tw = 1824 - x;
    css += `.trk{position:absolute;left:${x}px;top:${w.y}px;width:${tw}px}
.trk h4{font:600 20px ${MONO};letter-spacing:.1em;color:${C.muted};margin-bottom:22px}
.s{display:flex;gap:16px;align-items:flex-start;margin-bottom:22px;font:500 30px/1.25 ${SANS};color:${C.muted}}
.s i{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid ${C.line};font:700 18px/30px ${MONO};text-align:center;font-style:normal}
.s.on{color:${C.text}}.s.on i{background:${C.amber};border-color:${C.amber};color:${C.bg}}.s.done i{border-color:${C.teal};color:${C.teal}}`;
    extra = `<div class="trk"><h4>STEPS</h4>${steps.map((s, i) => `<div class="s ${i === r.step ? 'on' : i < r.step ? 'done' : ''}"><i>${i + 1}</i><span>${esc(s)}</span></div>`).join('')}</div>`;
  } else {
    css += `.sc{position:absolute;left:60px;top:${w.y + w.bar + w.vh + 40}px;width:960px;display:flex;justify-content:space-between;align-items:center;font:600 24px ${MONO};letter-spacing:.1em;color:${C.amber}}
.sc .t{color:${C.muted};font-weight:500;letter-spacing:.04em;font-size:26px}`;
    extra = `<div class="sc"><span>STEP ${r.step + 1}</span><span class="t">${esc(steps[r.step])}</span></div>`;
  }
  const capTop = L ? '' : `top:${w.y + w.bar + w.vh + 110}px;`;
  const body = `${extra}<div class="cap" style="${capTop}${L ? `top:950px;min-height:0;padding:14px 36px;font-size:38px;width:1728px` : 'font-size:50px;padding:30px 40px'}">${esc(r.cap)}</div>`;
  return page(o, css + 'html,body{background:transparent}', body);
}

// ---------- cover ----------
export function coverHTML(part) {
  const d = P[part], big = d.statSize > 100;
  const css = `html,body{width:1500px;height:600px;background:${C.bg}}
.wrap{position:absolute;inset:0;background-image:radial-gradient(${C.line} 1.5px,transparent 1.6px);background-size:30px 30px;opacity:.55}
.tag{left:80px;right:80px;top:52px;font-size:20px}
.left{position:absolute;left:80px;top:130px;width:780px;height:360px;display:flex;flex-direction:column;justify-content:center;gap:26px}
.h1{font:700 62px/1.07 ${SANS};letter-spacing:-.02em}
.sub{font:400 28px/1.3 ${SANS};color:${C.muted}}
.rule{position:absolute;left:900px;top:130px;width:2px;height:360px;background:${C.line}}
.right{position:absolute;left:940px;top:130px;width:500px;height:360px;display:flex;flex-direction:column;justify-content:center;gap:16px}
.n{font:700 ${big ? 128 : 43}px/1.1 ${MONO};color:${C.amber};letter-spacing:-.03em;white-space:nowrap}
.l{font:500 28px/1.3 ${SANS};color:${C.text}}
.foot{position:absolute;left:80px;bottom:46px;font:500 20px ${MONO};color:${C.muted}}`;
  const body = `<div class="wrap"></div>${tagHTML(part)}<div class="left"><div class="h1">${esc(d.coverTitle)}</div><div class="sub">${esc(d.sub)}</div></div><div class="rule"></div><div class="right"><div class="n">${esc(d.stat)}</div><div class="l">${esc(d.statLabel)}</div></div><div class="foot">${esc(d.foot || REPO)}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseCSS('L')}${css}</style></head><body>${body}</body></html>`;
}
