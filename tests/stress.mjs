#!/usr/bin/env node
// node tests/stress.mjs [runs] [seed]: runs board.mjs on random drills that get nastier level by level.
// On macOS each run is boxed in: no network, no writes outside a temp folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RUNS = Number(process.argv[2] ?? 1000), SEED = Number(process.argv[3] ?? 1);
const BOARD = fileURLToPath(new URL('../skills/blackbox-drill/scripts/board.mjs', import.meta.url));
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'drill-stress-')));
fs.mkdirSync(TMP + '/src/a folder', { recursive: true });
fs.writeFileSync(TMP + '/src/guard.mjs', Array.from({ length: 40 }, (_, i) => `source line ${i + 1};\n`).join(''));
fs.writeFileSync(TMP + '/src/a folder/deep file.md', 'line\n'.repeat(5));
fs.writeFileSync(TMP + '/src/empty.mjs', '');
fs.writeFileSync(TMP + '/outside.md', 'line\n'.repeat(5));
const BOX = `(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (subpath "${TMP}") (literal "/dev/null"))`;
const boxed = process.platform === 'darwin';

const random = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PLAIN = ['it', 'stops', 'before', 'the', 'command', 'runs', 'reads', 'only', 'top', 'part', 'then', 'opens', 'file'];
const WORLD = ['실행하기', '전에', '막는거', '아냐?', '順番に', '読む', 'проверяет', 'يمنع', 'الأمر', '👩‍💻', '🧯🧯', 'é́́', 'supercalifragilisticexpialidocious', 'x'.repeat(90), '가'.repeat(60)];
const NASTY = ['<script>alert(1)</script>', '&amp;&lt;', '"\'`', '|', '||a|b', '\\|', '\\\\|', '[a', 'b]', '---', '```', ']]>', '-->', '\\', '%s', '$&', '${x}', '\n\n# hi', '\t', String.fromCharCode(0), String.fromCharCode(8), String.fromCharCode(27) + '[31m', String.fromCharCode(0xd800), String.fromCharCode(0xffff), '![x](y)', '**'];

function make(i) {
  const r = random(SEED * 100003 + i), pick = (a) => a[Math.floor(r() * a.length)], level = 1 + (i % 5);
  const bag = level === 1 ? PLAIN : level === 2 ? [...PLAIN, ...WORLD] : [...PLAIN, ...WORLD, ...NASTY];
  const say = (n) => [pick(PLAIN), ...Array.from({ length: Math.floor(r() * n) }, () => pick(bag))].join(' '); // one plain word, so it is never blank
  const count = 4 + Math.floor(r() * 6), done = Math.floor(r() * (count + 1)), placed = r() < 0.5;
  const parts = Array.from({ length: count }, (_, k) => {
    const row = Math.floor(k / 3), col = row % 2 ? 2 - (k % 3) : k % 3;
    const p = { id: 'p' + k, term: `T${k}q ${[...pick(bag)].slice(0, 8).join('')}`, meaning: `M${k}q ${say(14)}`, where: pick(['guard.mjs:12', 'guard.mjs:14', 'guard.mjs', 'a folder/deep file.md:3', 'https://example.com/docs?a=1&b=2']), ...(placed && { col, row }) };
    if (k === 0) p.given = true;
    else if (k < done) { p.words = say(14); if (r() < 0.5) Object.assign(p, { missed: say(14), truth: say(9) }); }
    return p;
  });
  const drill = { title: say(9), root: '../src', parts, links: parts.slice(1).map((p, k) => ['p' + k, p.id, say(3)]) };
  if (r() < 0.5) Object.assign(drill, { summary: say(40), request: [say(12), say(12)], facts: [[say(6), 'true', say(3)]], openers: [say(9)] });
  let raw = null, breaks = null;
  if (level === 5) {
    const part = parts[1 + Math.floor(r() * (count - 1))];
    const hits = {
      'cut-off JSON': () => { raw = JSON.stringify(drill).slice(0, -20); }, 'empty file': () => { raw = ''; }, 'JSON is null': () => { raw = 'null'; }, 'JSON is a list': () => { raw = '[]'; },
      'no parts': () => { delete drill.parts; }, 'parts is text': () => { drill.parts = 'five'; }, 'a part is null': () => { parts[1] = null; }, 'ten parts': () => { while (parts.length < 10) parts.push({ ...parts[1], id: 'x' + parts.length }); },
      'no title': () => { delete drill.title; }, 'term is a number': () => { part.term = 7; }, 'words is a list': () => { part.words = ['a']; }, 'blank words': () => { part.words = '  '; }, 'no meaning': () => { delete part.meaning; }, 'long term': () => { part.term = 'a very long name for one small part'; }, 'missed without truth': () => { part.missed = 'x'; delete part.truth; },
      'col is text': () => { part.col = '1'; }, 'same place': () => { part.col = 0; part.row = 0; }, 'same id': () => { part.id = 'p0'; },
      'missing file': () => { part.where = 'nope.mjs:3'; }, 'line too far': () => { part.where = 'guard.mjs:41'; }, 'where is a folder': () => { part.where = 'a folder:2'; }, 'no where': () => { delete part.where; }, 'line zero': () => { part.where = 'guard.mjs:0'; }, 'line 1 of an empty file': () => { part.where = 'empty.mjs:1'; }, 'a web address with no site': () => { part.where = 'http:garbage'; }, 'where outside root': () => { part.where = '../outside.md:1'; },
      'link to nobody': () => { drill.links.push(['p1', 'ghost', 'x']); }, 'link without verb': () => { drill.links[0] = ['p0', 'p1']; }, 'link is text': () => { drill.links[0] = 'p0'; }, 'link too far': () => { drill.links.push(['p0', 'p2', 'x']); },
      'link at a slant': () => { drill.links.push(['p1', 'p3', 'x']); }, 'nothing to ask': () => { for (const p of parts) p.given = true; },
      'verdict is a guess': () => { drill.facts = [['a', 'probably', 'b']]; }, 'request is text': () => { drill.request = 'again'; }, 'facts is text': () => { drill.facts = 'yes'; }, 'fact is text': () => { drill.facts = ['yes']; }, 'openers is text': () => { drill.openers = 'hey'; }, 'summary is a list': () => { drill.summary = ['a']; },
    };
    breaks = Object.keys(hits)[Math.floor(i / 5) % Object.keys(hits).length];
    hits[breaks]();
  }
  return { level, drill, breaks, raw: raw ?? JSON.stringify(drill), talk: { said: say(20), truth: say(9) } };
}

const run = (dir, verb, stdin = '', id) => new Promise((done) => {
  const call = [BOARD, dir, ...(verb ? [verb] : []), ...(id ? [id] : [])];
  const [cmd, args] = boxed ? ['sandbox-exec', ['-p', BOX, process.execPath, ...call]] : [process.execPath, call];
  const child = spawn(cmd, args); let out = '', err = '';
  child.stdin.on('error', () => {}); child.stdin.end(stdin);
  child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { err += d; });
  child.on('close', (code) => done({ code, out, err }));
});
const tidy = (s) => [...Buffer.from(s).toString()].filter((ch) => { const c = ch.codePointAt(0); return c === 9 || c === 10 || (c >= 32 && c < 0xd800) || (c > 0xdfff && c < 0xfffe) || c > 0xffff; }).join('').trim();
const cells = (s) => [...new Intl.Segmenter().segment(s)].reduce((n, { segment: g }) => n + (/^[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(g) || g.codePointAt(0) >= 0x1f000 ? 2 : 1), 0); // cells in a terminal
const squash = (s) => String(s).replace(/\s+/g, ' ');

async function one(i) {
  const { level, drill, breaks, raw } = make(i), dir = `${TMP}/${i}`, bad = [];
  fs.mkdirSync(dir); fs.writeFileSync(dir + '/drill.json', raw);
  const { code, out, err } = await run(dir);
  if (/^\s+at .*\(?(node:|file:|\/)/m.test(err)) bad.push('crashed: ' + (/^\w*Error.*$/m.exec(err)?.[0] ?? err.slice(0, 120)));
  else if (breaks && code !== 1) bad.push(`accepted a broken drill (${breaks})`);
  else if (breaks && !err.startsWith('drill.json')) bad.push(`unclear message (${breaks}): ${err.slice(0, 80)}`);
  else if (!breaks && code !== 0) bad.push('refused a good drill: ' + err.slice(0, 160));
  if (!breaks && code === 0) {
    const read = (f) => fs.readFileSync(`${dir}/${f}`, 'utf8'), svg = read('board.svg'), report = read('REPORT.md');    for (const p of drill.parts.filter((q) => !q.given && !q.words)) for (const [name, body] of [['board', svg], ['page', read('board.html')], ['report', report], ['map', out]])
      if (body.includes(p.term.slice(0, 3)) || body.includes(p.meaning.slice(0, 3))) bad.push(`${name} gives away an empty part`);
    for (const p of drill.parts.filter((q) => !q.given && !q.words)) { const n = /^guard\.mjs:(\d+)$/.exec(p.where)?.[1];
      if (n && !drill.parts.some((q) => (q.given || q.words) && q.where === p.where) && read('board.html').includes(`source line ${n};`)) bad.push('the page shows the code of an empty part'); }
    if (level >= 3 && /<script>alert/.test(read('board.html'))) bad.push('the page runs text as code');
    if (spawnSync('xmllint', ['--noout', dir + '/board.svg']).status !== 0) bad.push('board.svg is not valid XML');
    if (svg.includes(String.fromCharCode(0xfffd))) bad.push('a character was cut in half');
    if (!fs.existsSync(dir + '/board.png')) bad.push('no board.png');
    if (report.split('\n').some((l) => l.startsWith('|') && ![3, 4, 5].includes(l.replace(/\\\\/g, '').replace(/\\\|/g, '').split('|').length - 1))) bad.push('a report table row is broken');
    if (level <= 2) for (const p of drill.parts.filter((q) => q.words)) if (!squash(report).includes(squash(p.words))) bad.push('a quote changed');
    const map = out.trimEnd().split('\n'), got = drill.parts.filter((p) => p.words).length, all = drill.parts.filter((p) => !p.given).length;
    if (map.some((l) => cells(l) > 72)) bad.push('the map is too wide');
    const open = drill.parts.find((p) => !p.given && !p.words), marks = drill.parts.map((p) => (p.given ? '○' : p.words ? (p.missed ? '◐' : '●') : p === open ? '▶' : '')).join('');
    if (map.slice(3).filter((l) => l && l !== '◐ missed once').map((l) => l[0]).join('') !== marks) bad.push('a row in the map is wrong');
    if (map.some((l) => l.includes('```'))) bad.push('the map can close its own code block');
    if (!map[1].endsWith(`  ${got}/${all}`) || cells(map[1]) !== 26 + 2 + 3 || map[1].includes('·') !== got < all) bad.push('the bar is wrong');
  }
  const open = !breaks && drill.parts.filter((p) => !p.given && !p.words);
  if (open?.length && !bad.length) {
    const { said, truth } = make(i).talk, now = () => JSON.parse(fs.readFileSync(dir + '/drill.json', 'utf8')).parts.find((p) => p.id === open[0].id);
    const miss = await run(dir, 'wrong', `${said}\n---\n${truth}\n`, open[0].id);
    if (miss.code !== 0 || now().missed !== tidy(said) || now().truth !== tidy(truth) || now().words) bad.push('wrong did not save the miss');
    if (/^[○▶]/m.test(miss.out) || !miss.out.includes(`right ${open[0].id}`)) bad.push('wrong did not say the box is still open');
    await run(dir, 'wrong', 'later miss\n---\nlater truth\n', open[0].id);
    if (now().missed !== tidy(said)) bad.push('a later miss replaced the first one');
    const hit = await run(dir, 'right', said + '\n', open[0].id);
    if (hit.code !== 0 || now().words !== tidy(said)) bad.push('right did not save the words');
    if ((hit.out.match(/^◐  /gm) ?? []).length !== drill.parts.filter((p) => p.words && p.missed).length + 1) bad.push('the map did not fill the box');
    if (open[1] && (await run(dir, 'right', ' \n', open[1].id)).code !== 1) bad.push('accepted an empty answer');
    if (open[1] && (await run(dir, 'right', 'it splits on\n---\n', open[1].id)).code !== 0) bad.push('refused an answer that ends in ---');
    const before = fs.readFileSync(dir + '/drill.json', 'utf8');
    if ((await run(dir, 'right', 'again\n', open[0].id)).code !== 1) bad.push('filled a filled box again');
    if ((await run(dir, 'right', 'which one?\n')).code !== 2) bad.push('guessed the box');
    if ((await run(dir, 'wrong', 'a\n---\nb\n', 'p0')).code !== 1) bad.push('saved a miss on a given part');
    if ((await run(dir, 'right', 'nowhere\n', 'no-such-id')).code !== 1) bad.push('accepted an unknown id');
    if (fs.readFileSync(dir + '/drill.json', 'utf8') !== before) bad.push('a refused command changed the file');
  }
  return { i, level, breaks, bad };
}

const results = []; let next = 0;
await Promise.all(Array.from({ length: Math.min(12, os.cpus().length) }, async () => { while (next < RUNS) results.push(await one(next++)); }));
const failed = results.filter((r) => r.bad.length), kinds = {};
for (const f of failed) for (const b of new Set(f.bad)) (kinds[b] ??= []).push(f.i);
for (const level of [1, 2, 3, 4, 5]) { const all = results.filter((r) => r.level === level); console.log(`level ${level}: ${all.filter((r) => !r.bad.length).length}/${all.length}`); }
for (const [kind, runs] of Object.entries(kinds).sort((a, b) => b[1].length - a[1].length)) console.log(`${runs.length}x ${kind}  (run ${runs.slice(0, 3).join(', ')})`);
console.log(`${results.length - failed.length}/${results.length} passed · ${TMP}`);
process.exit(failed.length ? 1 : 0);
