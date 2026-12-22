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
  const short = (n) => [...say(6)].slice(0, n).join('').trim();
  const count = 4 + Math.floor(r() * 6), done = Math.floor(r() * (count + 1));
  const layers = Array.from({ length: count }, (_, k) => {
    const p = { id: 'p' + k, name: `N${k}q ${short(17)}`, kind: short(25), ask: `A${k}q ${short(110)}`, job: `J${k}q ${short(28)}`, is: `I${k}q ${short(100)}`, here: `H${k}q ${short(100)}`, without: `W${k}q ${short(100)}`, where: pick(['guard.mjs:12', 'guard.mjs', 'a folder/deep file.md:3', 'https://example.com/docs?a=1&b=2']) };
    if (p.where.startsWith('http')) p.quote = short(60);
    if (r() < 0.4) Object.assign(p, { inside: short(120), shape: pick(['line', 'loop', 'join', 'choice']), parts: Array.from({ length: 3 + Math.floor(r() * 4) }, (_, n) => ({ name: short(14), by: pick(['Model', 'Harness', 'You']), does: `D${k}q ${short(100)}`, code: say(10).slice(0, 200) + 'x', where: 'guard.mjs:' + (n + 1) })) });
    if (k && k < done) p.trail = [...(r() < 0.5 ? [{ q: say(5), a: say(14), is: 'wrong', truth: say(9) }] : []), ...(r() < 0.5 ? [{ q: say(5), a: say(9), is: 'thin' }] : []), { q: say(5), a: say(14), is: 'right' }];
    else if (r() < (k ? 0.15 : 0.6)) p.knew = say(9);
    return p;
  });
  const drill = { title: say(5), what: say(6).slice(0, 40).replace(/[\ud800-\udfff]/g, '') + 'x', root: '../src', start: say(20), layers };
  if (r() < 0.5) Object.assign(drill, { later: say(9), retold: say(30) });
  let raw = null, breaks = null;
  if (level === 5) {
    const p = layers[1 + Math.floor(r() * (count - 1))];
    const hits = {
      'cut-off JSON': () => { raw = JSON.stringify(drill).slice(0, -20); }, 'empty file': () => { raw = ''; }, 'JSON is null': () => { raw = 'null'; }, 'JSON is a list': () => { raw = '[]'; },
      'no layers': () => { delete drill.layers; }, 'layers is text': () => { drill.layers = 'five'; }, 'a layer is null': () => { layers[1] = null; }, 'ten layers': () => { while (layers.length < 10) layers.push({ ...layers[1], id: 'x' + layers.length }); }, 'three layers': () => { layers.length = 3; },
      'no title': () => { delete drill.title; }, 'no what': () => { delete drill.what; }, 'no start': () => { delete drill.start; }, 'later is a list': () => { drill.later = ['a']; }, 'look is not there': () => { drill.look = 'nope.png'; }, 'look is not a picture': () => { drill.look = 'guard.mjs'; },
      'name is a number': () => { p.name = 7; }, 'long name': () => { p.name = 'a very long name for one small layer'; }, 'no question': () => { delete p.ask; }, 'long question': () => { p.ask = 'why '.repeat(40); }, 'no is': () => { delete p.is; }, 'no here': () => { delete p.here; }, 'blank without': () => { p.without = ' '; }, 'no job': () => { delete p.job; }, 'long job': () => { p.job = 'a'.repeat(35); }, 'knew is a list': () => { p.knew = ['a']; }, 'same id': () => { p.id = 'p0'; },
      'trail is text': () => { p.trail = 'a'; }, 'blank answer': () => { p.trail = [{ q: 'a', a: ' ', is: 'right' }]; }, 'step without a verdict': () => { p.trail = [{ q: 'a', a: 'b' }]; }, 'miss without truth': () => { p.trail = [{ q: 'a', a: 'b', is: 'wrong' }]; },
      'a page without a quote': () => { p.where = 'https://example.com'; delete p.quote; }, 'parts without a shape': () => { p.inside = 'a'; delete p.shape; p.parts = [1, 2, 3].map(() => ({ name: 'a', by: 'b', does: 'c', code: 'd', where: 'guard.mjs' })); }, 'two parts': () => { p.inside = 'a'; p.shape = 'line'; p.parts = [1, 2].map(() => ({ name: 'a', by: 'b', does: 'c', code: 'd', where: 'guard.mjs' })); }, 'parts without a line': () => { p.parts = [1, 2, 3].map(() => ({ name: 'a', by: 'b', does: 'c', code: 'd', where: 'guard.mjs' })); p.shape = 'line'; delete p.inside; }, 'part with no place': () => { p.inside = 'a'; p.shape = 'line'; p.parts = [1, 2, 3].map(() => ({ name: 'a', by: 'b', does: 'c', code: 'd' })); }, 'retold is a list': () => { drill.retold = ['a']; }, 'README as proof': () => { p.where = 'README.md:1'; }, 'question gives the name away': () => { p.name = 'Daemon'; p.ask = 'What is a daemon?'; }, 'missing file': () => { p.where = 'nope.mjs:3'; }, 'line too far': () => { p.where = 'guard.mjs:41'; }, 'where is a folder': () => { p.where = 'a folder:2'; }, 'no where': () => { delete p.where; }, 'line zero': () => { p.where = 'guard.mjs:0'; }, 'line 1 of an empty file': () => { p.where = 'empty.mjs:1'; }, 'a web address with no site': () => { p.where = 'http:garbage'; }, 'where outside root': () => { p.where = '../outside.md:1'; },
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
const squash = (s) => String(s).replace(/\s+/g, ' ');
const isOpen = (p) => !!(p.knew || p.trail?.some((t) => t.is === 'right'));

async function one(i) {
  const { level, drill, breaks, raw, talk } = make(i), dir = `${TMP}/${i}`, bad = [];
  fs.mkdirSync(dir); fs.writeFileSync(dir + '/drill.json', raw);
  const { code, out, err } = await run(dir);
  if (/^\s+at .*\(?(node:|file:|\/)/m.test(err)) bad.push('crashed: ' + (/^\w*Error.*$/m.exec(err)?.[0] ?? err.slice(0, 120)));
  else if (breaks && code !== 1) bad.push(`accepted a broken drill (${breaks})`);
  else if (breaks && !err.startsWith('drill.json')) bad.push(`unclear message (${breaks}): ${err.slice(0, 80)}`);
  else if (!breaks && code !== 0) bad.push('refused a good drill: ' + err.slice(0, 160));
  if (breaks || bad.length) return { i, level, breaks, bad };
  const read = (f) => fs.readFileSync(`${dir}/${f}`, 'utf8'), svg = read('board.svg'), page = read('board.html'), report = read('REPORT.md'), L = drill.layers, shut = L.filter((p) => !isOpen(p));
  if (/<script>alert/.test(page)) bad.push('the page runs text as code');
  if ((page.match(/<\/script>/g) ?? []).length !== 1) bad.push('text closes the script');
  const code2 = /<script>([\s\S]*)<\/script>/.exec(page)[1];
  try { new Function(code2); } catch (e) { bad.push('the page script does not parse: ' + e.message); }
  if (spawnSync('xmllint', ['--noout', dir + '/board.svg']).status !== 0) bad.push('board.svg is not valid XML');
  if (svg.includes(String.fromCharCode(0xfffd))) bad.push('a character was cut in half');
  if (!fs.existsSync(dir + '/board.png')) bad.push('no board.png');
  if ((svg.match(/class="layer open"/g) ?? []).length !== L.length - shut.length) bad.push('the wrong layers are open');
  if (report.split('\n').some((l) => l.startsWith('|') && l.replace(/\\\\/g, '').replace(/\\\|/g, '').split('|').length - 1 !== 7)) bad.push('a report table row is broken');
  for (const p of shut) if ([p.is, p.here, p.without, ...(p.parts ?? []).map((x) => x.does)].some((t) => report.includes(t.slice(0, 3)) || out.includes(t.slice(0, 3)))) bad.push('a shut box is explained in the report or the map');
  if (level <= 2) for (const p of L.filter(isOpen)) if (!squash(report).includes(squash(p.knew ?? p.trail.find((t) => t.is === 'right').a))) bad.push('a quote changed');
  const marks = out.split('\n').slice(2, 2 + L.length).map((l) => l[0]).join('');
  if (marks !== L.map((p) => (isOpen(p) ? '□' : '■')).join('')) bad.push('the map is wrong');
  if (out.includes('```')) bad.push('the map can close its own code block');
  if (!shut.length) return { i, level, breaks, bad };
  const { said, truth } = talk, id = shut[0].id, now = (k = id) => JSON.parse(read('drill.json')).layers.find((p) => p.id === k);
  const had = now().trail?.length ?? 0;
  const miss = await run(dir, 'wrong', `who can?\n---\n${said}\n---\n${truth}\n`, id);
  if (miss.code !== 0 || now().trail[had].a !== tidy(said) || now().trail[had].truth !== tidy(truth) || isOpen(now())) bad.push('wrong did not save the miss');
  if (!miss.out.includes(`right ${id}`)) bad.push('wrong did not say the box is still shut');
  const thin = await run(dir, 'thin', 'and then?\n---\nit just works\n', id);
  if (thin.code !== 0 || isOpen(now()) || !thin.out.includes('still shut')) bad.push('thin opened the box');
  const hit = await run(dir, 'right', `why?\n---\n${said}\n`, id);
  if (hit.code !== 0 || now().trail.at(-1).a !== tidy(said) || !isOpen(now())) bad.push('right did not open the box');
  if ((await run(dir, 'wrong', 'push?\n---\nno idea\n---\nit holds\n', id)).code !== 0 || !isOpen(now())) bad.push('a check back shut an open box');
  const knew = L.find((p) => p.knew);
  if (knew) { await run(dir, 'wrong', 'really?\n---\nno\n---\nyes\n', knew.id); if (isOpen(now(knew.id)) || now(knew.id).trail.length < 2) bad.push('a broken claim still counts as known'); }
  const before = read('drill.json');
  if ((await run(dir, 'right', 'no question\n', id)).code !== 1) bad.push('saved an answer without its question');
  if ((await run(dir, 'right', 'why?\n---\n \n', id)).code !== 1) bad.push('accepted an empty answer');
  if ((await run(dir, 'right', 'which one?\n')).code !== 2) bad.push('guessed the box');
  if ((await run(dir, 'right', 'why?\n---\nnowhere\n', 'no-such-id')).code !== 1) bad.push('accepted an unknown id');
  if (read('drill.json') !== before) bad.push('a refused command changed the file');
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
