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

parts.forEach((p, i) => { const row = Math.floor(i / 3); p.row ??= row; p.col ??= row % 2 ? 2 - (i % 3) : i % 3; }); // three to a row, each row turning back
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
  else if (Math.abs(a.col - b.col) + Math.abs(a.row - b.row) !== 1) problems.push(`link ${link[0]} > ${link[1]}: those two boxes do not touch; link parts that follow each other in the list`);
}
if ('summary' in drill && !isText(drill.summary)) problems.push('summary is one text');
if ('request' in drill && !isTexts(drill.request, 2)) problems.push('request is ["before", "after"]');
if ('facts' in drill && !(Array.isArray(drill.facts) && drill.facts.every((f) => isTexts(f, 3) && ['true', 'false', 'not checked'].includes(f[1])))) problems.push('facts is a list of ["claim", "true, false or not checked", "source"]');
if ('openers' in drill && !isTexts(drill.openers)) problems.push('openers is a list of texts');
if (problems.length) fail(problems);
if (verb) save('drill.json', JSON.stringify(drill, null, 2) + '\n');

// ---- board
const W = 252, H = 158, GX = 92, GY = 72, M = 40, TOP = 112;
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
const text = (x, y, size, fill, s, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${esc(s)}</text>`;
const mono = `font-family="Menlo, Consolas, 'DejaVu Sans Mono', monospace"`, middle = 'text-anchor="middle"', bold = 'font-weight="700"';
const at = (p) => ({ x: M + p.col * (W + GX), y: TOP + p.row * (H + GY) });
const w = M * 2 + 2 * (W + GX) + W, h = TOP + Math.max(...parts.map((p) => p.row)) * (H + GY) + H + M;
const FIRST = ['#E4F2EA', '#A5CDB7', '#1F4D37'], LATER = ['#FBECDF', '#E6BE9C', '#6B3410'], GIVEN = ['#FFFFFF', '#D6D1C4', '#3D3C39'];

const drawLink = ([from, to, verb]) => {
  const a = byId(from), b = byId(to);
  if (!filled(a) || (!filled(b) && b !== asking)) return '';
  const p = at(a), q = at(b), side = a.row === b.row, k = Math.sign(side ? b.col - a.col : b.row - a.row);
  const [x1, y1, x2, y2] = side
    ? [p.x + (k > 0 ? W : 0) + 5 * k, p.y + H / 2, q.x + (k > 0 ? 0 : W) - 7 * k, q.y + H / 2]
    : [p.x + W / 2, p.y + (k > 0 ? H : 0) + 5 * k, q.x + W / 2, q.y + (k > 0 ? 0 : H) - 7 * k];
  const [v1, v2 = ''] = wrap(verb, within(14, side ? GX - 10 : W), side ? 2 : 1);
  const x = (x1 + x2) / 2, y = (y1 + y2) / 2 + 5, half = width(v1, 15) / 2 + 6;
  const line = (more) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8B877C" stroke-width="1.8" ${more} marker-end="url(#tip)"/>`;
  if (b === asking) return line('stroke-dasharray="5 5"'); // its verb would be a hint
  return line('')
    + (side ? text(x, y - 15, 14, '#3D3C39', v1, middle) + text(x, y + 18, 14, '#3D3C39', v2, middle)
      : `<rect x="${x - half}" y="${y - 17}" width="${half * 2}" height="24" fill="#F6F5F0"/>` + text(x, y, 15, '#3D3C39', v1, middle));
};
const drawPart = (p) => {
  const { x, y } = at(p), inner = W - 32;
  const box = (fill, stroke, more = '') => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.6" ${more}/>`;
  if (p === asking) return box('#E8F1FA', '#2454A6') + text(x + W / 2, y + H / 2 + 14, 42, '#2454A6', '?', middle + ' ' + bold);
  if (!filled(p)) return box('none', '#B9B3A4', 'stroke-dasharray="5 5"');
  const [fill, stroke, ink] = p.given ? GIVEN : p.missed ? LATER : FIRST;
  const lines = p.given ? wrap(p.meaning, within(16.5, inner), 3) : wrap(`“${p.words}”`, within(16.5, inner), 3, '…”');
  return box(fill, stroke) + text(x + 16, y + 35, Math.min(20, 20 * inner / width(p.term, 20.5)).toFixed(1), ink, p.term, bold)
    + lines.map((line, i) => text(x + 16, y + 63 + i * 22, 16.5, ink, line)).join('')
    + text(x + 16, y + H - 16, 13.5, ink, shortPath(p.where ?? '', 15, inner), mono + ' opacity="0.72"');
};
const asked = parts.filter((p) => !p.given), said = parts.filter((p) => p.words), count = `${said.length}/${asked.length}`;
const keyW = 400;
const key = text(w - M, 66, 25, '#141413', count, 'text-anchor="end" ' + bold) + [[FIRST, 'right first time', 0], [LATER, 'missed once', 156]].map(([[fill, stroke], label, dx]) =>
  `<rect x="${w - M - keyW + dx}" y="50" width="17" height="17" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>` + text(w - M - keyW + dx + 24, 64, 15, '#5E5C57', label)).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Segoe UI', system-ui, sans-serif">`
  + '<defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 8 5 1 9" fill="none" stroke="#8B877C" stroke-width="1.8"/></marker></defs>'
  + `<rect width="${w}" height="${h}" fill="#F6F5F0"/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="10" fill="none" stroke="#E0DCCF"/>` + text(M, 66, 25, '#141413', wrap(title, within(26, w - M * 2 - 20 - keyW), 1)[0], bold)
  + key + links.map(drawLink).join('') + parts.map(drawPart).join('') + '</svg>';

save('board.svg', svg);
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${asking ? '<meta http-equiv="refresh" content="3">' : ''}<title>${esc(title)}</title><style>body{margin:0;background:#F6F5F0}svg{display:block;width:100%;height:auto;max-width:1280px;margin:auto}</style>${svg}</html>`);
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

// ---- map for the chat: the same board in plain characters
const BW = 19, BH = 5, GAP = 3; // 63 cells across, so it fits a narrow terminal
const cells = (s) => letters(s).reduce((n, g) => { const c = g.codePointAt(0); return n + ((c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x1f000 ? 2 : 1); }, 0);
const fitsIn = (max) => (t) => cells(t) <= max;
const grid = Array.from({ length: (Math.max(...parts.map((p) => p.row)) + 1) * (BH + 1) - 1 }, () => Array(3 * BW + 2 * GAP).fill(' '));
const put = (x, y, s) => { for (const g of letters(s)) { grid[y][x] = g; if (cells(g) === 2) grid[y][x + 1] = ''; x += cells(g); } };
const corner = (p) => [p.col * (BW + GAP), p.row * (BH + 1)];
for (const p of parts) {
  const [x, y] = corner(p), [tl, dash, tr, side, bl, br] = p === asking ? '┏━┓┃┗┛' : filled(p) ? '╭─╮│╰╯' : '╭╌╮╎╰╯';
  put(x, y, tl + dash.repeat(BW - 2) + tr);
  for (let i = 1; i < BH - 1; i++) { put(x, y + i, side); put(x + BW - 1, y + i, side); }
  put(x, y + BH - 1, bl + dash.repeat(BW - 2) + br);
  if (p === asking) put(x + 9, y + 2, '?');
  if (!filled(p)) continue;
  wrap(p.term, fitsIn(BW - 4), 2).forEach((l, i) => put(x + 2, y + 1 + i, l));
  put(x + 2, y + 3, p.given ? '○ start' : p.missed ? '◩ missed once' : '■ first try');
}
for (const [from, to] of links) {
  const a = byId(from), b = byId(to);
  if (!filled(a) || (!filled(b) && b !== asking)) continue;
  const [x, y] = corner(a), line = b === asking ? '╌╌' : '──';
  if (b.col > a.col) put(x + BW - 1, y + 2, '├' + line + '►');
  else if (b.col < a.col) put(x - GAP, y + 2, '◄' + line + '┤');
  else put(x + 9, b.row > a.row ? y + BH : y - 1, b.row > a.row ? '▼' : '▲');
}
const steps = asked.map((p) => (p.words ? '━━━━━' : '─────')).join(' ');
if (verb === 'wrong' && !byId(id).words) console.log(`(not for the chat) Saved. "${id}" is still open and the map has not changed. Ask about "${id}" again, and save their next good answer with: right ${id}`);
else console.log([wrap(title, fitsIn(3 * BW + 2 * GAP), 1)[0], `${steps}  ${Math.round((100 * said.length) / asked.length)}%  ${count}`, ...grid.map((r) => r.join('').trimEnd())].join('\n').replaceAll('```', "'''"));
const missing = ['summary', 'request', 'facts'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every box is full; REPORT.md still needs ${missing.join(', ')}. The summary is theirs, the rest is yours to write`);
