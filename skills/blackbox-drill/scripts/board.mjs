#!/usr/bin/env node
// node board.mjs <folder>               draw <folder>/drill.json: board.html, board.svg, board.png, REPORT.md, and a map for the chat
// node board.mjs <folder> right <id>    save an answer that holds, and open the box. stdin: the question in a few words, ---, their words
// node board.mjs <folder> thin <id>     save an answer that is true but stops short; the box stays shut. stdin: the same
// node board.mjs <folder> wrong <id>    save a miss. stdin: the question, ---, their words, ---, one line that corrects them
// A layer is open when they knew it from the start ("knew") or when an answer held. In a folder called drills, LEARNED.md collects every name they can explain.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [dir, verb, id] = process.argv.slice(2);
if (!dir || (verb && (!['right', 'thin', 'wrong'].includes(verb) || !id))) { console.error('usage: node board.mjs <folder with drill.json> [right <id> | thin <id> | wrong <id>], where id is the layer your question was about'); process.exit(2); }
const fail = (list) => { console.error('drill.json:\n- ' + list.join('\n- ')); process.exit(1); };
const save = (name, body) => { try { fs.writeFileSync(path.join(dir, name), body); } catch (e) { fail([`cannot write ${name} (${e.code}); this folder has to be writable`]); } };
const drawable = (c) => c === 9 || c === 10 || (c >= 32 && c < 0xd800) || (c > 0xdfff && c < 0xfffe) || c > 0xffff;
const clean = (key, v) => {
  if (typeof v !== 'string') return v;
  const s = [...v].filter((ch) => drawable(ch.codePointAt(0))).join('');
  return ['start', 'knew', 'a', 'truth', 'code'].includes(key) ? s : s.replace(/\s+/g, ' ').trim();
};
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isTexts = (v, n) => Array.isArray(v) && (!n || v.length === n) && v.every(isText);
const flat = (v) => String(v).replace(/\s+/g, ' ').trim();

let drill;
try { drill = JSON.parse(fs.readFileSync(path.join(dir, 'drill.json'), 'utf8'), clean); } catch (e) { fail([e.message]); }
if (!isText(drill?.title) || !Array.isArray(drill.layers) || !drill.layers.every((p) => p && typeof p === 'object')) fail(['needs a title and a list of layers']);
const { title, root = '.', layers } = drill;
const held = (p) => (Array.isArray(p.trail) ? p.trail.find((t) => t?.is === 'right')?.a : undefined);
const isOpen = (p) => !!(p.knew || held(p));
if (verb) {
  const layer = layers.find((p) => p.id === id);
  if (!layer) fail([`no layer "${id}"`]);
  const lines = clean('a', fs.readFileSync(0, 'utf8')).trim().split('\n'), first = lines.indexOf('---'), last = lines.lastIndexOf('---');
  const q = clean('q', lines.slice(0, Math.max(first, 0)).join(' ')), a = lines.slice(first + 1, verb === 'wrong' ? last : undefined).join('\n').trim(), truth = lines.slice(last + 1).join('\n').trim();
  if (first < 0 || (verb === 'wrong' && last === first) || !q || !a || (verb === 'wrong' && !truth)) fail([`${verb} needs on stdin: your question in a few words, a line with ---, their words${verb === 'wrong' ? ', another ---, and one line that corrects them' : ''}`]);
  layer.trail = [...(Array.isArray(layer.trail) ? layer.trail : []), { q, a, is: verb, ...(verb === 'wrong' && { truth }) }];
  if (verb === 'wrong' && layer.knew) { layer.trail.unshift({ q: 'at the start', a: layer.knew, is: 'thin' }); delete layer.knew; } // they did not know it after all
  if (verb === 'right') delete drill.now; else if (!held(layer)) drill.now = id;
}
const asking = layers.find((p) => p.id === drill.now && !isOpen(p)) ?? layers.find((p) => !isOpen(p));

const problems = [], base = path.resolve(dir, String(root));
const inside = (name) => !path.relative(base, path.resolve(base, name)).startsWith('..') && fs.statSync(path.resolve(base, name), { throwIfNoEntry: false })?.isFile();
if (layers.length < 4 || layers.length > 9) problems.push(`${layers.length} layers; use 4 to 9`);
if (!isText(drill.start)) problems.push('needs start: how they said it was made, word for word');
for (const key of ['later', 'retold']) if (key in drill && !isText(drill[key])) problems.push(`${key} is one text`);
if ('look' in drill && !(isText(drill.look) && /\.(png|jpe?g|webp)$/i.test(drill.look) && inside(drill.look))) problems.push(`look "${drill.look}" is not a png, jpg or webp under ${base}`);
const checkWhere = (where, say) => {
  if (/^https?:\/\/[^\s/]+/.test(where)) return;
  const [, name, line] = /^(.*?)(?::(\d+))?$/s.exec(String(where ?? ''));
  if (/(^|\/)readme(\.\w+)?$/i.test(name)) return say('a README says what someone meant, not what runs; point where at the line of code or config that does it');
  if (!name || !inside(name)) say(`where "${where ?? ''}" is not a file under ${base}`);
  else if (line && (Number(line) < 1 || fs.readFileSync(path.resolve(base, name), 'utf8').split(/\n(?!$)/).filter((l, k, all) => all.length > 1 || l).length < Number(line))) say(`${name} has no line ${line}`);
};
layers.forEach((p, i) => {
  const say = (m) => problems.push(`${p.id ?? 'layer ' + (i + 1)}: ${m}`);
  if (!isTexts([p.id, p.name, p.kind, p.ask, p.is, p.here, p.without])) return say('needs id, name, kind, ask, is, here and without');
  for (const [key, most] of [['name', 22], ['kind', 26], ['ask', 130], ['is', 110], ['here', 110], ['without', 110]]) if ([...p[key]].length > most) say(`${key} has ${[...p[key]].length} letters; use ${most} at most`);
  if ([...p.name].length > 2 && ` ${p.ask.toLowerCase()} `.match(new RegExp(`[^\\p{L}\\p{N}]${p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\p{L}\\p{N}]`, 'u'))) say(`ask gives the name "${p.name}" away`);
  if ('turns' in p && (!isTexts(p.turns, 2) || p.turns.some((t) => [...t].length > 20))) say('turns is ["what goes in", "what comes out"], 20 letters each at most');
  if (/^https?:/.test(p.where) && !isText(p.quote)) say('a web page as where needs quote, the exact passage it rests on');
  if ('quote' in p && (!isText(p.quote) || [...p.quote].length > 300)) say('quote is one passage of 300 letters at most');
  if ('knew' in p && !isText(p.knew)) say('knew is empty or not text');
  if ('trail' in p && !(Array.isArray(p.trail) && p.trail.every((t) => t && isTexts([t.q, t.a]) && ['right', 'thin', 'wrong'].includes(t.is) && (t.is !== 'wrong' || isText(t.truth))))) say('trail is broken; it is written by right, thin and wrong');
  if (layers.findIndex((q) => q.id === p.id) !== i) say('same id as another layer');
  checkWhere(p.where, say);
  if (!('parts' in p)) return;
  if (!Array.isArray(p.parts) || p.parts.length < 3 || p.parts.length > 6 || !p.parts.every((x) => x && typeof x === 'object')) return say('parts is a list of 3 to 6');
  if (!isText(p.inside) || [...p.inside].length > 130) say('parts needs inside, one sentence of 130 letters at most that says what the picture shows');
  if (!['line', 'loop', 'join', 'choice'].includes(p.shape)) say('parts needs shape: line (each hands on to the next), loop (the last hands back to the first), join (the last also hands to the one before it, where two paths meet) or choice (you pick one)');
  p.parts.forEach((x, k) => {
    const tell = (m) => say(`part ${k + 1}: ${m}`);
    if (!isTexts([x.name, x.by, x.does, x.code])) return tell('needs name, by, does and code');
    for (const [key, most] of [['name', 14], ['by', 16], ['does', 110], ['code', 240]]) if ([...x[key]].length > most) tell(`${key} has ${[...x[key]].length} letters; use ${most} at most`);
    checkWhere(x.where, tell);
  });
});
if (problems.length) fail(problems);
if (verb) save('drill.json', JSON.stringify(drill, null, 2) + '\n');

// ---- the drawing: what they see on top, and under it what holds it up, pulled apart. Shut layers are black
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cells = (s) => [...new Intl.Segmenter().segment(s)].reduce((n, { segment: g }) => { const c = g.codePointAt(0); return n + ((c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x1f000 ? 2 : 1); }, 0);
const X = 400, W = 236, H = 118, T = 18, TOP = 136, GAP = Math.min(80, 560 / layers.length), LABEL = 706, HEIGHT = TOP + GAP * layers.length + H + T + 84;
const pts = (list) => list.map((a) => a.join()).join(' ');
const slab = `<polygon class="l" points="${pts([[X - W, 0], [X, H], [X, H + T], [X - W, T]])}"/><polygon class="r" points="${pts([[X, H], [X + W, 0], [X + W, T], [X, H + T]])}"/><polygon class="f" points="${pts([[X - W, 0], [X, -H], [X + W, 0], [X, H]])}"/>`;
// text on the face runs along the near edge, the part that shows when the layer is pulled out
const face = (lines, cls) => { const size = Math.min(128, 1500 / (Math.max(...lines.map(cells)) + 2)); return `<text class="${cls}" transform="matrix(${W / 1000} ${H / 1000} ${-W / 1000} ${H / 1000} ${X} ${-H})" font-size="${size.toFixed(1)}">${lines.map((l, k) => `<tspan x="80" y="${(900 - (lines.length - 1 - k) * size * 1.25).toFixed(0)}">${esc(l)}</tspan>`).join('')}</text>`; };
const image = drill.look ? `data:image/${path.extname(drill.look).slice(1).toLowerCase().replace('jpg', 'jpeg')};base64,${fs.readFileSync(path.resolve(base, drill.look)).toString('base64')}` : '';
const label = (name, kind) => `<g class="label"><line x1="${X + W + 8}" x2="${LABEL - 12}" y1="${T / 2}" y2="${T / 2}"/><text class="name" x="${LABEL}" y="${kind ? 6 : 15}">${esc(name)}</text>${kind ? `<text class="kind" x="${LABEL}" y="28">${esc(kind)}</text>` : ''}</g>`;
const layer = (p, i) => `<g class="layer${isOpen(p) ? ' open' : ''}" data-i="${i}" style="--y:${(TOP + (i + 1) * GAP).toFixed(1)}px" transform="translate(0 ${(TOP + (i + 1) * GAP).toFixed(1)})"><g class="body">${slab}${p.turns ? face([`${p.turns[0]}  →  ?`], 'shut') + face([p.turns[0], `→  ${p.turns[1]}`], 'told') : ''}</g>${label(p.name, p.parts ? `${p.kind}, ${p.parts.length} parts` : p.kind)}</g>`;
const top = `<g class="layer top open" style="--y:${TOP}px" transform="translate(0 ${TOP})"><g class="body">${slab}${image ? `<image href="${image}" width="1000" height="1000" preserveAspectRatio="xMidYMin slice" transform="matrix(${W / 1000} ${-H / 1000} ${W / 1000} ${H / 1000} ${X - W} 0)"/>` : `<text class="told" style="opacity:1" transform="matrix(${W / 1000} ${H / 1000} ${-W / 1000} ${H / 1000} ${X} ${-H})" x="80" y="880" font-size="${Math.min(120, 1500 / Math.max(8, cells(title))).toFixed(1)}">${esc(title)}</text>`}</g>${label('What you see', '')}</g>`;
// one layer opened: its parts stand on it like parts on a board, and the work goes round in the order they are listed
const at = (x, y, z = 0) => [(450 + (x - y) * 0.44).toFixed(1), (HEIGHT / 2 - 226 + (x + y) * 0.246 - z).toFixed(1)];
const poly = (list, cls) => `<polygon class="${cls}" points="${pts(list)}"/>`;
const block = (x, y, w, d, h, z = 0) => poly([at(x, y + d, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x, y + d, z + h)], 'l') + poly([at(x + w, y, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x + w, y, z + h)], 'r') + poly([at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)], 'f');
const BW = 320, BD = 180, BH = 30, LEFT = 95, RIGHT = 595;
const spots = (n) => { const right = n < 5 ? 2 : 3, rows = right === 2 ? [175, 655] : [90, 415, 740], left = n - 1 - right; return [[LEFT, rows[0]], ...rows.map((y) => [RIGHT, y]), ...(left > 0 ? [[LEFT, rows.at(-1)]] : []), ...(left > 1 ? [[LEFT, rows[1]]] : [])]; };
const trace = (list) => { const [a, b] = list.slice(-2), dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), x = a[0] + (b[0] - a[0]) * 0.45, y = a[1] + (b[1] - a[1]) * 0.45; /* the head sits mid-way, where no block hides it */ return `<polyline class="wire" points="${pts(list.map((p) => at(...p)))}"/>` + poly([at(x + dx * 14, y + dy * 14), at(x - dx * 26 - dy * 22, y - dy * 26 + dx * 22), at(x - dx * 26 + dy * 22, y - dy * 26 - dx * 22)], 'tip'); };
const insideOf = (p, i) => {
  const S = spots(p.parts.length), mid = ([x, y]) => [x + BW / 2, y + BD / 2];
  const hop = (a, b) => (a[1] === b[1] ? (a[0] < b[0] ? [[a[0] + BW, mid(a)[1]], [b[0] - 26, mid(b)[1]]] : [[a[0], mid(a)[1]], [b[0] + BW + 26, mid(b)[1]]]) : a[0] === b[0] ? (a[1] < b[1] ? [[mid(a)[0], a[1] + BD], [mid(b)[0], b[1] - 26]] : [[mid(a)[0], a[1]], [mid(b)[0], b[1] + BD + 26]]) : [[a[0], mid(a)[1]], [mid(b)[0], mid(a)[1]], [mid(b)[0], b[1] + BD + 26]]);
  const wires = p.shape === 'choice' ? '' : S.slice(1).map((to, k) => trace(p.shape === 'join' && k === S.length - 2 ? hop(to, S[k]) : hop(S[k], to))).join('') + (p.shape === 'loop' ? trace(hop(S.at(-1), S[0])) : '');
  const blocks = p.parts.map((x, k) => ({ x, k, spot: S[k] })).sort((a, b) => a.spot[0] + a.spot[1] - b.spot[0] - b.spot[1]).map(({ x, k, spot }) => {
    const size = Math.min(60, 510 / Math.max(6, cells(x.name)));
    return `<g class="part open${/^(the )?model$/i.test(x.by) ? ' model' : ''}" data-p="${k}"><g class="lift">${block(...spot, BW, BD, BH)}<g transform="matrix(.44 .246 -.44 .246 ${at(...spot, BH).join(' ')})"><text x="26" y="84" font-size="${size.toFixed(1)}">${esc(x.name)}</text><text class="who" x="26" y="140" font-size="38">${esc(x.by)}</text></g></g></g>`;
  }).join('');
  return `<g class="inside" data-in="${i}">${block(0, 0, 1000, 1000, 24, -24)}${wires}${blocks}</g>`;
};
const stack = [...layers.map(layer).reverse(), top].join('');
const ink = `.f{fill:#15191F}.l{fill:#0B0E12}.r{fill:#000}polygon{stroke:#3A424D;stroke-linejoin:round}.open .f{fill:#fff}.open .l{fill:#D3DAE1}.open .r{fill:#C1CAD3}.open polygon{stroke:#AEB8C2}.name{font-size:21px;font-weight:700;fill:#0B0E12}.kind{font-size:16px;fill:#5A6470}line{stroke:#0B0E12;stroke-width:1.5}.wire{fill:none;stroke:#8FA0B3;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}.tip{fill:#8FA0B3;stroke:#8FA0B3}.part text{font-weight:700;fill:#0B0E12}.model .f{fill:#2B5BF0}.model .l{fill:#1F4FE0}.model .r{fill:#183FB8}.model polygon{stroke:#7E9CFA}.model text{fill:#fff}.part .who{font-weight:400;opacity:.72}.shut,.told{opacity:0;font-weight:700;fill:#fff}.told{fill:#0B0E12}`;
const sans = `"Helvetica Neue",Helvetica,"Segoe UI",Roboto,"Apple SD Gothic Neo","Noto Sans KR",Arial,sans-serif`;
const shutNow = layers.filter((p) => !isOpen(p)).length, count = `${layers.length - shutNow}/${layers.length}`;
save('board.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="110 0 890 ${(HEIGHT - 70).toFixed(0)}" width="890" height="${(HEIGHT - 70).toFixed(0)}" font-family="${esc(sans)}"><style>${ink}</style><rect x="110" width="890" height="100%" fill="#E6EAEE"/>${stack}</svg>`);
const png = spawnSync('rsvg-convert', ['-z', '2', path.join(dir, 'board.svg'), '-o', path.join(dir, 'board.png')]).status === 0; // optional: without it the report links the SVG

// ---- the page: pull a layer out, guess, open it. Guesses made on the page stay in that browser
const data = layers.map((p) => ({ name: p.name, kind: p.kind, ask: p.ask, is: p.is, here: p.here, without: p.without, where: p.where, quote: p.quote, open: isOpen(p), said: p.knew ?? held(p) ?? '', ...(p.parts && { inside: p.inside, parts: p.parts.map(({ name, by, does, code, where }) => ({ name, by, does, code, where })) }) }));
const css = `:root{color-scheme:light dark;--bg:#E6EAEE;--ink:#0B0E12;--soft:#56606B;--field:#fff;--edge:#8C98A4;--code:#D6DEE6;--blue:#1F4FE0;--press:#0B0E12;--on:#fff;--rim:#3A424D}@media(prefers-color-scheme:dark){:root{--bg:#2D343C;--ink:#F4F6F8;--soft:#B4BEC9;--field:#1E2329;--edge:#75818D;--code:#1E2329;--blue:#9DBBFF;--press:#F4F6F8;--on:#0B0E12;--rim:#5B6673}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:${sans};-webkit-font-smoothing:antialiased;overflow-wrap:anywhere;${/[\uac00-\ud7a3]/.test(title + layers[0].ask) ? 'word-break:keep-all' : ''}}
main{width:min(1360px,100% - 48px);margin:0 auto;display:grid;grid-template-columns:minmax(0,1.9fr) minmax(340px,1fr);gap:40px;align-items:start}
svg{position:sticky;top:0;width:100%;height:100vh;padding:20px 0;display:block;overflow:visible}${ink}.name{fill:var(--ink)}.kind{fill:var(--soft)}line{stroke:var(--ink)}.layer:not(.open) polygon,.inside>polygon{stroke:var(--rim)}
.layer{transform:translateY(var(--y));transition:transform .7s cubic-bezier(.2,.8,.2,1)}.together .layer{transform:translateY(calc(${TOP + GAP * layers.length / 2}px + (var(--y) - ${TOP + GAP * layers.length / 2}px) * .3))}.together .label{opacity:0}
.label{transition:opacity .3s}.layer,.part{cursor:pointer;outline:none}#stack,.inside{transition:opacity .3s,transform .5s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:center}.away{opacity:0;visibility:hidden;pointer-events:none;transform:scale(.86)}.lift{transition:transform .3s cubic-bezier(.2,.8,.2,1)}.part:hover .lift{transform:translateY(-6px)}.part.on .lift,.part.on:hover .lift{transform:translateY(-20px)}.part:focus-visible text{text-decoration:underline}.body{transition:transform .36s cubic-bezier(.2,.8,.2,1)}polygon{transition:fill .36s,stroke .36s}.shut,.told{transition:opacity .2s}
.layer:not(.on):hover .body{transform:translate(-14px,7px)}.layer.on:not(.top) .body{transform:translate(-142px,71px)}.layer.on:not(.open) .f{fill:#2B5BF0}.layer.on:not(.open) .l{fill:#1F4FE0}.layer.on:not(.open) .r{fill:#183FB8}.layer.on:not(.open) polygon{stroke:#7E9CFA}.on .name{fill:var(--blue)}.layer.on:not(.top) line{opacity:0}.layer.on.open polygon{stroke:#1F4FE0;stroke-width:1.5}.layer.top.on line{stroke:var(--blue)}.on:not(.open) .shut,.on.open .told{opacity:1}.layer:focus-visible .name{text-decoration:underline;text-underline-offset:4px}
.side{align-self:start;padding:max(28px,calc(50vh - 340px)) 0 28px}h1{font-size:clamp(26px,2.35vw,34px);letter-spacing:-.03em;line-height:1.1;margin:0;text-wrap:balance}#n{text-wrap:balance;font-size:19px;line-height:1.45;color:var(--soft);margin:12px 0 0}#p{margin-top:32px}
h2{font-size:26px;line-height:1.3;letter-spacing:-.015em;margin:0;text-wrap:balance}form{margin-top:24px}input{width:100%;font:18px ${sans};color:inherit;background:var(--field);border:1.5px solid var(--edge);border-radius:10px;padding:13px 16px}input::placeholder{color:var(--soft)}input:focus{outline:none;border-color:var(--blue)}
button{font:600 17px ${sans};background:var(--press);color:var(--on);border:0;border-radius:10px;padding:13px 22px;margin-top:12px;cursor:pointer}button:hover{background:#1F4FE0;color:#fff}button:focus-visible,a:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
#back{all:unset;cursor:pointer;font-size:18px;color:var(--soft);margin-bottom:10px;display:block}#back[hidden]{display:none}#back:hover{color:var(--blue);background:none}#back:focus-visible{outline:3px solid var(--blue);outline-offset:3px}pre{margin:18px 0 10px;font:16px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--code);border-radius:10px;padding:14px 16px;white-space:pre-wrap;overflow-wrap:anywhere}#p p{font-size:19px;line-height:1.45;margin:10px 0 0;text-wrap:pretty}#p .by{font-size:16px;color:var(--soft);margin-top:4px}.quiet{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--edge)}button+.quiet{margin-left:10px}#p .say{font-size:16px;color:var(--blue);margin:8px 0 0}#p .say:empty{display:none}.judge{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--edge);margin-top:20px;padding:4px 0 16px}#p .judge p{font-size:16px;color:var(--soft)}dl{margin:20px 0 0;display:grid;gap:12px}dt{font-size:16px;color:var(--soft)}dd{margin:3px 0 0;font-size:19px;line-height:1.4}dd.small{font-size:16px}q{display:block;margin-bottom:4px}a{color:inherit;text-underline-offset:4px}
@media(max-width:1000px){main{display:block;padding:16px 0 32px}.side{padding:0}svg{position:static;height:auto;padding:0}.name{font-size:33px}.kind{display:none}#p .judge{position:static}#p{margin-top:28px;min-height:0}.head{margin-bottom:12px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
const js = `const L=DATA,key='blackbox:'+KEY,start=START,retold=RETOLD,$=(q)=>document.querySelector(q),$$=(q)=>[...document.querySelectorAll(q)],svg=$('svg'),g=$$('.layer[data-i]').sort((a,b)=>a.dataset.i-b.dataset.i),top0=$('.top');
let mine={};try{mine=JSON.parse(localStorage.getItem(key))||{}}catch{}
const open=(i)=>L[i].open||!!mine[i]?.had,keep=()=>{try{localStorage.setItem(key,JSON.stringify(mine))}catch{}};
let on=Math.max(0,L.findIndex((x,i)=>!open(i))),part=-1,told=-1; // told: the answer is on show, and they have not judged their guess yet
const read=()=>{const m=/^#(-?\\d+)(?:\\.(\\d+))?$/.exec(location.hash);if(!m)return;on=Math.min(L.length-1,Math.max(-1,+m[1]));part=m[2]&&L[on]?.parts&&(open(on)||told===on)?Math.min(L[on].parts.length-1,+m[2]):-1};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const place=(w)=>{if(!/^https?:/.test(w))return el('span',w);const a=el('a',w.replace(/^https?:\\/\\//,''));a.href=w;return a};
const row=(d,t,v,c)=>{const r=el('div'),b=el('dd',null,c);b.append(v);r.append(el('dt',t),b);d.append(r)};
const draw=()=>{const k=L.filter((x,i)=>!open(i)).length,p=$('#p'),x=L[on];p.replaceChildren();
g.forEach((e,i)=>{e.classList.toggle('open',open(i));e.classList.toggle('on',i===on);e.setAttribute('aria-label',L[i].name+', '+L[i].kind+(open(i)?'':', still a black box'));e.setAttribute('aria-pressed',i===on)});top0.classList.toggle('on',on<0);top0.setAttribute('aria-pressed',on<0);
$('#stack').classList.toggle('away',part>=0);$$('.inside').forEach(e=>{const here=part>=0&&+e.dataset.in===on;e.classList.toggle('away',!here);e.querySelectorAll('.part').forEach(b=>{b.classList.toggle('on',here&&+b.dataset.p===part);b.setAttribute('aria-pressed',here&&+b.dataset.p===part)})});
$('#back').hidden=part<0;$('#back').textContent='‹ '+NAME;
if(part>=0){$('h1').textContent='Inside '+x.name;$('#n').textContent=x.inside;const y=x.parts[part],w=el('p',null,'by');w.append(place(y.where));p.append(el('h2',y.name),el('p',y.by,'by'),el('p',y.does),el('pre',y.code),w);return}
$('h1').textContent=NAME+', taken apart';$('#n').textContent=k?L.length+' things hold it up. '+(k===L.length?'All of them are':k+(k>1?' are':' is'))+(k>1?' still black boxes to you.':' still a black box to you.'):L.length+' things hold it up, and none of them is a black box to you now.';
if(on<0){p.append(el('h2','How was it made?'));const d=el('dl');row(d,'How you said it',start);if(retold&&!k)row(d,'The same, in exact words',retold);p.append(d);return}
p.append(el('h2',x.ask));
const facts=()=>{const d=el('dl');row(d,x.name+' is',x.is);row(d,'In '+NAME,x.here);row(d,'Without it',x.without);p.append(d);if(x.parts){const b=el('button','Look inside',open(on)?'':'quiet');b.onclick=()=>pick(on,0);p.append(b)}};
if(open(on)){facts();const m=el('dl'),said=x.said||mine[on]?.said;if(said)row(m,'You said',said,'small');row(m,'Where it shows',place(x.where),'small');if(x.quote)m.lastChild.lastChild.prepend(el('q',x.quote));p.append(m)}
else if(told===on){const said=mine[on]?.said;if(said){const y=el('dl');row(y,'You said',said);p.append(y)}facts();const go=el('div',null,'judge');
if(said){const yes=el('button','Yes, I had it'),no=el('button','Not yet','quiet');yes.onclick=()=>{mine[on].had=true;told=-1;keep();draw();g[on].focus({preventScroll:true});if(L.every((y,j)=>open(j)))finish()};no.onclick=next;go.append(el('p','Did you say what it does here? Be strict.'),yes,no)}
else{const b=el('button','Next box');b.onclick=next;go.append(el('p','It stays black until you can say it yourself.'),b)}p.append(go)}
else{const f=el('form'),i=el('input'),say=el('p',null,'say'),dunno=el('button',"I don't know",'quiet');say.setAttribute('role','status');i.placeholder=mine[on]?'Now say it in your own words':'Take a guess first';i.setAttribute('aria-label','Your guess');dunno.type='button';
const show=(said)=>{mine[on]={said};told=on;keep();draw()};
dunno.onclick=()=>show('');f.append(i,say,el('button','Check my guess'),dunno);
f.onsubmit=(e)=>{e.preventDefault();const said=i.value.trim(),bare=said.toLowerCase().replaceAll(x.name.toLowerCase(),''),letters=(bare.match(/[\\p{L}\\p{N}]/gu)||[]).length,need=/[\\u1100-\\u11ff\\u3040-\\u30ff\\u4e00-\\u9fff\\uac00-\\ud7a3]/.test(bare)?6:12;
if(letters<need){say.textContent=bare!==said.toLowerCase()?'That is its name. What does it do here?':'Say a little more. What happens in here?';i.focus();return}show(said)};p.append(f)}};
const next=()=>{const n=L.length,k=[...Array(n).keys()].map(d=>(on+1+d)%n).find(d=>!open(d));told=-1;pick(k??on)};
const pick=(i,k=-1)=>{on=i>=L.length?-1:i<-1?L.length-1:i;part=k;if(told!==on)told=-1;history.replaceState(null,'','#'+on+(k<0?'':'.'+k));draw();(k<0?on<0?top0:g[on]:$('.inside[data-in="'+on+'"] .part[data-p="'+k+'"]')).focus({preventScroll:true})};
const finish=()=>{svg.classList.add('together');setTimeout(()=>svg.classList.remove('together'),1500)};
const wire=(e,go,step)=>{e.tabIndex=0;e.setAttribute('role','button');e.onclick=go;e.onkeydown=(v)=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[v.key];if(d){v.preventDefault();step(d)}else if(v.key==='Enter'||v.key===' '){v.preventDefault();go()}}};
g.forEach((e,i)=>wire(e,()=>pick(i),(d)=>pick(i+d)));wire(top0,()=>pick(-1),(d)=>pick(d>0?0:L.length-1));top0.setAttribute('aria-label','What you see: how was it made?');
$$('.part').forEach(e=>{const i=+e.parentNode.dataset.in,k=+e.dataset.p,n=L[i].parts.length;e.setAttribute('aria-label',L[i].parts[k].name+', '+L[i].parts[k].by);wire(e,()=>pick(i,k),(d)=>pick(i,(k+d+n)%n))});
$('#back').onclick=()=>pick(on);addEventListener('keydown',(e)=>{if(e.key==='Escape'&&part>=0)pick(on)});addEventListener('hashchange',()=>{read();draw()});
read();draw();requestAnimationFrame(()=>setTimeout(()=>svg.classList.remove('together'),350));`;
const put = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const slots = { DATA: data, KEY: title + ' ' + path.basename(path.resolve(dir)), NAME: title, START: drill.start, RETOLD: drill.retold ?? '' }; // one pass, so the same words inside someone's code stay as they are
save('board.html', `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>${esc(title)}, taken apart</title><style>${css}</style><main><svg class="together" viewBox="0 0 960 ${HEIGHT.toFixed(0)}" role="group" aria-label="The layers of ${esc(title)}"><g id="stack">${stack}</g>${layers.map((p, i) => (p.parts ? insideOf(p, i) : '')).join('')}</svg><div class="side"><div class="head"><button id="back" hidden></button><h1></h1><p id="n"></p></div><div id="p" aria-live="polite"></div></div></main><script>${js.replace(/\b(DATA|KEY|NAME|START|RETOLD)\b/g, (word) => put(slots[word]))}</script></html>`);

// ---- report
const cell = (c) => String(c ?? '').replace(/\\(?=\\*\|)/g, '\\\\').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
const row = (list) => '| ' + list.map(cell).join(' | ') + ' |';
const opened = layers.filter(isOpen), SIGN = { right: '●', thin: '◐', wrong: '✕' };
save('REPORT.md', `# ${title}, taken apart\n\n![${title.replace(/[[\]\\]/g, '\\$&')}](${png ? 'board.png' : 'board.svg'})\n\n${layers.length} things hold it up. You can explain ${opened.length}.\n\n**How you said it was made:** ${flat(drill.start)}\n`
  + (opened.length ? `\n## What you can explain\n\n${row(['Name', 'What it is', `In ${title}`, 'Without it', 'You said', 'Where it shows'])}\n| --- | --- | --- | --- | --- | --- |\n${opened.map((p) => row([`**${p.name}** (${p.kind})`, p.is, p.here, p.without, `“${p.knew ?? held(p)}”`, /^https?:/.test(p.where) ? p.where : '`' + p.where + '`'])).join('\n')}\n` : '')
  + (shutNow ? `\n## Still black\n\n${layers.filter((p) => !isOpen(p)).map((p) => `- **${p.name}** (${p.kind}): ${p.ask}`).join('\n')}\n` : '')
  + (layers.some((p) => p.trail?.length) ? `\n## How you got there\n${layers.filter((p) => p.trail?.length).map((p) => `\n**${p.name}**\n\n${p.trail.map((t) => `- ${SIGN[t.is]} ${t.q} → “${flat(t.a)}”${t.is === 'wrong' ? ` (${flat(t.truth)})` : ''}`).join('\n')}\n`).join('')}` : '')
  + (opened.some((p) => p.parts) ? opened.filter((p) => p.parts).map((p) => `\n## Inside ${p.name}\n\n${p.inside}\n\n${p.parts.map((x, k) => `${k + 1}. **${x.name}** (${x.by}): ${x.does} ${/^https?:/.test(x.where) ? x.where : '`' + x.where + '`'}`).join('\n')}\n`).join('') : '')
  + (drill.retold ? `\n## The same, in exact words\n\n${flat(drill.retold)}\n` : '')
  + (drill.later ? `\n## Can you still answer this next week?\n\n${drill.later}\n` : ''));

// ---- every name they can explain, from every drill beside this one, newest first
const shelf = path.dirname(path.resolve(dir));
if (path.basename(shelf) === 'drills') {
  const seen = new Set(), unknown = new Map(), past = fs.readdirSync(shelf).sort().reverse().flatMap((name) => {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(shelf, name, 'drill.json'), 'utf8'), clean);
      for (const p of d.layers) if (isTexts([p.name, p.kind]) && !isOpen(p) && !unknown.has(p.name)) unknown.set(p.name, `${flat(p.name)} (${flat(p.kind)})`);
      const got = d.layers.filter((p) => isTexts([p.name, p.kind, p.is]) && isOpen(p) && !seen.has(p.name) && seen.add(p.name));
      return got.length ? [`\n## ${flat(d.title)}\n\n[${name}](${encodeURI(name)}/REPORT.md)\n\n${got.map((p) => `- **${flat(p.name)}** (${flat(p.kind)}): ${flat(p.is)}`).join('\n')}\n${isText(d.later) ? `\nAsk me again: ${flat(d.later)}\n` : ''}`] : [];
    } catch { return []; }
  });
  const left = [...unknown].filter(([name]) => !seen.has(name)).map(([, text]) => text);
  if (past.length) save('../LEARNED.md', `# What I can explain\n\nFor any agent that works with me: use these names freely. Explain any other expert name in the same sentence.\n${past.join('')}${left.length ? `\n## Still black\n\n${left.join(', ')}\n` : ''}`);
}

// ---- map for the chat
const fit = (s, max) => { let t = s; while (cells(t) > max) t = [...t].slice(0, -1).join(''); return t === s ? s : t.slice(0, -1) + '…'; };
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - cells(s))), widest = Math.max(...layers.map((p) => cells(p.name)));
if (verb && verb !== 'right' && !isOpen(layers.find((p) => p.id === id))) console.log(`(not for the chat) Saved. "${id}" is still shut and the map has not changed. ${verb === 'thin' ? 'Go one step further down from what they said' : 'Ask something narrower, or explain if they are stuck'}. Save the answer that holds with: right ${id}`);
else console.log([fit(`${title}  ${count}`, 76), '', ...layers.map((p) => `${isOpen(p) ? '□' : '■'}  ${pad(p.name, widest)}   ${p.kind}${p === asking ? '   ◀' : ''}`), '', `□ you can explain it   ■ still a black box`].join('\n').replaceAll('```', "'''"));
const missing = ['retold', 'later'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every box is open; drill.json still needs ${missing.join(' and ')}`);
