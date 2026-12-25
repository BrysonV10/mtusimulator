// Headless snapshot + bench + console check.
// node tools/shot.mjs --url "http://127.0.0.1:8080/?play" --js "dbg.tp(0,10,0)" --out shots/a.png [--w 1280 --h 720 --steps 30 --bench]
// Several shots in one session: --js "..." --out a.png --js "..." --out b.png (pairs in order).
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const opt = { url: 'http://127.0.0.1:8080/?play', w: 1280, h: 720, steps: 40, bench: false, pairs: [], timeout: 120000, dpr: 1 };
let pendingJs = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--url') opt.url = args[++i];
  else if (a === '--w') opt.w = +args[++i];
  else if (a === '--h') opt.h = +args[++i];
  else if (a === '--dpr') opt.dpr = +args[++i];
  else if (a === '--steps') opt.steps = +args[++i];
  else if (a === '--bench') opt.bench = true;
  else if (a === '--mobile') opt.mobile = true;
  else if (a === '--js') pendingJs = args[++i];
  else if (a === '--out') { opt.pairs.push({ js: pendingJs, out: args[++i] }); pendingJs = null; }
}
if (pendingJs) opt.pairs.push({ js: pendingJs, out: null });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  headless: 'new',
  args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--no-sandbox'],
});
const page = await browser.newPage();
if (opt.mobile) await page.emulate({ viewport: { width: opt.w, height: opt.h, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
else await page.setViewport({ width: opt.w, height: opt.h, deviceScaleFactor: opt.dpr });
const errors = [];
page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning' || t === 'warn') errors.push(`[${t}] ${m.text()}`); else if (process.env.VERBOSE) console.log('[log]', m.text()); });
page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
page.on('requestfailed', r => errors.push('[requestfailed] ' + r.url()));
const t0 = Date.now();
await page.goto(opt.url, { waitUntil: 'load', timeout: opt.timeout });
await page.waitForFunction(() => (window.dbg && document.getElementById('loading').classList.contains('done')) || document.getElementById('load-err').classList.contains('show'), { timeout: opt.timeout, polling: 250 });
const loadMs = Date.now() - t0;
await new Promise(r => setTimeout(r, 1000));
const err = await page.evaluate(() => document.getElementById('load-err').textContent);
if (err) { console.log('LOAD ERROR:', err); await browser.close(); process.exit(1); }
console.log('loaded in', loadMs, 'ms');
console.log('gpu:', await page.evaluate(() => { const gl = dbg.game.renderer.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; }));
for (const p of opt.pairs) {
  if (p.js) {
    const r = await page.evaluate(`(async () => { ${p.js.includes('return') || p.js.includes(';') ? p.js : 'return (' + p.js + ')'} })()`).catch(e => 'EVAL ERROR ' + e.message);
    if (r !== undefined) console.log('js ->', JSON.stringify(r));
  }
  await page.evaluate((n) => dbg.step(n), opt.steps);
  if (opt.bench) console.log('bench', JSON.stringify(await page.evaluate(() => dbg.bench(30))));
  if (p.out) { await page.screenshot({ path: p.out }); console.log('saved', p.out); }
}
console.log('landmarks', JSON.stringify(await page.evaluate(() => dbg.landmarks())));
console.log(errors.length ? 'CONSOLE:\n' + errors.slice(0, 30).join('\n') : 'console clean');
await browser.close();
