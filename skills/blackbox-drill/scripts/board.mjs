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
if (!isText(drill.what) || [...drill.what].length > 120) problems.push('what says what this thing is for, in at most 120 letters');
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
  if (!isTexts([p.id, p.job, p.name, p.kind, p.ask, p.is, p.here, p.without])) return say('needs id, job, name, kind, ask, is, here and without');
  for (const [key, most] of [['job', 34], ['name', 22], ['kind', 26], ['ask', 130], ['is', 110], ['here', 110], ['without', 110]]) if ([...p[key]].length > most) say(`${key} has ${[...p[key]].length} letters; use ${most} at most`);
  if ([...p.name].length > 2 && ` ${p.ask.toLowerCase()} `.match(new RegExp(`[^\\p{L}\\p{N}]${p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\p{L}\\p{N}]`, 'u'))) say(`ask gives the name "${p.name}" away`);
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
const image = drill.look ? `data:image/${path.extname(drill.look).slice(1).toLowerCase().replace('jpg', 'jpeg')};base64,${fs.readFileSync(path.resolve(base, drill.look)).toString('base64')}` : '';
const split = (t, most) => { const out = ['']; for (const w of t.split(' ')) { const at = out.length - 1; if (out[at] && out.length < 2 && cells(`${out[at]} ${w}`) > most) out.push(w); else out[at] = out[at] ? `${out[at]} ${w}` : w; } return out; };
const korean = layers.some((p) => /[\uac00-\ud7a3]/.test(p.ask)), say2 = (en, ko) => (korean ? ko : en); // the page speaks the language of the questions
const label = (job, name) => { const line = (c, y, t) => `<text class="${c}" x="${LABEL}" y="${y}">${esc(t)}</text>`, two = split(job, 24); // black: what it does. open: its name too
  return `<g class="label"><line x1="${X + W + 8}" x2="${LABEL - 12}" y1="${T / 2}" y2="${T / 2}"/>${name ? `<g class="closed">${two.map((t, k) => line('job', two.length > 1 ? 4 + k * 22 : 15, t)).join('')}</g><g class="named">${line('name', 6, name)}${line('kind', 28, job)}</g>` : line('name', 15, job)}</g>`; };
const layer = (p, i) => `<g class="layer${isOpen(p) ? ' open' : ''}" data-i="${i}" style="--y:${(TOP + (i + 1) * GAP).toFixed(1)}px" transform="translate(0 ${(TOP + (i + 1) * GAP).toFixed(1)})"><g class="body">${slab}</g>${label(p.job, p.name)}</g>`;
const top = `<g class="layer top open" style="--y:${TOP}px" transform="translate(0 ${TOP})"><g class="body">${slab}${image ? `<image href="${image}" width="1000" height="1000" preserveAspectRatio="xMidYMin slice" transform="matrix(${W / 1000} ${-H / 1000} ${W / 1000} ${H / 1000} ${X - W} 0)"/>` : `<text class="told" style="opacity:1" transform="matrix(${W / 1000} ${H / 1000} ${-W / 1000} ${H / 1000} ${X} ${-H})" x="80" y="880" font-size="${Math.min(120, 1500 / Math.max(8, cells(title))).toFixed(1)}">${esc(title)}</text>`}</g>${label(say2('What you see', '눈에 보이는 것'), '')}</g>`;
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
    return `<g class="part open${/^((the|ai) )?model$/i.test(x.by) ? ' model' : ''}" data-p="${k}"><g class="lift">${block(...spot, BW, BD, BH)}<g transform="matrix(.44 .246 -.44 .246 ${at(...spot, BH).join(' ')})"><text x="26" y="84" font-size="${size.toFixed(1)}">${esc(x.name)}</text><text class="who" x="26" y="140" font-size="38">${esc(x.by)}</text></g></g></g>`;
  }).join('');
  return `<g class="inside" data-in="${i}">${block(0, 0, 1000, 1000, 24, -24)}${wires}${blocks}</g>`;
};
// ---- a picture of its own: scene.svg, drawn by the agent for this one thing. Each part is a <g data-id data-at>; the script blackens it until it is open
const SHAPES = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'title']);
const scenery = (file) => {
  const wrong = [], src = fs.readFileSync(file, 'utf8').replace(/<\?xml[^>]*\?>|<!--[\s\S]*?-->/g, ''), size = /<svg[^>]*\sviewBox="0 0 960 (\d+)"/.exec(src), open = [], found = new Set();
  if (!size || size[1] < 480 || size[1] > 1000) wrong.push('viewBox must be "0 0 960 <480 to 1000>"');
  if (/\son\w+\s*=|url\(|href|javascript:|<!|\sstyle\s*=|\sid\s*=/i.test(src)) wrong.push('no style, id, href, url(), or event attributes: shapes with plain attributes only');
  const out = src.replace(/<(\/?)([\w:-]+)((?:"[^"]*"|'[^']*'|[^"'>])*?)(\/?)>/g, (all, end, tag, attrs, self) => {
    if (!SHAPES.has(tag)) { wrong.push(`<${tag}> is not allowed; use ${[...SHAPES].slice(1).join(', ')}`); return ''; }
    if (end) { const was = open.pop(); if (was?.tag !== tag) wrong.push(`</${tag}> closes nothing`); return tag === 'svg' ? '' : was?.part ? `</g>${sign(was.part, was.at)}</g>` : ['line', 'polygon'].includes(tag) ? '' : all; }
    const id = /\sdata-id="([^"]*)"/.exec(attrs)?.[1]; let part, spot;
    if (id !== undefined) {
      part = layers.find((p) => p.id === id); spot = /\sdata-at="(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)"/.exec(attrs)?.slice(1).map(Number);
      if (!part || tag !== 'g' || found.has(id)) wrong.push(`data-id "${id}" must be one <g> for one layer`);
      if (!spot || spot[0] > 960 || spot[1] > size?.[1]) wrong.push(`"${id}" needs data-at="x y" inside the picture: the middle of its label`);
      if (open.some((o) => o.part)) wrong.push(`"${id}" is inside another part`);
      found.add(id);
    }
    if (!self) open.push({ tag, part, at: spot });
    if (tag === 'svg') return '';
    if (part) return `<g class="layer item${isOpen(part) ? ' open' : ''}" data-i="${layers.indexOf(part)}"><g class="shape">`;
    const get = (k) => new RegExp(`\\s${k}="([^"]*)"`).exec(attrs)?.[1] ?? 0, rest = attrs.replace(/\s(points|x1|x2|y1|y2)="[^"]*"/g, '');
    if (tag === 'line') return `<path d="M${get('x1')} ${get('y1')}L${get('x2')} ${get('y2')}"${rest}/>`;
    if (tag === 'polygon') return `<path d="M${get('points')}Z"${rest}/>`;
    return all;
  });
  if (open.length) wrong.push(`<${open.at(-1).tag}> is never closed`);
  for (const p of layers) if (!found.has(p.id)) wrong.push(`no <g data-id="${p.id}"> for "${p.job}"`);
  if (wrong.length) { console.error('scene.svg cannot be used:\n' + [...new Set(wrong)].map((w) => `- ${w}`).join('\n')); process.exit(1); }
  const plain = layers.filter((p) => new RegExp(`data-id="${p.id.replace(/[^\w-]/g, '.')}"[^>]*>\\s*(?:<g[^>]*>\\s*)*<rect`).test(src)).length;
  return { height: +size[1], art: out, plain };
};
const sign = (p, spot) => { const [x, y] = spot ?? [0, 0], line = (c, dy, t) => `<text class="${c}" text-anchor="middle" x="${x}" y="${y + dy}">${esc(t)}</text>`; return `<g class="label"><g class="closed">${split(p.job, 17).map((t, k) => line('job', k * 22, t)).join('')}</g><g class="named">${line('name', 0, p.name)}${split(p.job, cells(p.job) <= 34 ? 34 : Math.ceil(cells(p.job) / 2) + 3).map((t, k) => line('kind', 21 + k * 19, t)).join('')}</g></g>`; };
const drawn = path.join(dir, 'scene.svg'), scene = fs.existsSync(drawn) ? scenery(drawn) : null, VIEW = scene?.height ?? HEIGHT;
const tint = (name, color, rim, wide) => `<filter id="${name}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="${wide}" result="fat"/><feFlood flood-color="${rim}"/><feComposite in2="fat" operator="in" result="edge"/>${color ? `<feFlood flood-color="${color}"/><feComposite in2="SourceAlpha" operator="in" result="body"/>` : ''}<feMerge><feMergeNode in="edge"/><feMergeNode in="${color ? 'body' : 'SourceGraphic'}"/></feMerge></filter>`;
const sceneInk = (ink, soft, paper, blue) => `.s-line{fill:none;stroke:${ink};stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.s-soft{fill:none;stroke:${soft};stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.s-text{fill:${ink}}.s-note{fill:${soft}}.s-paper{fill:${paper};stroke:${soft};stroke-width:2}.item:not(.open) .shape{filter:url(#shut)}.item.on:not(.open) .shape{filter:url(#pick)}.item.peek:not(.open) .shape{filter:url(#lit)}.item.peek .closed{display:none}.item.peek .named{display:inline}.item.on.open .shape{filter:url(#lit)}.item .name{font-size:20px}`;
const stack = scene ? `<defs>${tint('shut', '#0B0E12', '#66727F', 1.5)}${tint('pick', '#2B5BF0', '#9DBBFF', 1.5)}${tint('lit', '', '#2B5BF0', 3)}</defs><g class="layer top open"><rect width="960" height="${VIEW}" fill="transparent"/>${image ? `<image href="${image}" display="none"/>` : ''}</g>${scene.art}` : [...layers.map(layer).reverse(), top].join('');
const ink = `.f{fill:#15191F}.l{fill:#0B0E12}.r{fill:#000}polygon{stroke:#3A424D;stroke-linejoin:round}.open .f{fill:#fff}.open .l{fill:#D3DAE1}.open .r{fill:#C1CAD3}.open polygon{stroke:#AEB8C2}.name{font-size:21px;font-weight:700;fill:#0B0E12}.kind{font-size:16px;fill:#5A6470}line{stroke:#0B0E12;stroke-width:1.5}.wire{fill:none;stroke:#8FA0B3;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}.tip{fill:#8FA0B3;stroke:#8FA0B3}.part text{font-weight:700;fill:#0B0E12}.model .f{fill:#2B5BF0}.model .l{fill:#1F4FE0}.model .r{fill:#183FB8}.model polygon{stroke:#7E9CFA}.model text{fill:#fff}.part .who{font-weight:400;opacity:.72}.job{font-size:18px;font-weight:600;fill:#0B0E12}.named,.open .closed{display:none}.open .named{display:inline}`;
const sans = `"Helvetica Neue",Helvetica,"Segoe UI",Roboto,"Apple SD Gothic Neo","Noto Sans KR",Arial,sans-serif`;
const shutNow = layers.filter((p) => !isOpen(p)).length, count = `${layers.length - shutNow}/${layers.length}`;
save('board.svg', scene
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ${VIEW}" width="960" height="${VIEW}" font-family="${esc(sans)}"><style>${ink}${sceneInk('#0B0E12', '#56606B', '#fff')}</style><rect width="960" height="100%" fill="#E6EAEE"/>${stack}</svg>`
  : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="110 0 890 ${(HEIGHT - 70).toFixed(0)}" width="890" height="${(HEIGHT - 70).toFixed(0)}" font-family="${esc(sans)}"><style>${ink}</style><rect x="110" width="890" height="100%" fill="#E6EAEE"/>${stack}</svg>`);
const png = spawnSync('rsvg-convert', ['-z', '2', path.join(dir, 'board.svg'), '-o', path.join(dir, 'board.png')]).status === 0; // optional: without it the report links the SVG

// ---- the page: pull a layer out, guess, open it. Guesses made on the page stay in that browser
const plain = (t) => t.replace(/`/g, ''); // the page shows text, not Markdown
const data = layers.map((p) => ({ name: p.name, kind: p.kind, job: plain(p.job), ask: plain(p.ask), is: plain(p.is), here: plain(p.here), without: plain(p.without), where: p.where, quote: p.quote, open: isOpen(p), said: p.knew ?? '', trail: (p.trail ?? []).map(({ q, a, is, truth }) => ({ q, a, is, truth })), ...(p.parts && { inside: p.inside, parts: p.parts.map(({ name, by, does, code, where }) => ({ name, by, does, code, where })) }) }));
const css = `:root{color-scheme:light dark;--bg:#E6EAEE;--ink:#0B0E12;--soft:#56606B;--field:#fff;--edge:#8C98A4;--code:#D6DEE6;--blue:#1F4FE0;--press:#0B0E12;--on:#fff;--rim:#3A424D}@media(prefers-color-scheme:dark){:root{--bg:#2D343C;--ink:#F4F6F8;--soft:#B4BEC9;--field:#1E2329;--edge:#75818D;--code:#1E2329;--blue:#9DBBFF;--press:#F4F6F8;--on:#0B0E12;--rim:#5B6673}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:${sans};-webkit-font-smoothing:antialiased;overflow-wrap:anywhere;${/[\uac00-\ud7a3]/.test(title + layers[0].ask) ? 'word-break:keep-all' : ''}}
main{width:min(1360px,100% - 48px);margin:0 auto;display:grid;grid-template-columns:minmax(0,1.9fr) minmax(340px,1fr);gap:40px;align-items:start}
svg{position:sticky;top:0;width:100%;height:100vh;padding:20px 0;display:block;overflow:visible}${ink}.name,.job{fill:var(--ink)}.kind{fill:var(--soft)}line{stroke:var(--ink)}.layer:not(.open) polygon,.inside>polygon{stroke:var(--rim)}
.layer{transform:translateY(var(--y));transition:transform .7s cubic-bezier(.2,.8,.2,1)}.together .layer{transform:translateY(calc(${TOP + GAP * layers.length / 2}px + (var(--y) - ${TOP + GAP * layers.length / 2}px) * .3))}.together .label{opacity:0}
.label{transition:opacity .3s}.layer,.part{cursor:pointer;outline:none}#stack,.inside{transition:opacity .3s,transform .5s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:center}.away{opacity:0;visibility:hidden;pointer-events:none;transform:scale(.86)}.lift{transition:transform .3s cubic-bezier(.2,.8,.2,1)}.part:hover .lift{transform:translateY(-6px)}.part.on .lift,.part.on:hover .lift{transform:translateY(-20px)}.part:focus-visible text{text-decoration:underline}.body{transition:transform .36s cubic-bezier(.2,.8,.2,1)}polygon{transition:fill .36s,stroke .36s}.shut,
.layer:not(.on):hover .body{transform:translate(-14px,7px)}.layer.on:not(.top) .body{transform:translate(-142px,71px)}.layer.on:not(.open) .f{fill:#2B5BF0}.layer.on:not(.open) .l{fill:#1F4FE0}.layer.on:not(.open) .r{fill:#183FB8}.layer.on:not(.open) polygon{stroke:#7E9CFA}.on .name,.on .job{fill:var(--blue)}.layer.on:not(.top) line{opacity:0}.layer.on.open polygon{stroke:#1F4FE0;stroke-width:1.5}.layer.top.on line{stroke:var(--blue)}.on:not(.open) .shut,.on.open .layer:focus-visible .name{text-decoration:underline;text-underline-offset:4px}
.side{align-self:start;padding:max(28px,calc(50vh - 340px)) 0 28px}h1{font-size:clamp(26px,2.35vw,34px);letter-spacing:-.03em;line-height:1.1;margin:0;text-wrap:balance}#n{text-wrap:balance;font-size:19px;line-height:1.45;color:var(--soft);margin:12px 0 0}#p{margin-top:32px}
h2{font-size:26px;line-height:1.3;letter-spacing:-.015em;margin:0;text-wrap:balance}button{font:600 17px ${sans};background:var(--press);color:var(--on);border:0;border-radius:10px;padding:13px 22px;margin-top:12px;cursor:pointer}button:hover{background:#1F4FE0;color:#fff}button:focus-visible,a:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
#back{all:unset;cursor:pointer;font-size:18px;color:var(--soft);margin-bottom:10px;display:block}#back[hidden]{display:none}#back:hover{color:var(--blue);background:none}#back:focus-visible{outline:3px solid var(--blue);outline-offset:3px}pre{margin:18px 0 10px;font:16px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--code);border-radius:10px;padding:14px 16px;white-space:pre-wrap;overflow-wrap:anywhere}#p p{font-size:19px;line-height:1.45;margin:10px 0 0;text-wrap:pretty}#p .by{font-size:16px;color:var(--soft);margin-top:4px}.quiet{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--edge)}button+.quiet{margin-left:10px}h3{font-size:16px;font-weight:400;color:var(--soft);margin:24px 0 8px}.chat{display:grid;gap:8px}#p .chat p{margin:0;font-size:17px;line-height:1.4;padding:10px 14px;border-radius:14px;max-width:88%;justify-self:start;background:var(--code)}#p .chat .a{justify-self:end;background:#1F4FE0;color:#fff}#p .chat .v{padding:0 14px;background:none;font-weight:600}#p .note{font-size:17px;color:var(--soft)}ol{list-style:none;margin:0;padding:0;display:grid;gap:4px}li{padding:10px 14px;border-radius:12px;cursor:pointer}li.on{box-shadow:inset 0 0 0 1.5px var(--edge)}li b{font-size:19px}#p li p{font-size:17px;margin:2px 0 0}#p li .note{font-size:14px}li pre{font-size:14px;margin:10px 0 4px;padding:10px 12px}li .by{font-size:14px;font-weight:400;color:var(--soft);margin-left:10px}li .ai{background:#1F4FE0;color:#fff;border-radius:6px;padding:2px 8px}#p .tally{font-size:16px;margin:0 0 20px;color:var(--soft)}#p .asked{margin:0 0 20px;color:var(--soft)}#p img{display:block;width:100%;border-radius:10px}dl{margin:20px 0 0;display:grid;gap:12px}dt{font-size:16px;color:var(--soft)}dd{margin:3px 0 0;font-size:19px;line-height:1.4}dd.small{font-size:16px}q{display:block;margin-bottom:4px}a{color:inherit;text-underline-offset:4px}
${scene ? sceneInk('var(--ink)', 'var(--soft)', 'var(--field)') + '.item{transition:opacity .3s}.item:hover .job,.item:focus-visible .job,.item:hover .name,.item:focus-visible .name{text-decoration:underline;text-underline-offset:4px}.zoomed .shape,.zoomed .item.on .shape{filter:none}.zoomed #stack>:not(.on),.zoomed .label{opacity:0;pointer-events:none}.zoomed [data-part]{opacity:.3;transition:opacity .3s}.zoomed .now{opacity:1}' : ''}@media(max-width:1000px){main{display:block;padding:16px 0 32px}.side{padding:0}svg{position:static;height:auto;padding:0}.name{font-size:31px}.job{font-size:22px}.item .name,.item .job{font-size:24px}.kind{display:none}#p{margin-top:28px;min-height:0}.head{margin-bottom:12px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
const js = `const L=DATA,T=(en,ko)=>KO?ko:en,start=START,retold=RETOLD,$=(q)=>document.querySelector(q),$$=(q)=>[...document.querySelectorAll(q)],svg=$('svg'),g=$$('.layer[data-i]').sort((a,b)=>a.dataset.i-b.dataset.i),top0=$('.top');
const open=(i)=>L[i].open;
let on=Math.max(0,L.findIndex(x=>!x.open)),part=-1,told=-1; // told: they asked to see the answer of a layer that is still black
const read=()=>{const m=/^#(-?\\d+)(?:\\.(\\d+))?$/.exec(location.hash);if(!m)return;on=Math.min(L.length-1,Math.max(-1,+m[1]));part=m[2]&&L[on]?.parts&&(open(on)||told===on)?Math.min(L[on].parts.length-1,+m[2]):-1};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const all=SCENE&&svg.getAttribute('viewBox').split(' ').map(Number);let now=all,timer;
const zoom=(e)=>{const b=e&&e.querySelector('.shape').getBBox(),m=b&&Math.max(b.width,b.height)*.18,to=b?[b.x-m,b.y-m,b.width+2*m,b.height+2*m]:all,from=now,t0=performance.now();svg.classList.toggle('zoomed',!!e);$$('[data-part]').forEach(x=>x.classList.toggle('now',!!e&&e.contains(x)&&+x.dataset.part===part));cancelAnimationFrame(timer);
const quick=matchMedia('(prefers-reduced-motion:reduce)').matches,step=(t)=>{const k=quick?1:Math.max(0,Math.min(1,(t-t0)/450)),q=1-(1-k)**3;now=from.map((v,i)=>v+(to[i]-v)*q);svg.setAttribute('viewBox',now.join(' '));if(k<1)timer=requestAnimationFrame(step)};if(from.some((v,i)=>v!==to[i]))step(t0+(quick?450:0)),timer=requestAnimationFrame(step)};
const place=(w)=>{if(!/^https?:/.test(w))return el('span',w);const a=el('a',w.replace(/^https?:\\/\\//,''));a.href=w;return a};
const row=(d,t,v,c)=>{const r=el('div'),b=el('dd',null,c);b.append(v);r.append(el('dt',t),b);d.append(r)};
const draw=()=>{const k=L.filter((x,i)=>!open(i)).length,p=$('#p'),x=L[on];p.replaceChildren();
g.forEach((e,i)=>{e.classList.toggle('open',open(i));e.classList.toggle('on',i===on);e.classList.toggle('peek',i===on&&told===on);e.setAttribute('aria-label',open(i)?L[i].name+', '+L[i].job:L[i].job+', still a black box');e.setAttribute('aria-pressed',i===on)});top0.classList.toggle('on',on<0);top0.setAttribute('aria-pressed',on<0);
if(SCENE)zoom(part>=0?g[on]:null);else $('#stack').classList.toggle('away',part>=0);$$('.inside').forEach(e=>{const here=part>=0&&+e.dataset.in===on;e.classList.toggle('away',!here);e.querySelectorAll('.part').forEach(b=>{b.classList.toggle('on',here&&+b.dataset.p===part);b.setAttribute('aria-pressed',here&&+b.dataset.p===part)})});
$('#back').hidden=part<0;$('#back').textContent='‹ '+NAME;
if(part>=0){$('h1').textContent=T('Inside '+x.name,x.name+' 속');$('#n').textContent=x.inside;const o=el('ol');x.parts.forEach((y,k)=>{const li=el('li',null,k===part?'on':''),b=el('b',y.name);b.append(el('span',y.by,/^((the|ai) )?model$/i.test(y.by)?'by ai':'by'));li.append(b,el('p',y.does));if(k===part){const w=el('p',null,'note');w.append(place(y.where));li.append(el('pre',y.code),w)}li.onclick=()=>pick(on,k);o.append(li)});p.append(o);return}
$('h1').textContent=NAME+T(', taken apart',' 뜯어보기');$('#n').textContent=WHAT;const tally=k?T('Made of '+L.length+' parts. You can explain '+(L.length-k)+' so far.','부품 '+L.length+'개 중 '+(L.length-k)+'개를 설명할 수 있어요.'):T('Made of '+L.length+' parts, and you can explain them all.','부품 '+L.length+'개를 모두 설명할 수 있어요.');
p.append(el('p',tally,'tally'));if(on<0){const pic=$('.top image');if(pic){const m=el('img');m.src=pic.getAttribute('href');m.alt=NAME;p.append(m)}const d=el('dl');row(d,T('How you said it was made','처음에 하신 말'),start);if(retold&&!k)row(d,T('The same, in exact words','정확한 말로 다시 쓰면'),retold);p.append(d);return}
const facts=()=>{const d=el('dl');row(d,T('What it is','뭐냐면'),x.is);row(d,T('In '+NAME,'여기서 하는 일'),x.here);row(d,T('Without it','없으면'),x.without);p.append(d);if(x.parts){const b=el('button',T('Look inside','속 보기'),'quiet');b.onclick=()=>pick(on,0);p.append(b)}};
const name=()=>p.append(el('h2',x.name),el('p',x.kind,'by'));
const chat=()=>{const c=el('div',null,'chat');(x.trail.length?x.trail:x.said?[{q:x.ask,a:x.said}]:[]).forEach(t=>{c.append(el('p',t.q,'q'),el('p',t.a,'a'));if(t.is)c.append(el('p',{right:T('Right.','맞아요.'),thin:T('Close. One step more.','거의 다 왔어요.'),wrong:T('Not quite. ','조금 달라요. ')}[t.is]+(t.is==='wrong'?t.truth:''),'v '+t.is))});if(c.childNodes.length)p.append(el('h3',T('How you got there','이렇게 알아냈어요')),c)};
if(open(on)){name();facts();chat();const m=el('dl');row(m,T('Where it is in the code','코드에서 있는 곳'),place(x.where),'small');if(x.quote)m.lastChild.lastChild.prepend(el('q',x.quote));p.append(m)}
else if(told===on){p.append(el('p',x.ask,'asked'));name();facts();p.append(el('p',T('It stays black until you explain it in the chat.','채팅에서 직접 설명하면 하얘져요.'),'note'))}
else{const b=el('button',T('Show the answer','답 보기'),'quiet');b.onclick=()=>{told=on;draw()};p.append(el('h2',x.ask),el('p',T('Answer in the chat, in your own words.','채팅에서 편하게 답하세요. 몰라도 괜찮아요.'),'note'),b)}};
const pick=(i,k=-1)=>{on=i>=L.length?-1:i<-1?L.length-1:i;part=k;if(told!==on)told=-1;if(innerWidth>1000)scrollTo(0,0);else if($('.head').getBoundingClientRect().top<0)$('.head').scrollIntoView();history.replaceState(null,'','#'+on+(k<0?'':'.'+k));draw();(k<0||SCENE?on<0?top0:g[on]:$('.inside[data-in="'+on+'"] .part[data-p="'+k+'"]')).focus({preventScroll:true})};
const wire=(e,go,step)=>{e.tabIndex=0;e.setAttribute('role','button');e.onclick=go;e.onkeydown=(v)=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[v.key];if(d){v.preventDefault();step(d)}else if(v.key==='Enter'||v.key===' '){v.preventDefault();go()}}};
g.forEach((e,i)=>wire(e,()=>pick(i),(d)=>pick(i+d)));wire(top0,()=>pick(-1),(d)=>pick(d>0?0:L.length-1));top0.setAttribute('aria-label',T('What you see','눈에 보이는 것'));
$$('.part').forEach(e=>{const i=+e.parentNode.dataset.in,k=+e.dataset.p,n=L[i].parts.length;e.setAttribute('aria-label',L[i].parts[k].name+', '+L[i].parts[k].by);wire(e,()=>pick(i,k),(d)=>pick(i,(k+d+n)%n))});
$('#back').onclick=()=>pick(on);addEventListener('keydown',(e)=>{if(e.key==='Escape'&&part>=0)pick(on)});addEventListener('hashchange',()=>{read();draw()});
read();draw();requestAnimationFrame(()=>setTimeout(()=>svg.classList.remove('together'),350));`;
const put = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const slots = { DATA: data, KO: korean, SCENE: !!scene, WHAT: plain(drill.what), NAME: title, START: drill.start, RETOLD: drill.retold ?? '' }; // one pass, so the same words inside someone's code stay as they are
save('board.html', `<!doctype html><html lang="${say2('en', 'ko')}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>${esc(title)}, taken apart</title><style>${css}</style><main><svg class="${scene ? '' : 'together'}" viewBox="0 0 960 ${VIEW.toFixed(0)}" role="group" aria-label="The layers of ${esc(title)}"><g id="stack">${stack}</g>${layers.map((p, i) => (p.parts && !scene ? insideOf(p, i) : '')).join('')}</svg><div class="side"><div class="head"><button id="back" hidden></button><h1></h1><p id="n"></p></div><div id="p" aria-live="polite"></div></div></main><script>${js.replace(/\b(DATA|KO|SCENE|WHAT|NAME|START|RETOLD)\b/g, (word) => put(slots[word]))}</script></html>`);

// ---- report
const cell = (c) => String(c ?? '').replace(/\\(?=\\*\|)/g, '\\\\').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
const row = (list) => '| ' + list.map(cell).join(' | ') + ' |';
const opened = layers.filter(isOpen), SIGN = { right: '●', thin: '◐', wrong: '✕' };
save('REPORT.md', `# ${title}, taken apart\n\n![${title.replace(/[[\]\\]/g, '\\$&')}](${png ? 'board.png' : 'board.svg'})\n\n${layers.length} things hold it up. You can explain ${opened.length}.\n\n**How you said it was made:** ${flat(drill.start)}\n`
  + (opened.length ? `\n## What you can explain\n\n${row(['Name', 'What it is', `In ${title}`, 'Without it', 'You said', 'Where it shows'])}\n| --- | --- | --- | --- | --- | --- |\n${opened.map((p) => row([`**${p.name}** (${p.kind})`, p.is, p.here, p.without, `“${p.knew ?? held(p)}”`, /^https?:/.test(p.where) ? p.where : '`' + p.where + '`'])).join('\n')}\n` : '')
  + (shutNow ? `\n## Still black\n\n${layers.filter((p) => !isOpen(p)).map((p) => `- **${p.job}:** ${p.ask}`).join('\n')}\n` : '')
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

if (scene && scene.plain * 2 >= layers.length) console.error(`(not for the chat) scene.svg: ${scene.plain} of ${layers.length} parts are plain rectangles, so the black picture says nothing. Give each the outline of the real thing it is, or draw one large thing and black out pieces of it.`);

// ---- map for the chat
const fit = (s, max) => { let t = s; while (cells(t) > max) t = [...t].slice(0, -1).join(''); return t === s ? s : t.slice(0, -1) + '…'; };
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - cells(s)));
if (verb && verb !== 'right' && !isOpen(layers.find((p) => p.id === id))) console.log(`(not for the chat) Saved. "${id}" is still shut and the map has not changed. ${verb === 'thin' ? 'Go one step further down from what they said' : 'Ask something narrower, or explain if they are stuck'}. Save the answer that holds with: right ${id}`);
else console.log([fit(`${title}  ${count}`, 76), '', ...layers.map((p) => `${isOpen(p) ? '□' : '■'}  ${isOpen(p) ? `${p.name}: ` : ''}${p.job}${p === asking ? '   ◀' : ''}`), '', `${say2('□ you can explain it   ■ still a black box', '□ 설명할 수 있음   ■ 아직 까만 상자')}`].join('\n').replaceAll('```', "'''"));
const missing = ['retold', 'later'].filter((key) => !drill[key]);
if (!asking && missing.length) console.error(`(not for the chat) every box is open; drill.json still needs ${missing.join(' and ')}`);
