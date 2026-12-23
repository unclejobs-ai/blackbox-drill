// node tests/pages.mjs: the built pages in a real browser (agent-browser). No page is wider than a phone, no word on a map is under 12 px, and the front page is one screen
import { execFileSync } from 'node:child_process'; import path from 'node:path'; import assert from 'node:assert';
const docs = path.resolve(import.meta.dirname, '../docs'), ARTICLES = ['login', 'container', 'context', 'pdf', 'licence'];
const browser = (...args) => execFileSync('agent-browser', ['--session', 'blackbox-pages', '--allow-file-access', ...args], { encoding: 'utf8' });
const ask = (js) => { const out = JSON.parse(browser('eval', `JSON.stringify((() => { ${js} })())`)); return JSON.parse(out); };
const open = (page, hash = '') => { browser('open', 'about:blank'); browser('open', `file://${path.join(docs, page, 'index.html')}${hash}`); browser('wait', '600'); };
const press = (label) => { ask(`const b = [...document.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(label)} && b.getClientRects().length); b?.click(); return !!b;`); browser('wait', '400'); };
const wide = () => ask('return [document.documentElement.scrollWidth, innerWidth];');
// The smallest word on any map that can be seen now: its size in the drawing, times how large the drawing is shown
const smallest = () => ask(`let low = [99, ''];
  const seen = (n) => { if (!n.closest('.route')) { const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return false; } if (!n.getClientRects().length) return false; const c = n.closest('.canvas'); if (c && !c.getBoundingClientRect().width) return false; for (; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden') return false; } return true; };
  for (const t of document.querySelectorAll('svg.view text, svg.crop text, .route *')) { const own = [...t.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own || !seen(t)) continue; const px = parseFloat(getComputedStyle(t).fontSize) * (t.getBBox ? t.getBoundingClientRect().height / t.getBBox().height : 1); if (px < low[0]) low = [+px.toFixed(2), t.textContent]; }
  return low;`);
const fails = [], words = (where) => report(where, smallest()), report = (where, [px, word]) => { if (px < 12) fails.push(`${where}: “${word}” is ${px} px`); console.log(`${where}: smallest map word ${px === 99 ? 'none' : px + ' px'}`); };
// Every part of the article in turn, so each picture is drawn and seen: top, middle and end
const walk = (where) => { const n = ask(`return document.querySelectorAll('.story section').length;`); let low = [99, ''];
  for (let i = 0; i < n; i++) { ask(`const s = document.querySelectorAll('.story section')[${i}]; if (s.getClientRects().length) (s.querySelector('.crop')?.getClientRects().length && innerWidth < 821 ? s.querySelector('.pan') : s).scrollIntoView({ behavior: 'instant', block: 'center' }); return 1;`); browser('wait', '150'); const at = smallest(); if (at[0] < low[0]) low = at; }
  report(where, low); };
const sideways = (where) => { const [w, win] = wide(); if (w !== win) fails.push(`${where}: ${w} px wide in a window of ${win}`); };
// The front page's drawings are pictures: a word is its size in the drawing (14 px second lines, 18 px names) times how large the picture is shown
const front = (w, h) => { browser('set', 'viewport', `${w}`, `${h}`); open(''); sideways(`/ at ${w}`);
  const [tall, scales] = ask(`return [document.documentElement.scrollHeight, [...document.querySelectorAll('.drawing img')].filter((i) => i.getClientRects().length).map((i) => i.getBoundingClientRect().width / i.naturalWidth)];`), least = w < 1150 ? 12 : 10.5;
  if (ask(`return [...document.querySelectorAll('.drawing img')].some((i) => { const r = i.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth); });`)) fails.push(`/ at ${w}: a drawing is cut off`);
  if (scales.length !== 3) fails.push(`/ at ${w}: ${scales.length} drawings`); if (w >= 1150 && tall > h) fails.push(`/ at ${w}: ${tall} px tall in a window of ${h}`);
  for (const s of scales) if (14 * s < least - .01 || 18 * s < 12 - .01) fails.push(`/ at ${w}: a drawing shows its second lines at ${(14 * s).toFixed(2)} px`);
  console.log(`/ at ${w}: smallest drawing word ${(14 * Math.min(...scales)).toFixed(2)} px`); };
try {
  browser('set', 'media', 'light', 'reduced-motion');
  for (const size of [[375, 812], [390, 844]]) { browser('set', 'viewport', ...size.map(String)); for (const page of ARTICLES) { open(page); sideways(`/${page} at ${size[0]}`); }
    for (const depth of ['part', 'place', 'function', 'reason']) { open('pdf', '#/search/' + depth); sideways(`/pdf ${depth} at ${size[0]}`); } }
  // In a phone's bar the way up and the actions never lie on each other, whatever has been settled
  for (const size of [[375, 812], [390, 844]]) { browser('set', 'viewport', ...size.map(String)); open('pdf'); ask(`localStorage.setItem('blackbox: ' + document.title, JSON.stringify({ open: {}, got: { pdfjs: 1 } })); return 1;`);
    for (const depth of ['part', 'place', 'function', 'reason']) { open('pdf', '#/search/' + depth); const [end, start] = ask(`return [document.querySelector('.dr-gauge [aria-current]').parentNode.getBoundingClientRect().right, document.querySelector('.dr-level.dr-now .dr-acts button, .dr-level.dr-now .dr-acts a').getBoundingClientRect().left];`); if (end > start) fails.push(`/pdf ${depth} at ${size[0]}: the bar's two sides overlap by ${end - start} px`); } ask('localStorage.clear(); return 1;'); }
  for (const [w, h] of [[1440, 932], [1920, 1080], [375, 812], [390, 844], [768, 1024]]) front(w, h);
  for (const [w, h] of [[1440, 932], [375, 812]]) { browser('set', 'viewport', `${w}`, `${h}`); for (const page of ARTICLES) { open(page); for (const look of ['Flat', '3D']) { press(look); const at = `/${page} ${look} at ${w}`; walk(at); if (w === 375) { ask('scrollTo(0, 0); return 1;'); press('Whole map'); words(at + ', whole map'); sideways(at + ', whole map'); press('Whole map'); } } } }
} finally { browser('close'); }
assert.deepEqual(fails, []); console.log('pages checked');
