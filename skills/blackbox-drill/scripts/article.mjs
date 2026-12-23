// node article.mjs <folder>/article.json  ->  article.html beside it (one file, no network)
import fs from 'node:fs'; import path from 'node:path';
const stop = (m) => { console.error('article.json: ' + m); process.exit(1); };
if (!process.argv[2]) stop('give the path: node article.mjs <folder>/article.json');
const file = path.resolve(process.argv[2]), dir = path.dirname(file); let a; try { a = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { stop('cannot be read. ' + e.message); }
const str = (v, at) => (typeof v === 'string' && v.trim() ? v : stop(at + ' is missing or is not text')), list = (v, at) => (Array.isArray(v) && v.length ? v : stop(at + ' needs at least one item'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const names = list(a?.chunks, 'chunks').map((c, i) => str(c.name, `chunks[${i}].name`)), lang = a.lang ?? (/[가-힣]/.test(str(a.title, 'title')) ? 'ko' : 'en');
if (names.length < 2 || names.length > 6) stop('use 2 to 6 chunks, not ' + names.length); if (new Set(names).size !== names.length) stop('two chunks share a name');
const text = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[\[([^\]]+)\]\]/g, (_, n) => { const i = names.map(esc).indexOf(n); return i < 0 ? stop('no chunk is called ' + n) : `<a class="name" href="#c${i}">${n}</a>`; });
const TYPES = { png: 'png', jpg: 'jpeg', jpeg: 'jpeg', webp: 'webp' };
// A picture is a file with an empty left side, or (without an image tool) real lines on a sheet of paper.
const show = (p, at) => { if (!p || (!p.src && !p.lines)) stop(at + ' needs src, or lines'); str(p.alt, at + '.alt');
  if (p.lines) return `<div class="sheet" role="img" aria-label="${esc(p.alt)}">${p.from ? `<small>${esc(p.from)}</small>` : ''}${list(p.lines, at + '.lines').slice(0, 9).map((l, i) => `<span${(p.hot ?? []).includes(i) ? ' class="hot"' : ''}><i>${esc(l) || ' '}</i></span>`).join('')}</div>`;
  const f = path.resolve(dir, str(p.src, at + '.src')), type = TYPES[path.extname(f).slice(1).toLowerCase()]; if (!type || !fs.existsSync(f)) stop(`${at}.src: no png, jpg or webp at ${p.src}`);
  return `<img src="data:image/${type};base64,${fs.readFileSync(f).toString('base64')}" alt="${esc(p.alt)}">`; };
const links = (l, at) => `<p class="links">${list(l, at).map((x, i) => { const w = `${at}[${i}]`; if (!/^https:\/\//.test(str(x.url, w + '.url'))) stop(w + ': a link must start with https://'); return `<a href="${esc(x.url)}">${esc(str(x.label, w + '.label'))}</a>`; }).join('')}</p>`;
const panel = (p, at, id, words) => `<section${id ? ` id="${id}"` : ''}${p?.lines ? ' class="paper"' : ''}>${show(p, at)}<div class="words">${words}</div></section>`;
for (const n of names) if (!str(a.summary, 'summary').includes(`[[${n}]]`)) stop(`summary never uses [[${n}]]`);
const bg = /^#[0-9a-f]{6}$/i.test(a.background ?? '') ? a.background : '#E2E3E3', css = fs.readFileSync(path.join(import.meta.dirname, 'article.css'), 'utf8').replaceAll('BACKGROUND', bg);
const html = `<!doctype html><html lang="${esc(lang)}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(a.title)}</title><meta name="description" content="${esc(str(a.lede, 'lede'))}"><style>${css}</style><main>${panel(a.closed, 'closed', '', `<h1>${esc(a.title)}</h1><p class="lede">${text(a.lede)}</p>`)}${a.chunks.map((c, i) => { const at = `chunks[${i}]`; return panel(c.picture, at + '.picture', 'c' + i, `<h2${c.name.split(/\s/).some((w) => w.length > 11) ? ' class="long"' : ''}>${esc(c.name)}</h2><p class="claim">${text(str(c.claim, at + '.claim'))}</p>${list(c.text, at + '.text').map((p, j) => `<p>${text(str(p, `${at}.text[${j}]`))}</p>`).join('')}${links(c.links, at + '.links')}`); }).join('')}${panel(a.open, 'open', 'end', `<h2>${esc(str(a.end, 'end'))}</h2><p class="sum">${text(a.summary)}</p><p class="src">${text(str(a.source, 'source'))}</p>`)}</main></html>`;
const out = path.join(dir, path.basename(file, '.json') + '.html'); fs.writeFileSync(out, html); console.log(out);
