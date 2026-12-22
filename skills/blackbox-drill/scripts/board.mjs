#!/usr/bin/env node
// node board.mjs <folder>               draw <folder>/drill.json: board.svg, board.png, board.html, REPORT.md, and a map for the chat
// node board.mjs <folder> right <id>    the same, after filling that box with the words on stdin
// node board.mjs <folder> wrong <id>    the same, after saving a miss from stdin: their words, a line with ---, one line that corrects it
// A part with "words" is filled in. The first part without them is the one being asked. The rest stay empty and unnamed.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [dir, verb, id] = process.argv.slice(2);
if (!dir || (verb && (!['right', 'wrong'].includes(verb) || !id))) { console.error('usage: node board.mjs <folder with drill.json> [right <id> | wrong <id>], where id is the box your question was about'); process.exit(2); }
const fail = (list) => { console.error('drill.json:\n- ' + list.join('\n- ')); process.exit(1); };
const save = (name, body) => { try { fs.writeFileSync(path.join(dir, name), body); } catch (e) { fail([`cannot write ${name} (${e.code}); this folder has to be writable`]); } };
const drawable = (c) => c === 9 || c === 10 || (c >= 32 && c < 0xd800) || (c > 0xdfff && c < 0xfffe) || c > 0xffff;
const clean = (key, v) => {
  if (typeof v !== 'string') return v;
  const s = [...v].filter((ch) => drawable(ch.codePointAt(0))).join('');
  return ['words', 'missed', 'truth', 'summary'].includes(key) ? s : s.replace(/\s+/g, ' ').trim();
};
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isTexts = (v, n) => Array.isArray(v) && (!n || v.length === n) && v.every(isText);

let drill;
try { drill = JSON.parse(fs.readFileSync(path.join(dir, 'drill.json'), 'utf8'), clean); } catch (e) { fail([e.message]); }
if (!isText(drill?.title) || !Array.isArray(drill.parts) || !drill.parts.every((p) => p && typeof p === 'object')) fail(['needs a title and a list of parts']);
const { title, root = '.', parts, links = [] } = drill;
const filled = (p) => p.given || p.words;
const byId = (id) => parts.find((p) => p.id === id);
if (verb) {
  const part = byId(id);
  const lines = clean('words', fs.readFileSync(0, 'utf8')).trim().split('\n'), cutAt = lines.lastIndexOf('---');
  const said = (verb === 'right' ? lines : lines.slice(0, Math.max(cutAt, 0))).join('\n').trim(), truth = lines.slice(cutAt + 1).join('\n').trim();
  if (!part) fail([`no part "${id}"`]);
  if (part.given) fail([`"${id}" is given, so it is never asked`]);
  if (verb === 'right' && filled(part)) fail([`"${id}" is already filled, so there is nothing to save. Run the script without right or wrong for the map`]);
  if (!said || (verb === 'wrong' && !truth)) fail([verb === 'right' ? 'right needs their words on stdin' : 'wrong needs their words, a line with ---, and one line that corrects them']);
  if (verb === 'right') part.words = said;
  else if (!part.missed) Object.assign(part, { missed: said, truth });
}
const asking = parts.find((p) => !filled(p));
const width = (s, size) => [...s].reduce((sum, ch) => sum + (ch.codePointAt(0) > 0x1f000 ? 1.3 : ch.codePointAt(0) > 0x2e7f || /[MWmw@%]/.test(ch) ? 0.9 : /[A-Z&#+=<>~]/.test(ch) ? 0.7 : 0.54), 0) * size;

parts.forEach((p, i) => { const row = Math.floor(i / 3); p.row ??= row; p.col ??= i % 3; }); // three to a row, every row read left to right
const turns = (a, b) => a.col === 2 && b.col === 0 && b.row === a.row + 1; // the end of a row runs on to the start of the next
const problems = [], base = path.resolve(dir, String(root));
if (parts.length < 4 || parts.length > 9) problems.push(`${parts.length} parts; use 4 to 9`);
if (parts.every((p) => p.given)) problems.push('every part is given; leave some to ask about');
parts.forEach((p, i) => {
  const say = (m) => problems.push(`${p.id ?? 'part ' + (i + 1)}: ${m}`);
  if (!isTexts([p.id, p.term, p.meaning])) return say('needs id, term and meaning');
  if (width(p.term, 16) > 214) say(`"${p.term}" is too long for a box; use the expert's word alone`);
  for (const key of ['words', 'missed', 'truth']) if (key in p && !isText(p[key])) say(key + ' is empty or not text');
  if (p.missed && !p.truth) say('missed needs truth, one line that corrects it');
  if (![0, 1, 2].includes(p.col) || ![0, 1, 2].includes(p.row)) say('col and row are 0, 1 or 2');
  if (parts.findIndex((q) => q.id === p.id || (q.col === p.col && q.row === p.row)) !== i) say('same id or place as another part');
  if ((p.given && !p.where) || /^https?:\/\/[^\s/]+/.test(p.where)) return;
  const [, name, line] = /^(.*?)(?::(\d+))?$/s.exec(String(p.where ?? '')), target = path.resolve(base, name);
  if (!name || path.relative(base, target).startsWith('..') || !fs.statSync(target, { throwIfNoEntry: false })?.isFile()) say(`where "${p.where ?? ''}" is not a file under ${base}`);
  else if (line && (Number(line) < 1 || fs.readFileSync(target, 'utf8').split(/\n(?!$)/).filter((l, i, all) => all.length > 1 || l).length < Number(line))) say(`${name} has no line ${line}`);
});
for (const link of Array.isArray(links) ? links : [links]) {
  if (!isTexts(link, 3)) { problems.push('a link is ["from", "to", "verb"]'); continue; }
  const [a, b] = [byId(link[0]), byId(link[1])];
  if (!a || !b) problems.push(`link ${link[0]} > ${link[1]}: no such part`);
  else if (!turns(a, b) && Math.abs(a.col - b.col) + Math.abs(a.row - b.row) !== 1) problems.push(`link ${link[0]} > ${link[1]}: those two boxes do not touch; link parts that follow each other in the list`);
}
if ('summary' in drill && !isText(drill.summary)) problems.push('summary is one text');
if ('request' in drill && !isTexts(drill.request, 2)) problems.push('request is ["before", "after"]');
if ('facts' in drill && !(Array.isArray(drill.facts) && drill.facts.every((f) => isTexts(f, 3) && ['true', 'false', 'not checked'].includes(f[1])))) problems.push('facts is a list of ["claim", "true, false or not checked", "source"]');
if ('openers' in drill && !isTexts(drill.openers)) problems.push('openers is a list of texts');
if (problems.length) fail(problems);
if (verb) save('drill.json', JSON.stringify(drill, null, 2) + '\n');

// ---- board
const W = 252, GX = 92, GY = 64, M = 40, TOP = 104, LINE = 22;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const letters = (s) => [...new Intl.Segmenter().segment(s)].map((g) => g.segment); // keeps a joined emoji in one piece
const within = (size, max) => (t) => width(t, size) <= max;
const wrap = (s, fits, most, end = '…') => {
  const out = [''];
  for (const word of s.trim().split(/\s+/)) {
    const line = out.at(-1), longer = line ? line + ' ' + word : word;
    if (fits(longer)) { out[out.length - 1] = longer; continue; }
    if (line) out.push('');
    for (const bit of fits(word) ? [word] : word.split(/(?<=[-_./])|(?=\()/).flatMap((b) => (fits(b) ? [b] : letters(b)))) { if (out.at(-1) && !fits(out.at(-1) + bit)) out.push(''); out[out.length - 1] += bit; }
  }
  if (out.length <= most) return out;
  let last = out[most - 1];
  while (last && !fits(last + end)) last = last.includes(' ') ? last.slice(0, last.lastIndexOf(' ')) : letters(last).slice(0, -1).join('');
  return [...out.slice(0, most - 1), last + end];
};
const shortPath = (s, size, max) => { let t = s; while (width(t, size) > max && t.includes('/', 2)) t = '…' + t.slice(t.indexOf('/', 2)); return wrap(t, within(size, max), 1)[0]; };
const text = (x, y, size, tone, s, more = '') => `<text x="${x}" y="${y}" font-size="${size}" class="${tone}" ${more}>${esc(s)}</text>`;
const mono = `font-family="Menlo, Consolas, 'DejaVu Sans Mono', monospace"`, middle = 'text-anchor="middle"', bold = 'font-weight="700"';
const quote = (p) => {
  const lines = (max) => (p.given ? wrap(p.meaning, within(15, max), 7) : wrap(`“${p.words}”`, within(15, max), 7, '…”'));
  const full = lines(W - 36);
  for (let max = W - 36; max > 160; max -= 8) { const t = lines(max); if (t.length > full.length) break; if (width(t.at(-1), 15) > 40) return t; } // no short word alone on the last line
  return full;
};
const tall = Array.from({ length: Math.max(...parts.map((p) => p.row)) + 1 }, (_, r) => 92 + LINE * Math.max(3, ...parts.filter((p) => p.row === r && filled(p)).map((p) => quote(p).length))); // a row is as tall as its longest answer
const at = (p) => ({ x: M + p.col * (W + GX), y: TOP + tall.slice(0, p.row).reduce((sum, t) => sum + t + GY, 0), H: tall[p.row] });
const w = M * 2 + 2 * (W + GX) + W, h = TOP + tall.reduce((sum, t) => sum + t + GY, 0) - GY + M;
const LIGHT = { page: '#F6F8FA', card: '#FFFFFF', rim: '#D1D9E0', ink: '#1F2328', soft: '#59636E', wire: '#818B98', ask: '#0969DA', glow: '#DDF4FF', good: '#1A7F37', late: '#BC4C00' };
const DARK = { page: '#151B23', card: '#0D1117', rim: '#3D444D', ink: '#F0F6FC', soft: '#9198A1', wire: '#656C76', ask: '#4493F8', glow: '#13233A', good: '#3FB950', late: '#DB6D28' };
const paint = (c) => Object.entries(c).map(([name, hex]) => `.${name}{fill:${hex}}.${name}-line{stroke:${hex}}`).join('');
const css = paint(LIGHT) + `@media (prefers-color-scheme:dark){${paint(DARK)}}`;

// a full dot with a tick: right the first time. A half-filled ring: missed once.
const mark = (x, y, missed) => missed
  ? `<circle cx="${x}" cy="${y}" r="7" fill="none" class="late-line" stroke-width="1.8"/><path d="M${x} ${y - 7}a7 7 0 0 0 0 14z" class="late"/>`
  : `<circle cx="${x}" cy="${y}" r="8" class="good"/><path d="M${x - 3.5} ${y + 0.3}l2.5 2.5 4.5-5" fill="none" class="card-line" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
const drawLink = ([from, to, verb]) => {
  const a = byId(from), b = byId(to);
  if (!filled(a) || (!filled(b) && b !== asking)) return '';
  const p = at(a), q = at(b), side = a.row === b.row, turn = turns(a, b), k = Math.sign(side ? b.col - a.col : b.row - a.row);
  const [x1, y1, x2, y2] = side
    ? [p.x + (k > 0 ? W : 0) + 6 * k, p.y + p.H / 2, q.x + (k > 0 ? 0 : W) - 6 * k, q.y + q.H / 2]
    : [p.x + W / 2, p.y + (k > 0 ? p.H : 0) + 6 * k, q.x + W / 2, q.y + (k > 0 ? 0 : q.H) - 6 * k];
  const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
  const way = turn ? `M${x1} ${y1}V${y - 10}q0 10 -10 10H${x2 + 10}q-10 0 -10 10V${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
  const line = `<path d="${way}" fill="none" class="wire-line" stroke-width="1.6"${b === asking ? ' stroke-dasharray="4 5"' : ''} marker-end="url(#tip)"/>`;
  if (b === asking) return line; // its verb would be a hint
  const [v1, v2 = ''] = wrap(verb, within(14, side ? GX - 12 : W), side ? 2 : 1), half = width(v1, 14) / 2 + 10;
  return line + (side ? text(x, y - 10, 14, 'soft', v1, middle) + text(x, y + 21, 14, 'soft', v2, middle)
    : `<rect x="${x - half}" y="${y - 11}" width="${half * 2}" height="22" class="page"/>` + text(x, y + 5, 14, 'soft', v1, middle));
};
const drawPart = (p) => {
  const { x, y, H } = at(p), inner = W - 36;
  const box = (look, more = '') => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="10" ${look} ${more}/>`;
  if (p === asking) return box('class="glow ask-line"', 'stroke-width="2"') + text(x + W / 2, y + H / 2 + 14, 40, 'ask', '?', middle + ' ' + bold);
  if (!filled(p)) return box('fill="none" class="rim-line"', 'stroke-width="1.5" stroke-dasharray="4 5"');
  const room = p.given ? inner : inner - 24;
  return box('class="card rim-line"', 'stroke-width="1.5"') + (p.given ? '' : mark(x + W - 25, y + 28, p.missed))
    + text(x + 18, y + 35, Math.min(19, 19 * room / width(p.term, 18.5)).toFixed(1), 'ink', p.term, bold)
    + quote(p).map((line, i) => text(x + 18, y + 63 + i * LINE, 16, 'soft', line)).join('')
    + text(x + 18, y + H - 18, 13, 'soft', shortPath(p.where ?? '', 14.5, inner), mono);
};
const asked = parts.filter((p) => !p.given), said = parts.filter((p) => p.words), count = `${said.length}/${asked.length}`;
const keyW = 372;
const key = text(w - M, 62, 24, 'ink', count, 'text-anchor="end" ' + bold)
  + [['right first time', 0], ['missed once', 154]].map(([label, dx], i) => mark(w - M - keyW + dx, 54, i) + text(w - M - keyW + dx + 16, 59, 15, 'soft', label)).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Helvetica Neue', 'Segoe UI', Roboto, 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif"><style>${css}</style>`
  + '<defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M2 1.5 8 5 2 8.5" fill="none" class="wire-line" stroke-width="1.6"/></marker></defs>'
  + `<rect width="${w}" height="${h}" rx="14" class="page"/>` + text(M, 62, 24, 'ink', wrap(title, within(25, w - M * 2 - 20 - keyW), 1)[0], bold)
  + key + links.map(drawLink).join('') + parts.map(drawPart).join('') + '</svg>';

save('board.svg', svg);
// ---- the page: every filled box opens. Nothing about an empty one is written into the file, not even its place in the source
const shown = (v) => esc([...String(v)].filter((ch) => drawable(ch.codePointAt(0))).join(''));
const code = (p) => {
  const [, name, at] = /^(.*?)(?::(\d+))?$/s.exec(p.where ?? '');
  if (!at || /^https?:/.test(p.where)) return '';
  const all = fs.readFileSync(path.resolve(base, name), 'utf8').split('\n'), file = path.resolve(base, name);
  // stop short of a line that belongs to an empty box: it would answer the next question
  const secret = parts.filter((q) => !filled(q)).map((q) => /^(.*?):(\d+)$/s.exec(q.where ?? '')).filter((m) => m && path.resolve(base, m[1]) === file).map((m) => +m[2]);
  const first = Math.max(0, at - 4, ...secret.filter((n) => n < at)), last = Math.min(+at + 3, ...secret.filter((n) => n > at).map((n) => n - 1));
  return `<h3>The code</h3><pre>${all.slice(first, last).map((l, k) => `<span${first + k + 1 === +at ? ' class="hit"' : ''}><i>${first + k + 1}</i>${shown(l.slice(0, 200)) || ' '}</span>`).join('')}</pre>`;
};
const digs = ['ask me something harder', 'what breaks without it?', 'where else is this used?'];
const quoteBox = (label, v, look) => `<h3>${label}</h3><blockquote class="${look}">${shown(v)}</blockquote>`;
const pane = (p) => `<h2>${shown(p.term)}</h2><p class="where">${shown(p.where ?? '')}</p><p>${shown(p.meaning)}</p>`
  + (p.given ? '' : (p.missed ? quoteBox('First you thought', p.missed, 'late') + `<p>${shown(p.truth)}</p>` : '') + quoteBox(p.missed ? 'Then you said' : 'You said', p.words, 'good'))
  + code(p) + (p.given ? '' : `<h3>Dig deeper</h3><p class="dig">${digs.map((d) => `<button data-copy="Dig: ${shown(p.term)}, ${d}">${d}</button>`).join('')}</p>`);
const cellsOf = (list) => list.map((r) => `<tr>${r.map((c) => `<td>${shown(c)}</td>`).join('')}</tr>`).join('');
const items = [
  ['▦', 'Board', svg.replace(css, paint({ ...DARK, page: '#1E1F1D', card: '#151614', rim: '#4A4D48' })).replace(parts.map(drawPart).join(''), () => parts.map((p, k) => (filled(p) ? `<a href="#s${k + 1}" aria-label="${shown(p.term)}">${drawPart(p)}</a>` : drawPart(p))).join('')), 'board'],
  ...parts.map((p) => (filled(p) ? [p.given ? '○' : p.missed ? '◐' : '●', p.term, pane(p), p.given ? 'given' : p.missed ? 'late' : 'good'] : p === asking ? ['▶', '?', '<h2>?</h2><p>This one is being asked in the chat. Answer there and it opens here.</p>', 'ask'] : ['·', '', '', 'shut'])),
  ...(drill.summary ? [['“', 'In your words', `<h2>In your words</h2><blockquote class="good">${shown(drill.summary)}</blockquote>`, 'more']] : []),
  ...(drill.request ? [['→', 'Next time, ask', `<h2>Next time, ask for it like this</h2>${quoteBox('Before', drill.request[0], 'late')}${quoteBox('After', drill.request[1], 'good')}<p class="dig"><button data-copy="${shown(drill.request[1])}">copy the new request</button></p>`, 'more']] : []),
  ...(drill.facts?.length ? [['✓', 'Checked', `<h2>Checked</h2><table>${cellsOf(drill.facts)}</table>`, 'more']] : []),
];
const pageCss = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;grid-template:auto 1fr auto/minmax(220px,300px) 1fr;background:#1E1F1D;color:#F2F2EF;font:15px/1.6 ui-monospace,Menlo,Consolas,'DejaVu Sans Mono',monospace}
header,footer{grid-column:1/-1;padding:12px 24px;background:#2C2E2B;display:flex;gap:20px;align-items:baseline;flex-wrap:wrap}h1{font-size:15px;margin:0}header span{color:${DARK.good}}footer{color:#A5A7A1;font-size:13px}kbd{font:inherit;color:#F2F2EF}
nav{padding:20px 12px;border-right:1px solid #3A3D39}nav a,nav div{display:grid;grid-template-columns:2ch 1fr;gap:8px;padding:5px 12px;border-radius:6px;color:inherit;text-decoration:none;overflow-wrap:anywhere}nav a:hover{background:#2C2E2B}nav a[aria-current]{background:#F2F2EF;color:#1E1F1D}
nav .more-first{margin-top:16px}.shut{color:#6F726B}nav a:not([aria-current]) .good{color:${DARK.good}}nav a:not([aria-current]) .late{color:#FFBD2E}nav a:not([aria-current]) .ask{color:#6CB6FF}a:focus-visible,button:focus-visible{outline:2px solid #6CB6FF;outline-offset:2px}
main{padding:28px 36px 48px;min-width:0}section{max-width:88ch}section[hidden]{display:none}section svg{width:100%;height:auto;max-width:1020px}#v0{max-width:none}h2{font-size:22px;line-height:1.3;margin:0;overflow-wrap:anywhere}h3{font-size:13px;font-weight:400;color:#A5A7A1;margin:28px 0 8px}p{margin:8px 0;overflow-wrap:anywhere}.where{color:#A5A7A1;margin:2px 0 18px}
blockquote{margin:0;padding:10px 16px;background:#2C2E2B;border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere}blockquote.late{color:#FFD27A}blockquote.good{color:#8FE3A0}pre{margin:0;padding:10px 0;background:#151614;border-radius:6px;overflow-x:auto;font:inherit;font-size:14px}pre span{display:block;padding:0 16px;width:max-content;min-width:100%}pre i{display:inline-block;width:4ch;margin-right:2ch;text-align:right;font-style:normal;color:#8A8D86}pre .hit{background:#3A3420}
.dig{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;font-size:14px;color:inherit;background:none;border:1px solid #5E615C;border-radius:6px;padding:6px 12px;cursor:pointer}button:hover{background:#2C2E2B}table{border-collapse:collapse;margin-top:16px}td{padding:8px 16px 8px 0;border-top:1px solid #3A3D39;vertical-align:top;overflow-wrap:anywhere}td:nth-child(2){white-space:nowrap}svg a:hover rect{stroke:#F2F2EF}
@media(max-width:720px){body{grid-template:auto auto 1fr auto/1fr}nav{border-right:0;border-bottom:1px solid #3A3D39;padding:12px}main{padding:20px}footer{display:none}td{display:block;border:0;padding:2px 0}tr{display:block;border-top:1px solid #3A3D39;padding:8px 0}}`;
const pageJs = `const links=[...document.querySelectorAll('nav a')],secs=[...document.querySelectorAll('section')];
const show=()=>{const id=secs.some(s=>'#s'+s.id.slice(1)===location.hash)?location.hash:'#s0';secs.forEach(s=>s.hidden='#s'+s.id.slice(1)!==id);links.forEach(a=>a.getAttribute('href')===id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
const go=(a)=>{if(a){history.replaceState(null,'',a.getAttribute('href'));show();a.focus();scrollTo(0,0)}};
const jump=()=>{show();innerWidth>720?scrollTo(0,0):secs.find(s=>!s.hidden).scrollIntoView()};
let busy=0;addEventListener('hashchange',jump);show();
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;busy=Date.now();const i=links.findIndex(a=>a.hasAttribute('aria-current')),d={ArrowDown:1,j:1,ArrowUp:-1,k:-1}[e.key];if(d){e.preventDefault();go(links[i+d])}});
addEventListener('pointerdown',()=>busy=Date.now());
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const was=b.textContent;try{await navigator.clipboard.writeText(b.dataset.copy)}catch{const t=document.createElement('textarea');t.value=b.dataset.copy;document.body.append(t);t.select();document.execCommand('copy');t.remove()}b.textContent='copied, paste it in the chat';setTimeout(()=>b.textContent=was,2000)});`;
const nav = items.map(([sign, name, , look], k) => { const mark = `<span class="${look}">${sign}</span><span>${shown(name)}</span>`; return look === 'shut' ? `<div class="shut">${mark}</div>` : `<a href="#s${k}"${look === 'more' && items[k - 1][3] !== 'more' ? ' class="more-first"' : ''}>${mark}</a>`; }).join('');
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>${pageCss}</style><header><h1>${shown(title)}</h1><span>${count}</span></header><nav aria-label="Parts">${nav}</nav><main>${items.map(([, , body, look], k) => (look === 'shut' ? '' : `<section id="v${k}">${body}</section>`)).join('')}</main><footer><span><kbd>↑ ↓</kbd> move</span><span>● first try</span><span>◐ missed once</span></footer><script>${pageJs}${asking ? "setInterval(()=>{if(Date.now()-busy>8000&&!String(getSelection()))location.reload()},3000)" : ''}</script></html>`);
const png = spawnSync('rsvg-convert', ['-z', '2', path.join(dir, 'board.svg'), '-o', path.join(dir, 'board.png')]).status === 0; // optional: without it the report links the SVG

// ---- report
const row = (cells) => '| ' + cells.map((c) => String(c ?? '').replace(/\\(?=\\*\|)/g, '\\\\').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')).join(' | ') + ' |';
const table = (name, head, rows) => rows.length ? `\n## ${name}\n\n${row(head)}\n|${head.map(() => ' --- |').join('')}\n${rows.map(row).join('\n')}\n` : '';
save('REPORT.md', `# ${title}\n\n![${title.replace(/[[\]\\]/g, '\\$&')}](${png ? 'board.png' : 'board.svg'})\n`
  + (drill.summary ? `\n> ${drill.summary.replace(/\n/g, '\n> ')}\n` : '')
  + table('My words → the expert term', ['I said', 'Expert term', 'What it means', 'Where'], said.map((p) => [`“${p.words}”`, `**${p.term}**`, p.meaning, /^https?:/.test(p.where) ? p.where : '`' + p.where + '`']))
  + table('Where I was wrong', ['What I thought', 'What it really is'], said.filter((p) => p.missed).map((p) => [`“${p.missed}”`, `**${p.term}**: ${p.truth}`]))
  + table('Next time, ask for it like this', ['Before', 'After'], drill.request ? [drill.request] : [])
  + table('Checked', ['Claim', 'Verdict', 'Source'], drill.facts ?? [])
  + (drill.openers?.length ? `\n## Opening lines\n\n${drill.openers.map((o) => '- ' + o).join('\n')}\n` : ''));

// ---- map for the chat: one line a part, because it prints again after every answer and the question has to stay in sight
const WIDE = 72, BAR = 26;
const cells = (s) => letters(s).reduce((n, g) => { const c = g.codePointAt(0); return n + ((c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x1f000 ? 2 : 1); }, 0);
const fitsIn = (max) => (t) => cells(t) <= max;
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - cells(s)));
const names = Math.max(12, ...parts.filter(filled).map((p) => cells(p.term)));
const rows = parts.filter((p) => filled(p) || p === asking).map((p) => {
  if (p === asking) return '▶  ?';
  const line = p.given ? wrap(p.meaning, fitsIn(WIDE - names - 6), 1) : wrap(`“${p.words}”`, fitsIn(WIDE - names - 6), 1, '…”');
  return `${p.given ? '○' : p.missed ? '◐' : '●'}  ${pad(p.term, names)}   ${line[0]}`;
});
if (said.some((p) => p.missed)) rows.push('', '◐ missed once');
const n = Math.round((said.length / asked.length) * BAR), edge = n && n < BAR ? '▓▒░' : '';
const bar = '█'.repeat(n - edge.length) + edge + '·'.repeat(BAR - n);
if (verb === 'wrong' && !byId(id).words) console.log(`(not for the chat) Saved. "${id}" is still open and the map has not changed. Ask about "${id}" again, and save their next good answer with: right ${id}`);
else console.log([wrap(title, fitsIn(WIDE), 1)[0], `${bar}  ${count}`, '', ...rows].join('\n').replaceAll('```', "'''"));
const missing = ['summary', 'request', 'facts'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every box is full; REPORT.md still needs ${missing.join(', ')}. The summary is theirs, the rest is yours to write`);
