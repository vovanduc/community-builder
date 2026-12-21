import { chromium } from 'playwright';
import fs from 'fs';
import { execSync } from 'child_process';
export const OUT = process.env.XMEDIA_OUT || new URL('../../content/x/2026-12-21-aws-emulator', import.meta.url).pathname;
const HS = execSync("ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-1255/*/chrome-headless-shell").toString().trim();
export const launch = () => chromium.launch({ executablePath: HS });
export const C = { bg:'#0e1320', panel:'#161d2e', panel2:'#1c2539', line:'#2b3752', text:'#e6ebf5', muted:'#8b97b3', amber:'#ff9f1c', teal:'#3dd6c3', red:'#ff5d73' };
export const SANS = `"Inter","SF Pro Display",-apple-system,"Helvetica Neue",Arial,sans-serif`;
export const MONO = `"JetBrains Mono","SF Mono",Menlo,monospace`;
export const mermaidTheme = {
  theme:'base', fontFamily: SANS, fontSize: 16,
  themeVariables: {
    background:C.bg, primaryColor:C.panel, primaryTextColor:C.text, primaryBorderColor:C.amber,
    secondaryColor:C.panel2, secondaryTextColor:C.text, secondaryBorderColor:C.line,
    tertiaryColor:C.bg, tertiaryTextColor:C.text, tertiaryBorderColor:C.line,
    lineColor:C.muted, textColor:C.text, mainBkg:C.panel, nodeBorder:C.amber, nodeTextColor:C.text,
    edgeLabelBackground:C.bg, clusterBkg:C.panel2, clusterBorder:C.line, titleColor:C.text,
    actorBkg:C.panel, actorBorder:C.amber, actorTextColor:C.text, actorLineColor:C.line,
    signalColor:C.muted, signalTextColor:C.text, labelBoxBkgColor:C.panel2, labelBoxBorderColor:C.line, labelTextColor:C.text,
    noteBkgColor:C.panel2, noteTextColor:C.text, noteBorderColor:C.line,
    transitionColor:C.muted, transitionLabelColor:C.text, stateLabelColor:C.text, specialStateColor:C.amber,
    stateBkg:C.panel, altBackground:C.panel2, compositeBackground:C.panel2, compositeBorder:C.line, labelColor:C.text,
  },
  flowchart: { htmlLabels:true, curve:'basis', padding:14 },
};
export async function mermaidPage(page, src, idsel='#dia', flow={}) {
  await page.addScriptTag({ path: new URL('./node_modules/mermaid/dist/mermaid.min.js', import.meta.url).pathname });
  await page.evaluate(async ([src, cfg, idsel, flow]) => {
    cfg.flowchart = { ...cfg.flowchart, ...flow };
    mermaid.initialize({ startOnLoad:false, ...cfg });
    const { svg } = await mermaid.render('mmd', src);
    document.querySelector(idsel).innerHTML = svg;
    const el = document.querySelector(idsel + ' svg'); const vb = el.viewBox.baseVal;
    el.style.maxWidth = 'none'; el.style.width = vb.width + 'px'; el.style.height = vb.height + 'px';
  }, [src, mermaidTheme, idsel, flow]);
}
export async function renderDiagramPNG(browser, src, out, { pad=48, width=null } = {}) {
  const ctx = await browser.newContext({ deviceScaleFactor:2, viewport:{ width: width||1100, height:700 } });
  const page = await ctx.newPage();
  await page.setContent(`<body style="margin:0;background:${C.bg}"><div id="wrap" style="display:inline-block;padding:${pad}px;background:${C.bg}"><div id="dia"></div></div></body>`);
  await mermaidPage(page, src);
  const el = await page.$('#wrap');
  await el.screenshot({ path: out });
  const box = await el.boundingBox();
  await ctx.close();
  return box;
}
