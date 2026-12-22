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
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${asking ? '<meta http-equiv="refresh" content="3">' : ''}<title>${esc(title)}</title><style>body{margin:0;background:${LIGHT.page}}@media (prefers-color-scheme:dark){body{background:${DARK.page}}}svg{display:block;width:100%;height:auto;max-width:1280px;margin:auto}</style>${svg}</html>`);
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

// ---- map for the chat: one row a part on a rail, so nothing has to line up on the right
const WIDE = 63; // cells, so it fits a narrow terminal
const cells = (s) => letters(s).reduce((n, g) => { const c = g.codePointAt(0); return n + ((c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x1f000 ? 2 : 1); }, 0);
const fitsIn = (max) => (t) => cells(t) <= max;
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - cells(s)));
const names = Math.max(20, ...parts.filter(filled).map((p) => cells(p.term))), room = WIDE - names - 6;
const rows = parts.flatMap((p, i) => {
  if (p === asking) return ['▶  ?'];
  if (!filled(p)) return ['·'];
  const next = parts[i + 1], link = next && links.find(([from, to]) => from === p.id && to === next.id);
  const verb = link && filled(next) ? wrap(link[2], fitsIn(WIDE - 5), 1)[0] : ''; // the verb to an open box would be a hint
  const [one, ...more] = p.given ? wrap(p.meaning, fitsIn(room), 4) : wrap(`“${p.words}”`, fitsIn(room), 4, '…”');
  const rail = !link ? ' ' : filled(next) ? '│' : next === asking ? '┆' : ' ';
  // the verb gets its own line: web fonts draw Korean narrower than two cells, and that would push the quote out of line
  return [`${p.given ? '○' : p.missed ? '◐' : '●'}  ${pad(p.term, names)}   ${one}`, ...more.map((line) => `${rail}  ${pad('', names)}   ${line}`), ...(next ? [`${rail}  ${verb && '↓ ' + verb}`] : [])];
});
// one bar a drill, picked by its title, so it stays the same from the first answer to the last. n of BAR cells are done
const BAR = 26, tail = (t, n) => (n ? t.slice(-n) : '');
const BARS = {
  smooth: (n) => '█'.repeat(n) + '·'.repeat(BAR - n),
  train: (n) => tail('[oo]-'.repeat(BAR) + '[##>', n) + '─'.repeat(BAR - n),
  fade: (n) => tail('█'.repeat(BAR) + (n < BAR ? '▓▒░' : ''), n) + '·'.repeat(BAR - n),
  water: (n, t = 0) => Array.from({ length: BAR }, (_, i) => '▁▂▃▄▅▆▇█'[n === BAR ? 7 : n && Math.min(7, Math.max(0, Math.round((n / BAR) * 7 + Math.sin(i / 2.6 + t) * 1.2)))]).join(''),
  bricks: (n) => '■ '.repeat(n / 2) + '· '.repeat(BAR / 2 - Math.floor(n / 2)),
  snake: (n) => tail('~-'.repeat(BAR) + '@', Math.max(n, 1)) + '  •'.repeat(BAR).slice(0, BAR - Math.max(n, 1)),
  domino: (n) => tail('_'.repeat(BAR) + (n < BAR ? '//' : ''), n) + '|'.repeat(BAR - n),
  zip: (n) => tail('╪'.repeat(BAR) + (n < BAR ? '◆' : ''), n) + ':'.repeat(BAR - n),
  mower: (n) => tail('.'.repeat(BAR) + (n < BAR ? '\\o=o' : ''), n) + '"'.repeat(BAR - n),
  lights: (n) => '─◆'.repeat(n / 2) + '─◇'.repeat(BAR / 2 - Math.floor(n / 2)),
  fuse: (n) => (n < BAR - 1 ? ' '.repeat(n) + '*' + '─'.repeat(BAR - 2 - n) + '@' : '        * b o o m *       '),
  typing: (n) => 'now i can explain this one'.slice(0, n) + (n < BAR ? '█' + '·'.repeat(BAR - 1 - n) : ''),
};
const bar = Object.values(BARS)[[...title].reduce((sum, ch) => sum + ch.codePointAt(0), 0) % Object.keys(BARS).length];
const share = said.length / asked.length;
if (verb === 'wrong' && !byId(id).words) console.log(`(not for the chat) Saved. "${id}" is still open and the map has not changed. Ask about "${id}" again, and save their next good answer with: right ${id}`);
else console.log([wrap(title, fitsIn(WIDE), 1)[0], `${bar(Math.round(share * BAR))}  ${String(Math.round(100 * share)).padStart(3)}%  ${count}`, '', ...rows.map((r) => r.trimEnd()), '', '   ● first try   ◐ missed once'].join('\n').replaceAll('```', "'''"));
const missing = ['summary', 'request', 'facts'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every box is full; REPORT.md still needs ${missing.join(', ')}. The summary is theirs, the rest is yours to write`);
