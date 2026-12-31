// DeutschSahla — generates the PWA icon set, favicons, maskable icons and the 1200x630 social cover
// from the app's own artwork (assets/img/icon.svg) and fonts (assets/fonts/*.woff2).
//
//   node build/pwa_assets.mjs            (run from the repo root)
//
// Needs: node + puppeteer-core + a local Chrome/Chromium. Set CHROME_PATH if it is not at the
// default location. Output is committed, so the integrator never has to run this; it exists so
// the set can be rebuilt if the logo or the wording changes.

import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const NAVY = '#0A1730';
const GOLD = '#D8A62B';
const PAPER = '#F5F1E6';

const svg = fs.readFileSync(path.join(ROOT, 'assets/img/icon.svg'), 'utf8');
const fontAr = fs.readFileSync(path.join(ROOT, 'assets/fonts/tajawal-37b92091.woff2')).toString('base64');
const fontLat = fs.readFileSync(path.join(ROOT, 'assets/fonts/inter-8143a9d7.woff2')).toString('base64');

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--font-render-hinting=none']
});

let tmpN = 0;
async function shoot(html, w, h, out, { omitBackground = false } = {}) {
  // write to a temp file and navigate to it: setContent chokes on the inlined base64 fonts
  const tmp = path.join(process.env.TMPDIR || '/tmp', `almaniti-asset-${++tmpN}.html`);
  fs.writeFileSync(tmp, html);
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 120));
  fs.mkdirSync(path.dirname(path.join(ROOT, out)), { recursive: true });
  // no clip: headless clip captures come back blank at this size, and the viewport already matches
  await page.screenshot({ path: path.join(ROOT, out), omitBackground });
  await page.close();
  fs.unlinkSync(tmp);
  return out;
}

const svgMark = (size, inner) => `<!doctype html><html><head><style>
html,body{margin:0;padding:0;background:transparent}
.wrap{width:${size}px;height:${size}px;display:grid;place-items:center;overflow:hidden}
.wrap svg{width:${inner}px;height:${inner}px;display:block}
</style></head><body><div class="wrap">${svg}</div></body></html>`;

// 1. "any" icons: the logo as designed (rounded navy tile) at the icon edge.
await shoot(svgMark(192, 192), 192, 192, 'assets/img/icon-192.png', { omitBackground: true });
await shoot(svgMark(512, 512), 512, 512, 'assets/img/icon-512.png', { omitBackground: true });

// 2. maskable icons: full-bleed navy, artwork inside the 80% safe zone (spec: >=10% padding).
const maskable = (size, inner) => `<!doctype html><html><head><style>
html,body{margin:0;padding:0;background:${NAVY}}
.wrap{width:${size}px;height:${size}px;display:grid;place-items:center;background:${NAVY}}
.wrap svg{width:${inner}px;height:${inner}px;display:block}
</style></head><body><div class="wrap">${svg.replace('<rect width="64" height="64" rx="14" fill="#0A1730"/>', '')}</div></body></html>`;
await shoot(maskable(192, 132), 192, 192, 'assets/img/icon-192-maskable.png');
await shoot(maskable(512, 352), 512, 512, 'assets/img/icon-512-maskable.png');

// 3. iOS home screen icon: iOS masks the corners itself, so ship an opaque square.
await shoot(maskable(180, 132), 180, 180, 'assets/img/apple-touch-icon.png');

// 4. favicons
await shoot(svgMark(32, 32), 32, 32, 'assets/img/favicon-32.png', { omitBackground: true });
await shoot(svgMark(16, 16), 16, 16, 'assets/img/favicon-16.png', { omitBackground: true });
await shoot(maskable(48, 40), 48, 48, 'assets/img/favicon-48.png');

// 5. social cover 1200x630
const cover = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>
@font-face{font-family:'Tajawal';font-weight:700;src:url(data:font/woff2;base64,${fontAr}) format('woff2')}
@font-face{font-family:'Inter';font-weight:700;src:url(data:font/woff2;base64,${fontLat}) format('woff2')}
html,body{margin:0;padding:0}
.cover{width:1200px;height:630px;background:${NAVY};position:relative;overflow:hidden;
  background-image:radial-gradient(1100px 520px at 88% -12%, #16305C 0%, rgba(22,48,92,0) 62%),
                   radial-gradient(760px 420px at 8% 112%, #0F2142 0%, rgba(15,33,66,0) 65%)}
.grid{position:absolute;inset:0;opacity:.16;
  background-image:linear-gradient(to left, rgba(245,241,230,.16) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(245,241,230,.16) 1px, transparent 1px);
  background-size:60px 60px;mask-image:radial-gradient(70% 70% at 70% 30%, #000 0%, transparent 100%)}
.bar{position:absolute;top:0;right:0;height:8px;width:100%;background:linear-gradient(to left, ${GOLD} 0%, ${GOLD} 46%, ${PAPER} 46%, ${PAPER} 54%, #C8102E 54%, #C8102E 100%)}
.inner{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box}
.brand{display:flex;align-items:center;gap:20px}
.brand svg{width:76px;height:76px}
.brand .nm{font-family:'Tajawal';font-weight:700;font-size:44px;color:${PAPER};line-height:1}
.brand .lat{font-family:'Inter';font-weight:700;font-size:17px;letter-spacing:.32em;color:rgba(245,241,230,.55);margin-top:8px}
h1{font-family:'Tajawal';font-weight:700;font-size:82px;line-height:1.18;color:${PAPER};margin:0}
h1 em{font-style:normal;color:${GOLD}}
p{font-family:'Tajawal';font-weight:700;font-size:30px;color:rgba(245,241,230,.78);margin:18px 0 0;line-height:1.5}
.chips{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px}
.chip{font-family:'Inter';font-weight:700;font-size:22px;color:${PAPER};border:1px solid rgba(245,241,230,.24);
  border-radius:999px;padding:9px 22px;background:rgba(245,241,230,.05)}
.chip.gold{color:${NAVY};background:${GOLD};border-color:${GOLD}}
</style></head><body><div class="cover"><div class="grid"></div><div class="bar"></div>
<div class="inner">
  <div class="brand">
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="${NAVY}"/><path d="M14 46 32 16l18 30" fill="none" stroke="${GOLD}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 46h18" stroke="${PAPER}" stroke-width="4.5" stroke-linecap="round"/></svg>
    <div><div class="nm" style="font-family:'Inter';font-weight:700;font-size:40px;letter-spacing:-.015em">DeutschSahla</div></div>
  </div>
  <div>
    <h1>الألمانية من الصفر،<br>حتى <em>C1</em>. بالعربية.</h1>
    <p>دروس مكتوبة · قاموس بالنطق · بطاقات مفردات · امتحانات telc</p>
  </div>
  <div class="chips"><span class="chip gold">A1</span><span class="chip">A2</span><span class="chip">B1</span><span class="chip">B2</span><span class="chip">C1</span><span class="chip">telc</span><span class="chip">130 درس</span></div>
</div></div></body></html>`;
await shoot(cover, 1200, 630, 'assets/img/og-cover.png');

await browser.close();

// 6. favicon.ico from the PNGs (ICO container with PNG payloads; understood by every current browser)
function ico(pngs) {
  const n = pngs.length;
  const head = Buffer.alloc(6 + 16 * n);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(n, 4);
  let offset = 6 + 16 * n;
  const bodies = [];
  pngs.forEach(({ size, buf }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o + 0);
    head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt8(0, o + 2); head.writeUInt8(0, o + 3);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += buf.length;
    bodies.push(buf);
  });
  return Buffer.concat([head, ...bodies]);
}
const icoBuf = ico([
  { size: 16, buf: fs.readFileSync(path.join(ROOT, 'assets/img/favicon-16.png')) },
  { size: 32, buf: fs.readFileSync(path.join(ROOT, 'assets/img/favicon-32.png')) },
  { size: 48, buf: fs.readFileSync(path.join(ROOT, 'assets/img/favicon-48.png')) }
]);
fs.writeFileSync(path.join(ROOT, 'favicon.ico'), icoBuf);

for (const f of ['assets/img/icon-192.png', 'assets/img/icon-512.png', 'assets/img/icon-192-maskable.png', 'assets/img/icon-512-maskable.png', 'assets/img/apple-touch-icon.png', 'assets/img/favicon-16.png', 'assets/img/favicon-32.png', 'assets/img/favicon-48.png', 'assets/img/og-cover.png', 'favicon.ico']) {
  console.log(String(fs.statSync(path.join(ROOT, f)).size).padStart(8), f);
}
