import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawnSync } from 'child_process';
import { launch, C, OUT } from './lib.mjs';
import { P } from './content.mjs';
import { SZ, LAY, titleScene, endScene, diagramScene, cardScene, ranksScene, termBgHTML, termCapHTML, coverHTML } from './scenes.mjs';

const MEDIA = process.env.XMEDIA_CLIPS || path.join(process.env.HOME, 'Code/aws-emulator-labs/docs/media');
const FPS = 30;
const run = (args) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };
const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

async function renderScene(browser, o, scene, work, name) {
  const { W, H } = SZ[o], dir = `${work}/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const pg = await ctx.newPage();
  await pg.setContent(scene.html, { waitUntil: 'load' });
  if (scene.setup) await scene.setup(pg);
  const anims = await pg.evaluate(() => document.getAnimations().map(a => { const t = a.effect.getComputedTiming(); return [t.delay, t.endTime]; }));
  const N = Math.round(scene.dur * FPS), fms = 1000 / FPS; let prev = null;
  for (let f = 0; f < N; f++) {
    const t = f * fms, file = `${dir}/${String(f).padStart(5, '0')}.png`;
    const active = f === 0 || anims.some(([d, e]) => t > d - fms && t - fms < e);
    if (active) {
      await pg.evaluate((ms) => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), t);
      await pg.screenshot({ path: file }); prev = file;
    } else fs.copyFileSync(prev, file);
  }
  await ctx.close();
  const out = `${work}/${name}.mp4`;
  run(['-framerate', String(FPS), '-i', `${dir}/%05d.png`, '-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-pix_fmt', 'yuv420p', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}
async function shot(browser, o, html, file, transparent) {
  const { W, H } = SZ[o]; const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const pg = await ctx.newPage();
  await pg.setContent(html, { waitUntil: 'load' }); await pg.screenshot({ path: file, omitBackground: transparent }); await ctx.close();
}
async function termScene(browser, part, o, work) {
  const d = P[part], T = d.term, w = LAY[o].win, L = o === 'L', { W, H } = SZ[o];
  await shot(browser, o, termBgHTML(part, o), `${work}/bg.png`, false);
  for (let i = 0; i < T.ranges.length; i++) await shot(browser, o, termCapHTML(part, o, i), `${work}/cap${i}.png`, true);
  const inputs = ['-loop', '1', '-framerate', String(FPS), '-i', `${work}/bg.png`];
  T.clips.forEach(c => inputs.push('-i', `${MEDIA}/${c}.mp4`));
  T.ranges.forEach((_, i) => inputs.push('-loop', '1', '-framerate', String(FPS), '-i', `${work}/cap${i}.png`));
  const K = T.clips.length, cnt = T.clips.map((_, k) => T.ranges.filter(r => r.src === k).length);
  const fc = []; T.clips.forEach((_, k) => { if (cnt[k]) fc.push(`[${k + 1}:v]split=${cnt[k]}${Array.from({ length: cnt[k] }, (_, j) => `[s${k}_${j}]`).join('')}`); });
  const used = T.clips.map(() => 0); let t = 0; const caps = []; const crop = T.crop || (L ? '1200:720:0:0' : '840:720:0:0');
  const fit = T.crop ? `scale=${w.vw}:${w.vh}:flags=lanczos:force_original_aspect_ratio=decrease,pad=${w.vw}:${w.vh}:0:0:color=0x1e1e2e,setsar=1` : `scale=${w.vw}:${w.vh}:flags=lanczos,setsar=1`;
  T.ranges.forEach((r, i) => {
    const sp = r.speed || 1, du = (r.b - r.a) / sp, j = used[r.src]++;
    fc.push(`[s${r.src}_${j}]trim=start=${r.a}:end=${r.b},setpts=(PTS-STARTPTS)/${sp},fps=${FPS},crop=${crop},${fit}[r${i}]`);
    caps.push([t, t + du]); t += du;
  });
  const total = t;
  fc.push(`${T.ranges.map((_, i) => `[r${i}]`).join('')}concat=n=${T.ranges.length}:v=1:a=0[term]`);
  fc.push(`[0:v][term]overlay=${w.x + 2}:${w.y + 2 + w.bar}:shortest=1[b0]`);
  T.ranges.forEach((_, i) => fc.push(`[b${i}][${K + 1 + i}:v]overlay=0:0:enable='between(t,${caps[i][0].toFixed(3)},${(caps[i][1] - 0.001).toFixed(3)})'[b${i + 1}]`));
  fc.push(`[b${T.ranges.length}]fade=t=in:st=0:d=0.35:color=0x${C.bg.slice(1)},fade=t=out:st=${(total - 0.35).toFixed(3)}:d=0.35:color=0x${C.bg.slice(1)},format=yuv420p[out]`);
  const out = `${work}/term.mp4`;
  run([...inputs, '-filter_complex', fc.join(';'), '-map', '[out]', '-t', total.toFixed(3), '-r', String(FPS), '-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-pix_fmt', 'yuv420p', out]);
  return out;
}

export async function buildVideo(browser, part, o) {
  const work = path.join(os.tmpdir(), 'x-media-work', `p${part}${o}`); fs.mkdirSync(work, { recursive: true });
  const sc = { title: titleScene(part, o), diagram: diagramScene(part, o), card: cardScene(part, o), end: endScene(part, o) };
  const parts = {};
  for (const k of ['title', 'diagram']) parts[k] = await renderScene(browser, o, sc[k], work, k);
  parts.term = P[part].term ? await termScene(browser, part, o, work) : await renderScene(browser, o, ranksScene(part, o), work, 'term');
  for (const k of ['card', 'end']) parts[k] = await renderScene(browser, o, sc[k], work, k);
  const order = ['title', 'diagram', 'term', 'card', 'end'];
  const final = `${OUT}/${P[part].slug}/video-${o === 'L' ? '16x9' : '9x16'}.mp4`;
  const ins = order.flatMap(k => ['-i', parts[k]]);
  run([...ins, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-filter_complex', `${order.map((_, i) => `[${i}:v]`).join('')}concat=n=${order.length}:v=1:a=0[v]`,
    '-map', '[v]', '-map', `${order.length}:a`, '-shortest', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', final]);
  console.log(part, o, order.map(k => `${k}=${probe(parts[k]).toFixed(1)}`).join(' '), 'final', probe(final).toFixed(1), 's');
}
export async function buildCover(browser, part) {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 600 } }); const pg = await ctx.newPage();
  await pg.setContent(coverHTML(part), { waitUntil: 'load' }); await pg.screenshot({ path: `${OUT}/${P[part].slug}/cover.png` }); await ctx.close();
}

if (process.argv[1].endsWith('build.mjs')) {
  const [cmd, a, b] = process.argv.slice(2);
  const browser = await launch();
  if (cmd === 'cover') for (const p of (a ? [Number(a)] : [1, 2, 3])) await buildCover(browser, p);
  else if (cmd === 'video') await buildVideo(browser, Number(a), b);
  await browser.close();
}
