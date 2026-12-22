#!/usr/bin/env node
// node board.mjs <folder>               draw <folder>/drill.json: board.svg, board.png, board.html, REPORT.md, and a map for the chat
// node board.mjs <folder> right <id>    save an answer that holds, and light the room. stdin: the question in a few words, ---, their words
// node board.mjs <folder> thin <id>     save an answer that is true but stops short; the room stays dark. stdin: the same
// node board.mjs <folder> wrong <id>    save a miss. stdin: the question, ---, their words, ---, one line that corrects them
// Every answer is a step in the part's trail. A part is lit when they knew it from the start ("knew") or when a step held.
// In a folder called drills, LEARNED.md collects what every drill there taught.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [dir, verb, id] = process.argv.slice(2);
if (!dir || (verb && (!['right', 'thin', 'wrong'].includes(verb) || !id))) { console.error('usage: node board.mjs <folder with drill.json> [right <id> | thin <id> | wrong <id>], where id is the part your question was about'); process.exit(2); }
const fail = (list) => { console.error('drill.json:\n- ' + list.join('\n- ')); process.exit(1); };
const save = (name, body) => { try { fs.writeFileSync(path.join(dir, name), body); } catch (e) { fail([`cannot write ${name} (${e.code}); this folder has to be writable`]); } };
const drawable = (c) => c === 9 || c === 10 || (c >= 32 && c < 0xd800) || (c > 0xdfff && c < 0xfffe) || c > 0xffff;
const clean = (key, v) => {
  if (typeof v !== 'string') return v;
  const s = [...v].filter((ch) => drawable(ch.codePointAt(0))).join('');
  return ['start', 'knew', 'a', 'truth', 'summary', 'quote'].includes(key) ? s : s.replace(/\s+/g, ' ').trim();
};
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isTexts = (v, n) => Array.isArray(v) && (!n || v.length === n) && v.every(isText);

let drill;
try { drill = JSON.parse(fs.readFileSync(path.join(dir, 'drill.json'), 'utf8'), clean); } catch (e) { fail([e.message]); }
if (!isText(drill?.title) || !Array.isArray(drill.parts) || !drill.parts.every((p) => p && typeof p === 'object')) fail(['needs a title and a list of parts']);
const { title, root = '.', parts } = drill;
const filled = (p) => p.knew || p.words;
const byId = (id) => parts.find((p) => p.id === id);
if (verb) {
  const part = byId(id);
  if (!part) fail([`no part "${id}"`]);
  const lines = clean('a', fs.readFileSync(0, 'utf8')).trim().split('\n'), first = lines.indexOf('---'), last = lines.lastIndexOf('---');
  const q = clean('q', lines.slice(0, Math.max(first, 0)).join(' ')), a = lines.slice(first + 1, verb === 'wrong' ? last : undefined).join('\n').trim(), truth = lines.slice(last + 1).join('\n').trim();
  if (first < 0 || (verb === 'wrong' && last === first) || !q || !a || (verb === 'wrong' && !truth)) fail([`${verb} needs on stdin: your question in a few words, a line with ---, their words${verb === 'wrong' ? ', another ---, and one line that corrects them' : ''}`]);
  part.trail = [...(Array.isArray(part.trail) ? part.trail : []), { q, a, is: verb, ...(verb === 'wrong' && { truth }) }];
  if (verb === 'wrong' && part.knew) { part.trail.unshift({ q: 'at the start', a: part.knew, is: 'thin' }); delete part.knew; } // they did not know it after all
  if (verb === 'right') delete drill.now; else if (!part.trail.some((t) => t?.is === 'right')) drill.now = id;
}
// words, missed and truth are read off the trail and never written to the file
for (const p of parts) {
  const trail = Array.isArray(p.trail) ? p.trail : [], miss = trail.find((t) => t?.is === 'wrong');
  for (const [key, value] of [['words', trail.find((t) => t?.is === 'right')?.a], ['missed', miss?.a], ['truth', miss?.truth]]) Object.defineProperty(p, key, { value, enumerable: false, configurable: true });
}
const asking = parts.find((p) => p.id === drill.now && !filled(p)) ?? parts.find((p) => !filled(p));
const width = (s, size) => [...s].reduce((sum, ch) => sum + (ch.codePointAt(0) > 0x1f000 ? 1.3 : ch.codePointAt(0) > 0x2e7f || /[MWmw@%]/.test(ch) ? 0.9 : /[A-Z&#+=<>~]/.test(ch) ? 0.7 : 0.54), 0) * size;

const problems = [], base = path.resolve(dir, String(root));
if (parts.length < 4 || parts.length > 9) problems.push(`${parts.length} parts; use 4 to 9`);
if (!isText(drill.start)) problems.push('needs start: what they said when you asked how it works, word for word');
if (parts.every((p) => p.knew)) problems.push('they knew every part; look for what they left out');
parts.forEach((p, i) => {
  const say = (m) => problems.push(`${p.id ?? 'part ' + (i + 1)}: ${m}`);
  if (!isTexts([p.id, p.term, p.meaning, p.why, p.keep])) return say('needs id, term, meaning, why and keep');
  if (width(p.term, 16) > 214) say(`"${p.term}" is too long for a box; use the expert's word alone`);
  for (const key of ['knew', 'quote']) if (key in p && !isText(p[key])) say(key + ' is empty or not text');
  if ('trail' in p && !(Array.isArray(p.trail) && p.trail.every((t) => t && isTexts([t.q, t.a]) && ['right', 'thin', 'wrong'].includes(t.is) && (t.is !== 'wrong' || isText(t.truth))))) say('trail is broken; it is written by right, thin and wrong');
  if (parts.findIndex((q) => q.id === p.id) !== i) say('same id as another part');
  if (/^https?:\/\/[^\s/]+/.test(p.where)) return;
  const [, name, line] = /^(.*?)(?::(\d+))?$/s.exec(String(p.where ?? '')), target = path.resolve(base, name);
  if (!name || path.relative(base, target).startsWith('..') || !fs.statSync(target, { throwIfNoEntry: false })?.isFile()) say(`where "${p.where ?? ''}" is not a file under ${base}`);
  else if (line && (Number(line) < 1 || fs.readFileSync(target, 'utf8').split(/\n(?!$)/).filter((l, i, all) => all.length > 1 || l).length < Number(line))) say(`${name} has no line ${line}`);
});
if ('summary' in drill && !isText(drill.summary)) problems.push('summary is one text');
if ('request' in drill && !isTexts(drill.request, 2)) problems.push('request is ["before", "after"]');
if ('facts' in drill && !(Array.isArray(drill.facts) && drill.facts.every((f) => isTexts(f, 3) && ['true', 'false', 'not checked'].includes(f[1])))) problems.push('facts is a list of ["claim", "true, false or not checked", "source"]');
if ('finds' in drill && !(Array.isArray(drill.finds) && drill.finds.every((f) => isTexts(f, 2)))) problems.push('finds is a list of ["what is wrong or risky", "what to do about it"]');
if ('open' in drill && !(Array.isArray(drill.open) && drill.open.every((f) => isTexts(f, 2)))) problems.push('open is a list of ["what nobody has checked", "how to check it"]');
if ('later' in drill && !isText(drill.later)) problems.push('later is one question');
if ('openers' in drill && !isTexts(drill.openers)) problems.push('openers is a list of texts');
if (problems.length) fail(problems);
if (verb) save('drill.json', JSON.stringify(drill, null, 2) + '\n');

// ---- board: the box, cut open. A lit room is a part they can explain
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
const mono = `font-family="Menlo, Consolas, 'DejaVu Sans Mono', monospace"`, bold = 'font-weight="700"';
const known = parts.filter((p) => p.knew), said = parts.filter((p) => p.words), lit = known.length + said.length;
const LINE = 21, M = 36, WALL = 10, TOP = 104, w = 1020;
// two floors, three for nine rooms, as even as they go: a lone room on the last floor looks like a mistake
const floors = parts.length > 8 ? 3 : 2, plan = [];
for (let left = [...parts], f = floors; f; f--) plan.push(left.splice(0, Math.ceil(left.length / f)));
const floorOf = (p) => plan.findIndex((row) => row.includes(p)), wide = (p) => { const n = plan[floorOf(p)].length; return (w - 2 * M - WALL * (n + 1)) / n; };
const about = (p) => {
  const W = wide(p);
  const lines = (max) => wrap(p.why, within(14.5, max), 7), full = lines(W - 40);
  for (let max = W - 40; max > 160; max -= 8) { const t = lines(max); if (t.length > full.length) break; if (width(t.at(-1), 14.5) > 40) return t; } // no short word alone on the last line
  return full;
};
const tall = plan.map((row) => 96 + LINE * Math.max(3, ...row.filter(filled).map((p) => about(p).length)));
const deep = tall.reduce((sum, t) => sum + t + WALL, WALL), h = TOP + deep + M;
const ROOM = { knew: '#CFC8BA', open: '#F59E42', dark: '#141312', wall: '#0A0A09', ink: '#FFF6E8', soft: '#D9C9B3' };
const LIGHT = { page: '#F6F8FA', title: '#1F2328', soft: '#59636E', rim: '#111110' };
const DARK = { page: '#151B23', title: '#F0F6FC', soft: '#9198A1', rim: '#4A4D52' };
const paint = (c) => `.page{fill:${c.page}}.title{fill:${c.title}}.soft{fill:${c.soft}}.rim{stroke:${c.rim}}`;
const css = paint(LIGHT) + `@media (prefers-color-scheme:dark){${paint(DARK)}}`;
// a lamp in the corner of every lit room, as on the cover: warm if it was lit here, pale if they knew it
const lamps = [['open', '#F2963A', '#6B3F17', '#2B1C10'], ['knew', '#C9C2B4', '#4C4840', '#24221F']].map(([id, near, mid, far]) => `<radialGradient id="${id}" cx="1" cy="0" r="1.15"><stop offset="0" stop-color="${near}"/><stop offset=".34" stop-color="${mid}"/><stop offset="1" stop-color="${far}"/></radialGradient>`).join('');
const drawPart = (p) => {
  const row = floorOf(p), W = wide(p), x = M + WALL + plan[row].indexOf(p) * (W + WALL), y = TOP + WALL + tall.slice(0, row).reduce((sum, t) => sum + t + WALL, 0), H = tall[row];
  const room = (fill, more = '') => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="4" fill="${fill}" ${more}/>`;
  if (p === asking) return room(ROOM.dark, `stroke="${ROOM.open}" stroke-width="2"`) + `<text x="${x + W / 2}" y="${y + H / 2 + 15}" font-size="44" fill="${ROOM.open}" text-anchor="middle" ${bold}>?</text>`;
  if (!filled(p)) return room(ROOM.dark);
  const say = (dy, size, words, fill, more = '') => `<text x="${x + 18}" y="${y + dy}" font-size="${size}" fill="${fill}" ${more}>${esc(words)}</text>`;
  return room(`url(#${p.knew ? 'knew' : 'open'})`) + `<circle cx="${x + W - 20}" cy="${y + 20}" r="5" fill="${p.knew ? '#F4EFE4' : '#FFE3B8'}"/>`
    + say(36, Math.min(19, (19 * (W - 64)) / width(p.term, 18.5)).toFixed(1), p.term, ROOM.ink, bold)
    + about(p).map((line, k) => say(64 + k * LINE, 15.5, line, ROOM.ink)).join('') + say(H - 16, 12.5, shortPath(p.where, 14, W - 36), ROOM.soft, mono);
};
const count = `${lit}/${parts.length}`, dark = parts.length - lit;
const legend = [[ROOM.knew, 'you knew this'], [ROOM.open, 'opened here'], ...(lit < parts.length ? [[ROOM.dark, 'still dark']] : [])].reduce(([out, x], [fill, label]) => [out + `<rect x="${x}" y="65" width="14" height="14" rx="3" fill="${fill}" class="rim"/><text x="${x + 22}" y="77" font-size="15" class="soft">${label}</text>`, x + 44 + width(label, 15)], ['', M])[0];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Helvetica Neue', 'Segoe UI', Roboto, 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif"><style>${css}</style><defs>${lamps}</defs>`
  + `<rect width="${w}" height="${h}" rx="14" class="page"/><text x="${M}" y="46" font-size="25" class="title" ${bold}>${esc(wrap(title, within(26, 620), 1)[0])}</text>${legend}`
  + `<text x="${w - M}" y="58" font-size="34" class="title" text-anchor="end" ${bold}>${known.length} → ${lit}</text><text x="${w - M}" y="80" font-size="15" class="soft" text-anchor="end">of ${parts.length} parts you can explain</text>`
  + `<rect x="${M}" y="${TOP}" width="${w - 2 * M}" height="${deep}" rx="10" fill="${ROOM.wall}" class="rim" stroke-width="1.5"/>` + parts.map(drawPart).join('') + '</svg>';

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
const digs = ['ask me something harder', 'what breaks without it?', 'show me where I would change it'];
const quoteBox = (label, v, look) => `<h3>${label}</h3><blockquote class="${look}">${shown(v)}</blockquote>`;
const SIGN = { right: '●', thin: '◐', wrong: '✕' };
const steps = (p) => (p.trail ?? []).map((t) => `<li class="${t.is}"><i>${SIGN[t.is]}</i><div><small>${shown(t.q)}</small><p>${shown(t.a)}</p>${t.is === 'wrong' ? `<p class="truth">${shown(t.truth)}</p>` : ''}</div></li>`).join('');
const pane = (p) => `<h2>${shown(p.term)}</h2><p class="where">${/^https?:/.test(p.where) ? `<a href="${shown(p.where)}">${shown(p.where)}</a>` : shown(p.where)}</p><p class="why">${shown(p.why)}</p><p>${shown(p.meaning)}</p>`
  + `<h3>Keep for next time</h3><blockquote class="good">${shown(p.keep)}</blockquote>`
  + (p.knew ? quoteBox('You already knew', p.knew, 'given') : '') + (p.trail?.length ? `<h3>The way down</h3><ul class="steps">${steps(p)}</ul>` : '')
  + code(p) + (p.quote ? quoteBox('The source says', p.quote, 'given') : '') + `<h3>Dig deeper</h3><p class="dig">${digs.map((d) => `<button data-copy="Dig: ${shown(p.term)}, ${d}">${d}</button>`).join('')}</p>`;
const pairs = (name, list) => list?.length ? `<h2 class="next">${name}</h2><ol>${list.map(([what, then]) => `<li><b>${shown(what)}</b><p>${shown(then)}</p></li>`).join('')}</ol>` : '';
const cellsOf = (list) => list.map((r) => `<tr>${r.map((c) => `<td>${shown(c)}</td>`).join('')}</tr>`).join('');
const at = (p) => parts.indexOf(p) + 2;
const box = `<div class="box">${plan.map((row) => `<div>${row.map((p) => (filled(p) ? `<a class="${p.knew ? 'knew' : 'open'}" href="#s${at(p)}"><b>${shown(p.term)}</b><span>${shown(p.why)}</span></a>` : `<i class="${p === asking ? 'now' : ''}">${p === asking ? '?' : ''}</i>`)).join('')}</div>`).join('')}</div>`;
const headline = dark ? `You can explain ${lit} of ${parts.length} parts.<br>${dark} ${dark > 1 ? 'are' : 'is'} still dark.` : `You could explain ${known.length} of ${parts.length} parts.<br>Now you can explain all ${parts.length}.`;
const learned = said.length ? `<h2 class="next">What you learned</h2><dl>${said.map((p) => `<dt><a href="#s${at(p)}">${shown(p.term)}</a></dt><dd>${shown(p.keep)}</dd>`).join('')}</dl>` : '';
const home = `<h2 class="big">${headline}</h2><div class="two"><div>${quoteBox('Where you started', drill.start, 'late')}</div>${drill.summary ? `<div>${quoteBox('Now, in your words', drill.summary, 'good')}</div>` : ''}</div>${box}${learned}`
  + pairs('What turned up, worst first', drill.finds) + pairs('Still open', drill.open) + (drill.later ? `<h2 class="next">Can you still answer this next week?</h2><p class="why">${shown(drill.later)}</p>` : '');
// the way down: from what they said at the start, one branch a part, one node an answer, a lamp where it held
const toLight = (p) => { const steps = p.trail ?? [], i = steps.findIndex((t) => t.is === 'right'); return i < 0 ? steps : steps.slice(0, i + 1); }; // later pushes are on the part's own page
const way = `<h2>The way down</h2><p class="where">From what you said at the start, question by question, to where the light came on.</p><div class="way"><div class="root"><small>you said</small><p>${shown(drill.start)}</p></div><div class="paths">${parts.map((p) => `<div class="path">${toLight(p).map((t) => `<div class="node ${t.is}"><small>${shown(t.q)}</small><p>${SIGN[t.is]} ${shown(t.a)}</p></div>`).join('')}${filled(p) ? `<a class="node lamp ${p.knew ? 'knew' : 'open'}" href="#s${at(p)}">${shown(p.term)}</a>` : `<div class="node shut">${p === asking ? '?' : 'dark'}</div>`}</div>`).join('')}</div></div>`;
const items = [
  ['▦', 'Overview', home, 'board'],
  ['↳', 'The way down', way, 'board'],
  ...parts.map((p) => (filled(p) ? [p.knew ? '○' : '●', p.term, pane(p), p.knew ? 'given' : 'good'] : p === asking ? ['▶', '?', '<h2>?</h2><p>This one is being asked in the chat. Answer there and it opens here.</p>', 'ask'] : ['·', 'dark', '', 'shut'])),
  ...(drill.request ? [['→', 'Next time, ask', `<h2>Next time, ask for it like this</h2>${quoteBox('Before', drill.request[0], 'late')}${quoteBox('After', drill.request[1], 'good')}<p class="dig"><button data-copy="${shown(drill.request[1])}">copy the new request</button></p>`, 'more']] : []),
  ...(drill.facts?.length ? [['✓', 'Checked', `<h2>Checked</h2><table>${cellsOf(drill.facts)}</table>`, 'more']] : []),
];
const pageCss = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;grid-template:auto 1fr auto/minmax(220px,300px) 1fr;background:#1E1F1D;color:#F2F2EF;font:15px/1.6 ui-monospace,Menlo,Consolas,'DejaVu Sans Mono',monospace}
header,footer{grid-column:1/-1;padding:12px 24px;background:#2C2E2B;display:flex;gap:20px;align-items:baseline;flex-wrap:wrap}h1{font-size:15px;margin:0}header span{color:${ROOM.open}}footer{color:#A5A7A1;font-size:13px}kbd{font:inherit;color:#F2F2EF}
nav{padding:20px 12px;border-right:1px solid #3A3D39}nav a,nav div{display:grid;grid-template-columns:2ch 1fr;gap:8px;padding:5px 12px;border-radius:6px;color:inherit;text-decoration:none;overflow-wrap:anywhere}nav a:hover{background:#2C2E2B}nav a[aria-current]{background:#F2F2EF;color:#1E1F1D}
nav .more-first{margin-top:16px}.shut{color:#6F726B}nav a:not([aria-current]) :is(.good,.ask){color:${ROOM.open}}a:focus-visible,button:focus-visible{outline:2px solid #6CB6FF;outline-offset:2px}
main{padding:28px 36px 48px;min-width:0}section{max-width:88ch}section[hidden]{display:none}#v0{max-width:980px}#v1{max-width:none}dl{margin:18px 0 0;display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:12px 20px}dt{font-weight:700}dt a{text-decoration-color:#6F726B;text-underline-offset:4px}dd{margin:0}.box{margin-top:32px}.steps{list-style:none;margin:0;padding:0}.steps li{display:grid;grid-template-columns:2ch 1fr;gap:12px;margin:0;padding:0 0 16px;position:relative}.steps li:not(:last-child)::before{content:'';position:absolute;left:.5ch;top:24px;bottom:0;border-left:1px solid #5E615C}.steps i{font-style:normal}.steps p{margin:2px 0}small{font-size:13px;color:#A5A7A1}.right i,.right p{color:#FFC078}.steps .wrong>div>p:not(.truth){color:#A5A7A1;text-decoration:line-through;text-decoration-color:#6F726B}.way{margin-top:28px;overflow-x:auto;padding-bottom:16px}.root{background:#2C2E2B;border-radius:6px;padding:12px 16px;max-width:680px}.root p{margin:4px 0}.paths{margin-left:16px;padding-top:12px;position:relative;width:max-content}.paths::before{content:'';position:absolute;left:0;top:0;height:12px;border-left:1px solid #5E615C}.path{display:flex;align-items:center;padding:8px 0 8px 24px;position:relative}.path::before{content:'';position:absolute;left:0;top:0;bottom:0;border-left:1px solid #5E615C}.path:last-child::before{bottom:50%}.path::after{content:'';position:absolute;left:0;top:50%;width:24px;border-top:1px solid #5E615C}.node{width:210px;flex:none;border:1px solid #4A4D48;border-radius:6px;padding:9px 12px;font-size:13px;line-height:1.45;margin-right:24px;position:relative;overflow-wrap:anywhere;color:inherit;text-decoration:none}.node p{margin:3px 0 0}.node small{font-size:12px}.node:not(:last-child)::after{content:'';position:absolute;left:100%;top:50%;width:25px;border-top:1px solid #5E615C}.node.wrong{border-style:dashed}.node.wrong p{color:#A5A7A1}.node.right{border-color:${ROOM.open}}.lamp{width:auto;font-weight:700;color:${ROOM.ink}}.lamp.open{background:linear-gradient(200deg,#C9762B,#4A2C12)}.lamp.knew{background:#4C4840}.big{font-size:26px;margin-bottom:24px}.next{margin-top:44px}.box{background:${ROOM.wall};border:1px solid #4A4D48;border-radius:10px;padding:10px;display:grid;gap:10px}.box>div{display:flex;gap:10px}.box a,.box i{flex:1 1 0;min-width:0;min-height:132px;border-radius:5px;padding:16px;display:flex;flex-direction:column;gap:8px;text-decoration:none;color:${ROOM.ink};background:${ROOM.dark};overflow-wrap:anywhere}.box span{font-size:14px;line-height:1.5}.box .open{background:radial-gradient(circle at 100% 0,#F2963A,#6B3F17 38%,#2B1C10)}.box .knew{background:radial-gradient(circle at 100% 0,#C9C2B4,#4C4840 38%,#24221F)}.box a:hover{filter:brightness(1.18)}.box b{padding-right:14px}.box .now{outline:2px solid ${ROOM.open};outline-offset:-2px;font:700 34px/1 ui-monospace,Menlo,monospace;color:${ROOM.open};align-items:center;justify-content:center}h2{font-size:22px;line-height:1.3;margin:0;overflow-wrap:anywhere}h3{font-size:13px;font-weight:400;color:#A5A7A1;margin:28px 0 8px}p{margin:8px 0;overflow-wrap:anywhere}.where{color:#A5A7A1;margin:2px 0 18px}
blockquote{margin:0;padding:10px 16px;background:#2C2E2B;border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere}blockquote.late{color:#A5A7A1}blockquote.good{color:#FFC078}.two{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:8px}.two>div{flex:1 1 320px}ol{padding-left:3ch;margin-top:20px}li{margin-bottom:22px;padding-left:1ch}li b{font-size:17px}li p{color:#C9CBC6}.why{font-size:18px;line-height:1.5}main a{color:inherit}main>section>h3:first-of-type{margin-top:24px}pre{margin:0;padding:10px 0;background:#151614;border-radius:6px;overflow-x:auto;font:inherit;font-size:14px}pre span{display:block;padding:0 16px;width:max-content;min-width:100%}pre i{display:inline-block;width:4ch;margin-right:2ch;text-align:right;font-style:normal;color:#8A8D86}pre .hit{background:#3A3420}
.dig{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;font-size:14px;color:inherit;background:none;border:1px solid #5E615C;border-radius:6px;padding:6px 12px;cursor:pointer}button:hover{background:#2C2E2B}table{border-collapse:collapse;margin-top:16px}td{padding:8px 16px 8px 0;border-top:1px solid #3A3D39;vertical-align:top;overflow-wrap:anywhere}td:nth-child(2){white-space:nowrap}
@media(max-width:720px){.box>div{flex-direction:column}.box a,.box i{min-height:84px}body{grid-template:auto auto 1fr auto/1fr}nav{border-right:0;border-bottom:1px solid #3A3D39;padding:12px}main{padding:20px}footer{display:none}td{display:block;border:0;padding:2px 0}tr{display:block;border-top:1px solid #3A3D39;padding:8px 0}}`;
const pageJs = `const links=[...document.querySelectorAll('nav a')],secs=[...document.querySelectorAll('section')];
const show=()=>{const id=secs.some(s=>'#s'+s.id.slice(1)===location.hash)?location.hash:'#s0';secs.forEach(s=>s.hidden='#s'+s.id.slice(1)!==id);links.forEach(a=>a.getAttribute('href')===id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
const go=(a)=>{if(a){history.replaceState(null,'',a.getAttribute('href'));show();a.focus();scrollTo(0,0)}};
const jump=()=>{show();innerWidth>720?scrollTo(0,0):secs.find(s=>!s.hidden).scrollIntoView()};
let busy=0;addEventListener('hashchange',jump);show();
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;busy=Date.now();const i=links.findIndex(a=>a.hasAttribute('aria-current')),d={ArrowDown:1,j:1,ArrowUp:-1,k:-1}[e.key];if(d){e.preventDefault();go(links[i+d])}});
addEventListener('pointerdown',()=>busy=Date.now());
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const was=b.textContent;try{await navigator.clipboard.writeText(b.dataset.copy)}catch{const t=document.createElement('textarea');t.value=b.dataset.copy;document.body.append(t);t.select();document.execCommand('copy');t.remove()}b.textContent='copied, paste it in the chat';setTimeout(()=>b.textContent=was,2000)});`;
const nav = items.map(([sign, name, , look], k) => { const mark = `<span class="${look}">${sign}</span><span>${shown(name)}</span>`; return look === 'shut' ? `<div class="shut">${mark}</div>` : `<a href="#s${k}"${look === 'more' && items[k - 1][3] !== 'more' ? ' class="more-first"' : ''}>${mark}</a>`; }).join('');
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>${pageCss}</style><header><h1>${shown(title)}</h1></header><nav aria-label="Parts">${nav}</nav><main>${items.map(([, , body, look], k) => (look === 'shut' ? '' : `<section id="v${k}">${body}</section>`)).join('')}</main><footer><span><kbd>↑ ↓</kbd> move</span><span>○ you knew</span><span>● held</span><span>◐ stopped short</span><span>✕ missed</span></footer><script>${pageJs}${asking ? "setInterval(()=>{if(Date.now()-busy>8000&&!String(getSelection()))location.reload()},3000)" : ''}</script></html>`);
const png = spawnSync('rsvg-convert', ['-z', '2', path.join(dir, 'board.svg'), '-o', path.join(dir, 'board.png')]).status === 0; // optional: without it the report links the SVG

// ---- report
const row = (cells) => '| ' + cells.map((c) => String(c ?? '').replace(/\\(?=\\*\|)/g, '\\\\').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')).join(' | ') + ' |';
const table = (name, head, rows) => rows.length ? `\n## ${name}\n\n${row(head)}\n|${head.map(() => ' --- |').join('')}\n${rows.map(row).join('\n')}\n` : '';
save('REPORT.md', `# ${title}\n\n![${title.replace(/[[\]\\]/g, '\\$&')}](${png ? 'board.png' : 'board.svg'})\n`
  + `\nYou could explain ${known.length} of ${parts.length} parts at the start, and ${lit} now.${dark ? ` ${dark} still dark.` : ''}\n`
  + `\n**Where you started:** ${drill.start.replace(/\s*\n\s*/g, ' ')}\n` + (drill.summary ? `\n**Now:** ${drill.summary.replace(/\s*\n\s*/g, ' ')}\n` : '')
  + table('What you learned', ['Part', 'Keep for next time'], said.map((p) => [`**${p.term}**`, p.keep]))
  + table('What turned up', ['Found', 'What to do'], drill.finds ?? [])
  + table('Still open', ['Nobody has checked', 'How to check'], drill.open ?? [])
  + (drill.later ? `\n## Can you still answer this next week?\n\n${drill.later}\n` : '')
  + table('What you can explain now', ['Part', 'Why it matters', 'What it is', 'You said', 'Where'], parts.filter(filled).map((p) => [`**${p.term}**`, p.why, p.meaning, `“${p.knew ?? p.words}”` + (p.knew ? ' (at the start)' : ''), /^https?:/.test(p.where) ? p.where : '`' + p.where + '`']))
  + (parts.some((p) => p.trail?.length) ? `\n## The way down\n${parts.filter((p) => p.trail?.length).map((p) => `\n**${filled(p) ? p.term : 'Still dark'}**\n\n${p.trail.map((t) => `- ${SIGN[t.is]} ${t.q} → “${t.a.replace(/\s*\n\s*/g, ' ')}”${t.is === 'wrong' ? ` (${t.truth.replace(/\s*\n\s*/g, ' ')})` : ''}`).join('\n')}\n`).join('')}` : '')
  + table('Next time, ask for it like this', ['Before', 'After'], drill.request ? [drill.request] : [])
  + table('Checked', ['Claim', 'Verdict', 'Source'], drill.facts ?? [])
  + (drill.openers?.length ? `\n## Opening lines\n\n${drill.openers.map((o) => '- ' + o).join('\n')}\n` : ''));

// ---- what stays after many drills: one file beside them, newest first
const shelf = path.dirname(path.resolve(dir));
if (path.basename(shelf) === 'drills') {
  const flat = (v) => String(v).replace(/\s+/g, ' ').trim();
  const past = fs.readdirSync(shelf).sort().reverse().flatMap((name) => {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(shelf, name, 'drill.json'), 'utf8'), clean), got = d.parts.filter((p) => isTexts([p.term, p.keep]) && p.trail?.some((t) => t.is === 'right'));
      return got.length ? [`\n## ${flat(d.title)}\n\n[${name}](${encodeURI(name)}/REPORT.md)\n\n${got.map((p) => `- **${flat(p.term)}**: ${flat(p.keep)}`).join('\n')}\n${isText(d.later) ? `\nAsk me again: ${flat(d.later)}\n` : ''}`] : [];
    } catch { return []; }
  });
  if (past.length) save('../LEARNED.md', `# What I have learned\n${past.join('')}`);
}

// ---- map for the chat: short, because it prints again after every answer and the question has to stay in sight
const WIDE = 76, BAR = 26;
const cells = (s) => letters(s).reduce((n, g) => { const c = g.codePointAt(0); return n + ((c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x1f000 ? 2 : 1); }, 0);
const fitsIn = (max) => (t) => cells(t) <= max;
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - cells(s)));
const names = Math.max(12, ...parts.filter(filled).map((p) => cells(p.term)));
const rows = [...known, ...said, ...(asking ? [asking] : [])].map((p) => {
  if (p === asking) return '▶  ?';
  const [one, ...more] = wrap(p.why, fitsIn(WIDE - names - 6), 3);
  return [`${p.knew ? '○' : '●'}  ${pad(p.term, names)}   ${one}`, ...more.map((line) => ' '.repeat(names + 6) + line)].join('\n');
});
rows.push('', '○ you knew   ● opened here' + (dark ? `   ${dark} still dark` : ''));
const n = Math.round((lit / parts.length) * BAR), edge = n && n < BAR ? '▓▒░' : '';
const bar = '█'.repeat(n - edge.length) + edge + '·'.repeat(BAR - n);
if (verb && verb !== 'right' && !byId(id).words) console.log(`(not for the chat) Saved. "${id}" is still dark and the map has not changed. ${verb === 'thin' ? 'Go one step further down from what they said' : 'Ask something narrower, or explain if they are stuck'}. Save the answer that holds with: right ${id}`);
else console.log([wrap(title, fitsIn(WIDE), 1)[0], `${bar}  ${count}`, '', ...rows].join('\n').replaceAll('```', "'''"));
const missing = ['summary', 'request', 'finds', 'open', 'later', 'facts'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every room is lit; REPORT.md still needs ${missing.join(', ')}. The summary is theirs, the rest is yours to write`);
