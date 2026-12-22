// A drawing made for one thing: good ones are used, broken or hostile ones are refused with a reason. Run: node tests/scene.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const BOARD = fileURLToPath(new URL('../skills/blackbox-drill/scripts/board.mjs', import.meta.url)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drill-scene-'));
fs.writeFileSync(path.join(dir, 'code.txt'), 'one\n');
const layer = (id, more) => ({ id, job: `Does ${id}`, name: `Name ${id}`, kind: 'Term', ask: `Why ${id}?`, is: 'It is.', here: 'It does.', without: 'It breaks.', where: 'code.txt:1', ...more });
fs.writeFileSync(path.join(dir, 'drill.json'), JSON.stringify({ title: 'Scene', what: 'It draws.', root: '.', start: 'no idea', layers: [layer('a', { knew: 'because' }), layer('b'), layer('c'), layer('d')] }));
const part = (id, body = '<rect x="10" y="10" width="80" height="60"/>', at = '50 90') => `<g data-id="${id}" data-at="${at}">${body}</g>`, all = ['a', 'b', 'c', 'd'].map((id) => part(id)).join('');
const svg = (body, box = '0 0 960 700') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;
const cases = [
  ['plain', svg(all), true], ['shapes', svg('<line class="s-line" x1="1" y1="2" x2="3" y2="4"/><polygon points="1,2 3,4 5,6"/><polygon points="1,2 3,4 5,6"></polygon><!-- a > b -->' + all), true], ['parts', svg(part('a', '<g data-part="0"><path d="M0 0h9"/></g><g><rect width="9" height="9"/></g>') + part('b') + part('c') + part('d')), true],
  ['script', svg('<script>alert(1)</script>' + all)], ['event', svg('<rect onload="alert(1)" width="1" height="1"/>' + all)], ['link', svg('<a href="https://x.y"><rect/></a>' + all)], ['picture from outside', svg('<image href="https://x.y/z.png"/>' + all)], ['style', svg('<rect style="fill:url(https://x.y)"/>' + all)], ['html', svg('<foreignObject><b>x</b></foreignObject>' + all)],
  ['a part is missing', svg(part('a') + part('b') + part('c'))], ['a part twice', svg(all + part('a'))], ['unknown part', svg(all + part('z'))], ['part in a part', svg(part('a', part('b')) + part('c') + part('d'))], ['no label place', svg(all.replace(' data-at="50 90"', ''))], ['label outside', svg(all.replace('50 90', '50 900'))], ['not closed', svg(all + '<g>')], ['wrong size', svg(all, '0 0 100 100')], ['empty', ''],
];
let bad = 0;
for (const [name, text, good] of cases) {
  fs.writeFileSync(path.join(dir, 'scene.svg'), text);
  const run = spawnSync(process.execPath, [BOARD, dir], { encoding: 'utf8' }), page = good && fs.readFileSync(path.join(dir, 'board.html'), 'utf8');
  const ok = good ? run.status === 0 && page.split('class="layer item').length === 5 && page.split('class="layer item open"').length === 2 && spawnSync('xmllint', ['--noout', path.join(dir, 'board.svg')]).status === 0 : run.status === 1 && run.stderr.startsWith('scene.svg cannot be used');
  if (!ok) { bad++; console.log(`FAIL ${name}: ${(run.stderr || run.stdout).slice(0, 200)}`); }
}
console.log(`${cases.length - bad}/${cases.length} scenes handled`); process.exitCode = bad ? 1 : 0;
