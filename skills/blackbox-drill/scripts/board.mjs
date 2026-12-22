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
const one = (v) => String(v).replace(/\s+/g, ' ').trim();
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
if (!isText(drill.what)) problems.push('needs what: one plain sentence for someone who has never seen this thing');
if ('look' in drill && !(isText(drill.look) && /\.(png|jpe?g|webp)$/i.test(drill.look) && !path.relative(base, path.resolve(base, drill.look)).startsWith('..') && fs.statSync(path.resolve(base, drill.look), { throwIfNoEntry: false })?.isFile())) problems.push(`look "${drill.look}" is not a png, jpg or webp under ${base}`);
if (!isText(drill.start)) problems.push('needs start: what they said when you asked how it works, word for word');
if (parts.every((p) => p.knew)) problems.push('they knew every part; look for what they left out');
parts.forEach((p, i) => {
  const say = (m) => problems.push(`${p.id ?? 'part ' + (i + 1)}: ${m}`);
  if (!isTexts([p.id, p.ask, p.answer, p.term, p.keep])) return say('needs id, ask, answer, term and keep');
  if ([...p.ask].length > 90) say('ask is too long; one short question in everyday words');
  if ('from' in p && !(isText(p.from) && isText(drill.start) && one(drill.start).includes(one(p.from)))) say(`from "${p.from}" is not in start; copy the words they used, or leave from out if they never mentioned it`);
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
const text = (x, y, size, tone, s, more = '') => `<text x="${x}" y="${y}" font-size="${size}" class="${tone}" ${more}>${esc(s)}</text>`;
const mono = `font-family="Menlo, Consolas, 'DejaVu Sans Mono', monospace"`, bold = 'font-weight="700"';
const known = parts.filter((p) => p.knew), said = parts.filter((p) => p.words), lit = known.length + said.length;
const M = 36, WALL = 10, TOP = 104, w = 1020;
// two floors, three for nine rooms, as even as they go: a lone room on the last floor looks like a mistake
const floors = parts.length > 8 ? 3 : 2, plan = [];
for (let left = [...parts], f = floors; f; f--) plan.push(left.splice(0, Math.ceil(left.length / f)));
const floorOf = (p) => plan.findIndex((row) => row.includes(p)), wide = (p) => { const n = plan[floorOf(p)].length; return (w - 2 * M - WALL * (n + 1)) / n; };
const about = (p) => wrap(p.ask, within(17.5, wide(p) - 40), 5);
const tall = plan.map((row) => 66 + 24 * Math.max(3, ...row.filter(filled).map((p) => about(p).length)));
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
    + about(p).map((line, k) => say(38 + k * 24, 17, line, ROOM.ink, bold)).join('') + say(H - 16, 13.5, p.term, ROOM.soft);
};
const count = `${lit}/${parts.length}`, dark = parts.length - lit;
const legend = [[ROOM.knew, 'you could answer'], [ROOM.open, 'opened here'], ...(lit < parts.length ? [[ROOM.dark, 'still dark']] : [])].reduce(([out, x], [fill, label]) => [out + `<rect x="${x}" y="65" width="14" height="14" rx="3" fill="${fill}" class="rim"/><text x="${x + 22}" y="77" font-size="15" class="soft">${label}</text>`, x + 44 + width(label, 15)], ['', M])[0];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Helvetica Neue', 'Segoe UI', Roboto, 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif"><style>${css}</style><defs>${lamps}</defs>`
  + `<rect width="${w}" height="${h}" rx="14" class="page"/><text x="${M}" y="46" font-size="25" class="title" ${bold}>${esc(wrap(title, within(26, 620), 1)[0])}</text>${legend}`
  + `<text x="${w - M}" y="58" font-size="34" class="title" text-anchor="end" ${bold}>${known.length} → ${lit}</text><text x="${w - M}" y="80" font-size="15" class="soft" text-anchor="end">of ${parts.length} questions you can answer</text>`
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
  return `<h3>Where it is: ${shown(name)}, line ${at}</h3><pre>${all.slice(first, last).map((l, k) => `<span${first + k + 1 === +at ? ' class="hit"' : ''}><i>${first + k + 1}</i>${shown(l.slice(0, 200)) || ' '}</span>`).join('')}</pre>`;
};
const digs = ['ask me something harder', 'what breaks without it?', 'show me where I would change it'];
const at = (p) => parts.indexOf(p) + 2;
const quoteBox = (label, v, look) => `<h3>${label}</h3><blockquote class="${look}">${shown(v)}</blockquote>`;
const SIGN = { right: '●', thin: '◐', wrong: '✕' };
const steps = (p) => (p.trail ?? []).map((t) => `<li class="${t.is}"><i>${SIGN[t.is]}</i><div><small>${shown(t.q)}</small><p>${shown(t.a)}</p>${t.is === 'wrong' ? `<p class="truth">${shown(t.truth)}</p>` : ''}</div></li>`).join('');
const linked = (v) => (/^https?:\/\/\S+$/.test(v) ? `<a href="${shown(v)}">${shown(v)}</a>` : shown(v));
const pane = (p) => `<h2>${shown(p.ask)}</h2>${p.from ? `<p class="where">Behind your words “${shown(p.from)}”</p>` : '<p class="where">You did not mention this</p>'}<p class="why">${shown(p.answer)}</p><p class="term">The word for it: <b>${shown(p.term)}</b></p>`
  + `<h3>Keep for next time</h3><p>${shown(p.keep)}</p>`
  + (p.knew ? quoteBox('You could already answer it', p.knew, 'given') : '') + (p.trail?.length ? `<h3>How you got there</h3><ul class="steps">${steps(p)}</ul>` : '')
  + (/^https?:/.test(p.where) ? `<h3>Where it says so</h3><p>${linked(p.where)}</p>` : code(p)) + (p.quote ? quoteBox('The source says', p.quote, 'given') : '') + `<h3>Dig deeper</h3><p class="dig">${digs.map((d) => `<button data-copy="Dig: ${shown(p.term)}, ${d}">${d}</button>`).join('')}</p>`;
const pairs = (name, list) => list?.length ? `<h2 class="next">${name}</h2><ol>${list.map(([what, then]) => `<li><b>${shown(what)}</b><p>${shown(then)}</p></li>`).join('')}</ol>` : '';
const factsOf = (list) => `<div class="facts">${list.map(([claim, verdict, source]) => `<div class="fact"><p>${shown(claim)}</p><small><b>${verdict[0].toUpperCase() + verdict.slice(1)}</b> · ${linked(source)}</small></div>`).join('')}</div>`;
// the questions hang off the words they came from, in the order they said them; what they never mentioned comes last
const spot = (p) => (p.from ? one(drill.start).indexOf(one(p.from)) : Infinity), groups = [];
for (const p of [...parts].sort((a, b) => spot(a) - spot(b) || 0)) { const key = p.from ? one(p.from) : ''; const g = groups.find((x) => x.key === key); if (g) g.list.push(p); else groups.push({ key, list: [p] }); }
const card = (p) => (filled(p) ? `<a class="${p.knew ? 'knew' : 'open'}" href="#s${at(p)}"><b>${shown(p.ask)}</b><span>${shown(p.answer)}</span></a>` : `<i class="${p === asking ? 'now' : ''}">${p === asking ? '?' : ''}</i>`);
const behind = groups.map((g) => `<div class="behind"><p>${g.key ? `“${shown(g.key)}”` : 'What you did not mention'}</p><div class="box">${g.list.map(card).join('')}</div></div>`).join('');
const many = (n) => `${n} question${n === 1 ? '' : 's'}`;
const headline = dark ? `Behind those words: ${many(parts.length)}. You can answer ${lit}.` : `Behind those words were ${many(parts.length)}. You could answer ${known.length || 'none'}. Now you can answer them all.`;
const learned = said.length ? `<h2 class="next">Keep for next time</h2><ul class="keeps">${said.map((p) => `<li>${shown(p.keep)}</li>`).join('')}</ul>` : '';
const shot = drill.look ? `<img src="data:image/${path.extname(drill.look).slice(1).toLowerCase().replace('jpg', 'jpeg')};base64,${fs.readFileSync(path.resolve(base, drill.look)).toString('base64')}" alt="">` : '';
const home = `<div class="intro"><div><h2 class="big">${shown(title)}</h2><p class="why">${shown(drill.what)}</p>${quoteBox('How you said it works', drill.start, 'say')}</div>${shot}</div><h2 class="next">${headline}</h2>${behind}${drill.summary ? `<h2 class="next">How you explain it now</h2><blockquote class="good">${shown(drill.summary)}</blockquote>` : ''}`
  + pairs('What to fix, worst first', drill.finds) + learned + pairs('Still open', drill.open) + (drill.later ? `<h2 class="next">Can you still answer this next week?</h2><p class="why">${shown(drill.later)}</p>` : '');
// the way down: from what they said at the start, one branch a part, one node an answer, a lamp where it held
const toLight = (p) => { const steps = p.trail ?? [], i = steps.findIndex((t) => t.is === 'right'); return i < 0 ? steps : steps.slice(0, i + 1); }; // later pushes are on the part's own page
const way = `<h2>How you got there</h2><p class="where">From what you said at the start, question by question, to where the light came on.</p><div class="way"><div class="root"><small>you said</small><p>${shown(drill.start)}</p></div><div class="paths">${parts.map((p) => `<div class="path">${toLight(p).map((t) => `<div class="node ${t.is}"><small>${shown(t.q)}</small><p>${SIGN[t.is]} ${shown(t.a)}</p></div>`).join('')}${filled(p) ? `<a class="node lamp ${p.knew ? 'knew' : 'open'}" href="#s${at(p)}">${shown(p.ask)}</a>` : `<div class="node shut">${p === asking ? '?' : 'dark'}</div>`}</div>`).join('')}</div></div>`;
const items = [
  ['▦', 'Overview', home, 'board'],
  ['↳', 'How you got there', way, 'board'],
  ...parts.map((p) => (filled(p) ? [p.knew ? '○' : '●', p.ask, pane(p), p.knew ? 'given' : 'good'] : p === asking ? ['▶', '?', '<h2>?</h2><p>This one is being asked in the chat. Answer there and it opens here.</p>', 'ask'] : ['·', 'dark', '', 'shut'])),
  ...(drill.request ? [['→', 'Next time, ask', `<h2>Next time, ask for it like this</h2>${quoteBox('Before', drill.request[0], 'late')}${quoteBox('After', drill.request[1], 'good')}<p class="dig"><button data-copy="${shown(drill.request[1])}">copy the new request</button></p>`, 'more']] : []),
  ...(drill.facts?.length ? [['✓', 'Checked', `<h2>Checked</h2>${factsOf(drill.facts)}`, 'more']] : []),
];
// prose is set in the reader's own sans at a book's line length; only code is monospaced. Orange marks what lit up and is never the colour of a paragraph
const pageCss = `:root{color-scheme:dark;--ink:#ECECE8;--soft:#B3B5AF;--line:#3A3C39;--raise:#262826;--lit:${ROOM.open};--mono:ui-monospace,Menlo,Consolas,'DejaVu Sans Mono',monospace}
*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:300px minmax(0,1fr);background:#1A1B1A;color:var(--ink);font:17px/1.6 system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans',sans-serif;overflow-wrap:anywhere;${/[\uac00-\ud7a3]/.test(title + drill.start) ? 'word-break:keep-all' : ''}}
nav{position:sticky;top:0;height:100vh;overflow-y:auto;padding:28px 12px 20px;border-right:1px solid var(--line);font-size:15px;line-height:1.4;display:flex;flex-direction:column;gap:2px}h1{font-size:15px;line-height:1.4;margin:0 12px 16px}
nav a,nav div{display:grid;grid-template-columns:16px 1fr;gap:10px;padding:7px 12px;border-radius:6px;color:var(--soft);text-decoration:none}nav a:hover{background:var(--raise)}nav a[aria-current]{background:#343734;color:#fff}nav .good,nav .ask{color:var(--lit)}nav .more-first{margin-top:16px}nav .shut{color:#7C7F78}
nav footer{margin-top:auto;padding:20px 12px 0;font-size:13px;line-height:1.7;color:#969991}nav footer span{display:block}
main{padding:48px 56px 96px;min-width:0}section{max-width:680px}section[hidden]{display:none}#v0{max-width:920px}#v0>:not(.behind,.intro){max-width:680px}.intro{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:48px;align-items:start}.intro img{width:300px;max-height:340px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line)}.intro .why{margin-top:12px;color:var(--soft)}blockquote.say{font-size:22px;line-height:1.45}.behind{margin-top:32px}.behind>p{font-size:18px;margin:0 0 10px;color:var(--soft)}.term{color:var(--soft)}.term b{color:var(--ink);font-weight:600}.keeps{margin:0;padding-left:20px}.keeps li{margin:0 0 12px;padding-left:4px}#v1{max-width:none}
h2{font-size:28px;line-height:1.25;letter-spacing:-.01em;margin:0;text-wrap:balance}.big{font-size:34px}.next{font-size:24px;margin:64px 0 20px}h3{font-size:14px;line-height:1.4;font-weight:600;color:var(--soft);margin:36px 0 8px}p{margin:8px 0;text-wrap:pretty}small{font-size:14px;line-height:1.4;color:var(--soft)}
.where{font-size:15px;color:var(--soft);margin:8px 0 24px}.why{font-size:20px;line-height:1.5;margin:0 0 8px}main a{color:inherit;text-decoration-color:#73766F;text-underline-offset:4px}
blockquote{margin:0;white-space:pre-wrap}blockquote.late{color:var(--soft)}blockquote.good{font-size:20px;line-height:1.5}
.box{background:${ROOM.wall};border:1px solid var(--line);border-radius:10px;padding:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px}.box a,.box i{min-width:0;min-height:112px;min-height:128px;border-radius:5px;padding:16px;display:flex;flex-direction:column;gap:6px;text-decoration:none;color:#fff;background:${ROOM.dark}}.box b{font-size:17px;line-height:1.35;padding-right:28px;text-wrap:balance}.box span{font-size:15px;line-height:1.45;color:#F0E4D4}
.box .open{background:radial-gradient(circle at 100% 0,#E58A34,#7B4819 20%,#432913 55%,#33210F)}.box .knew{background:radial-gradient(circle at 100% 0,#BDB6A8,#5A564D 20%,#383632 55%,#2C2B28)}.box a:hover{filter:brightness(1.15)}.box .now{outline:2px solid var(--lit);outline-offset:-2px;font:700 34px/1 var(--mono);color:var(--lit);align-items:center;justify-content:center}
ol{list-style:none;margin:0;padding:0;counter-reset:n}ol li{counter-increment:n;display:grid;grid-template-columns:32px 1fr;padding:18px 0;border-top:1px solid var(--line)}ol li::before{content:counter(n);color:var(--soft);font-variant-numeric:tabular-nums}li b{font-size:18px;line-height:1.45;font-weight:600}li p{grid-column:2;margin:6px 0 0;color:var(--soft)}
.steps{list-style:none;margin:16px 0 0;padding:0}.steps li{display:grid;grid-template-columns:16px 1fr;gap:14px;padding-bottom:24px;position:relative}.steps li:not(:last-child)::before{content:'';position:absolute;left:7px;top:26px;bottom:0;border-left:1px solid #5E615C}.steps i{font-style:normal;font-size:15px;line-height:1.5;text-align:center;color:var(--soft)}.steps p{margin:2px 0 0;color:var(--ink)}.steps .right i{color:var(--lit)}.steps .wrong p:not(.truth){color:var(--soft)}
.way{margin-top:32px;overflow-x:auto;padding-bottom:16px}.root{background:var(--raise);border-radius:6px;padding:14px 18px;max-width:680px}.root p{margin:4px 0 0;white-space:pre-line}.paths{margin-left:16px;padding-top:12px;position:relative;width:max-content}.paths::before{content:'';position:absolute;left:0;top:0;height:12px;border-left:1px solid #5E615C}.path{display:flex;align-items:center;padding:8px 0 8px 24px;position:relative}.path::before{content:'';position:absolute;left:0;top:0;bottom:0;border-left:1px solid #5E615C}.path:last-child::before{bottom:50%}.path::after{content:'';position:absolute;left:0;top:50%;width:24px;border-top:1px solid #5E615C}
.node{width:232px;flex:none;border:1px solid #4A4D48;border-radius:6px;padding:10px 14px;font-size:15px;line-height:1.45;margin-right:24px;position:relative;color:inherit;text-decoration:none}.node p{margin:4px 0 0}.node small{font-size:13px}.node:not(:last-child)::after{content:'';position:absolute;left:100%;top:50%;width:25px;border-top:1px solid #5E615C}.node.wrong{border-style:dashed}.node.wrong p{color:var(--soft)}.node.right{border-color:var(--lit)}.lamp{width:220px;font-weight:600;color:#fff}.lamp.open{background:#7B4819;border-color:#7B4819}.lamp.knew{background:#4C4840}
pre{margin:0;padding:12px 0;background:#111211;border-radius:6px;overflow-x:auto;font:14px/1.6 var(--mono);overflow-wrap:normal}pre span{display:block;padding:0 16px;width:max-content;min-width:100%}pre i{display:inline-block;width:4ch;margin-right:2ch;text-align:right;font-style:normal;color:#8A8D86}pre .hit{background:#3A3420}
.dig{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;font-size:15px;color:inherit;background:none;border:1px solid #5E615C;border-radius:6px;padding:6px 14px;cursor:pointer}button:hover{background:var(--raise)}a:focus-visible,button:focus-visible{outline:2px solid #6CB6FF;outline-offset:2px}
.fact{padding:16px 0;border-top:1px solid var(--line)}.fact p{margin:0}.fact small{display:block;margin-top:4px}.fact small b{color:var(--ink);font-weight:600}.facts{margin-top:24px}
@media(max-width:820px){body{display:block}nav{height:auto;flex-direction:row;overflow-x:auto;padding:8px;border-right:0;border-bottom:1px solid var(--line);background:#1A1B1A;z-index:1}nav a,nav div{flex:none;grid-template-columns:auto auto;gap:6px}nav .more-first{margin-top:0}nav h1,nav footer{display:none}main{padding:28px 20px 64px}.big{font-size:28px}.next{margin-top:48px}.intro{grid-template-columns:1fr;gap:24px}.intro img{width:100%;max-height:260px}.box a,.box i{min-height:84px}nav a span:last-child{max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}`;
const pageJs = `const links=[...document.querySelectorAll('nav a')],secs=[...document.querySelectorAll('section')];
const show=()=>{const id=secs.some(s=>'#s'+s.id.slice(1)===location.hash)?location.hash:'#s0';secs.forEach(s=>s.hidden='#s'+s.id.slice(1)!==id);links.forEach(a=>a.getAttribute('href')===id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));document.querySelector('nav a[aria-current]').scrollIntoView({block:'nearest',inline:'center'})};
const go=(a)=>{if(a){history.replaceState(null,'',a.getAttribute('href'));show();a.focus();scrollTo(0,0)}};
const jump=()=>{show();scrollTo(0,0)};
let busy=0;addEventListener('hashchange',jump);show();
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;busy=Date.now();const i=links.findIndex(a=>a.hasAttribute('aria-current')),d={j:1,k:-1}[e.key]??(document.activeElement.closest('nav')?{ArrowDown:1,ArrowUp:-1}[e.key]:0);if(d){e.preventDefault();go(links[i+d])}});
addEventListener('pointerdown',()=>busy=Date.now());
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const was=b.textContent;try{await navigator.clipboard.writeText(b.dataset.copy)}catch{const t=document.createElement('textarea');t.value=b.dataset.copy;document.body.append(t);t.select();document.execCommand('copy');t.remove()}b.textContent='copied, paste it in the chat';setTimeout(()=>b.textContent=was,2000)});`;
const nav = items.map(([sign, name, , look], k) => { const mark = `<span class="${look}">${sign}</span><span>${shown(name)}</span>`; return look === 'shut' ? `<div class="shut">${mark}</div>` : `<a href="#s${k}"${look === 'more' && items[k - 1][3] !== 'more' ? ' class="more-first"' : ''}>${mark}</a>`; }).join('');
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>${pageCss}</style><nav aria-label="Parts"><h1>${shown(title)}</h1>${nav}<footer><span>○ you could already answer</span><span>● it held</span><span>◐ stopped short</span><span>✕ missed</span></footer></nav><main>${items.map(([, , body, look], k) => (look === 'shut' ? '' : `<section id="v${k}">${body}</section>`)).join('')}</main><script>${pageJs}${asking ? "setInterval(()=>{if(Date.now()-busy>8000&&!String(getSelection()))location.reload()},3000)" : ''}</script></html>`);
const png = spawnSync('rsvg-convert', ['-z', '2', path.join(dir, 'board.svg'), '-o', path.join(dir, 'board.png')]).status === 0; // optional: without it the report links the SVG

// ---- report
const row = (cells) => '| ' + cells.map((c) => String(c ?? '').replace(/\\(?=\\*\|)/g, '\\\\').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')).join(' | ') + ' |';
const table = (name, head, rows) => rows.length ? `\n## ${name}\n\n${row(head)}\n|${head.map(() => ' --- |').join('')}\n${rows.map(row).join('\n')}\n` : '';
save('REPORT.md', `# ${title}\n\n![${title.replace(/[[\]\\]/g, '\\$&')}](${png ? 'board.png' : 'board.svg'})\n`
  + `\n${one(drill.what)}\n\nYou could answer ${known.length} of ${many(parts.length)} about it at the start, and ${lit} now.${dark ? ` ${dark} still dark.` : ''}\n`
  + `\n**Where you started:** ${drill.start.replace(/\s*\n\s*/g, ' ')}\n` + (drill.summary ? `\n**Now:** ${drill.summary.replace(/\s*\n\s*/g, ' ')}\n` : '')
  + table('What you learned', ['Question', 'Keep for next time'], said.map((p) => [p.ask, p.keep]))
  + table('What turned up', ['Found', 'What to do'], drill.finds ?? [])
  + table('Still open', ['Nobody has checked', 'How to check'], drill.open ?? [])
  + (drill.later ? `\n## Can you still answer this next week?\n\n${drill.later}\n` : '')
  + table('What you can answer now', ['Behind your words', 'Question', 'Answer', 'The word for it', 'You said', 'Where'], parts.filter(filled).map((p) => [p.from ? `“${p.from}”` : 'not mentioned', `**${p.ask}**`, p.answer, p.term, `“${p.knew ?? p.words}”` + (p.knew ? ' (at the start)' : ''), /^https?:/.test(p.where) ? p.where : '`' + p.where + '`']))
  + (parts.some((p) => p.trail?.length) ? `\n## How you got there\n${parts.filter((p) => p.trail?.length).map((p) => `\n**${filled(p) ? p.ask : 'Still dark'}**\n\n${p.trail.map((t) => `- ${SIGN[t.is]} ${t.q} → “${t.a.replace(/\s*\n\s*/g, ' ')}”${t.is === 'wrong' ? ` (${t.truth.replace(/\s*\n\s*/g, ' ')})` : ''}`).join('\n')}\n`).join('')}` : '')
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
const rows = [...known, ...said, ...(asking ? [asking] : [])].map((p) => {
  if (p === asking) return '▶  ?';
  const [head, ...more] = wrap(`${p.ask}  (${p.term})`, fitsIn(WIDE - 3), 3);
  return [`${p.knew ? '○' : '●'}  ${head}`, ...more.map((line) => '   ' + line)].join('\n');
});
rows.push('', '○ you could answer   ● opened here' + (dark ? `   ${dark} still dark` : ''));
const n = Math.round((lit / parts.length) * BAR), edge = n && n < BAR ? '▓▒░' : '';
const bar = '█'.repeat(n - edge.length) + edge + '·'.repeat(BAR - n);
if (verb && verb !== 'right' && !byId(id).words) console.log(`(not for the chat) Saved. "${id}" is still dark and the map has not changed. ${verb === 'thin' ? 'Go one step further down from what they said' : 'Ask something narrower, or explain if they are stuck'}. Save the answer that holds with: right ${id}`);
else console.log([wrap(title, fitsIn(WIDE), 1)[0], `${bar}  ${count}`, '', ...rows].join('\n').replaceAll('```', "'''"));
const missing = ['summary', 'request', 'finds', 'open', 'later', 'facts'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every room is lit; REPORT.md still needs ${missing.join(', ')}. The summary is theirs, the rest is yours to write`);
