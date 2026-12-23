// node docs/build.mjs: every example whose article.json exists becomes <folder>/index.html, and the front page shows its drawing
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { parts } from '../skills/blackbox-drill/scripts/parts.mjs'; import { flatFile } from '../skills/blackbox-drill/scripts/solid.mjs';
// The one list. To add an example, put its article.json where `from` says and run this file. `front`: its drawing stands on the front page, under this question
const EXAMPLES = [
  { folder: 'login', from: 'examples/login/article.json', front: 'How does my site know it’s me?' },
  { folder: 'container', from: 'examples/container/article.json', front: 'What is under my app?' },
  { folder: 'context', from: 'examples/context/article.json', front: 'What did my agent read first?' },
  { folder: 'pdf', from: 'article.json' }, // its words would be too small on the front page's one screen
  { folder: 'licence', from: 'examples/licence/article.json' },
];
const REPO = 'https://github.com/unclejobs-ai/blackbox-drill', here = import.meta.dirname, scripts = path.join(here, '../skills/blackbox-drill/scripts'), read = (f) => fs.readFileSync(f, 'utf8');
const articleCss = read(path.join(scripts, 'article.css')), siteCss = read(path.join(here, 'site.css')), frontCss = read(path.join(here, 'front.css'));
if (!articleCss.includes('--pill:')) throw Error('article.css has no shape scale yet: join the engine branch first');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };

const icon = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%2315181C'/%3E%3Cpath d='M9 16h11' stroke='%23fff' stroke-width='3' stroke-linecap='round'/%3E%3Ccircle cx='22' cy='16' r='4' fill='%23fff'/%3E%3C/svg%3E">`, site = 'https://unclejobs-ai.github.io/blackbox-drill/';
const install = (id) => `<div class="cmd"${id ? ` id="${id}"` : ''}><code>npx skills add <span>unclejobs-ai/blackbox-drill</span></code><button type="button" aria-live="polite" hidden><span>Copy</span><svg viewBox="0 0 20 20" aria-hidden="true"><path pathLength="1" d="M4 10.5l4.2 4.2L16 6"/></svg></button></div>`;
const script = (f) => `<script>${read(path.join(here, f))}</script>`, copyScript = script('site.js');

// What every published article gets: the site's look, a way home on top, the install box below
const dress = (made, home) => {
  let s = swap(swap(made, '</style>', siteCss + '</style>'), '<style>', icon + '<style>');
  s = swap(s, '<main>', `<p class="top"><a class="home" href="${home}">Blackbox Drill</a><a href="#get">Get the skill</a></p><main>`);
  return swap(s, '</main>', `</main><div class="get" id="get"><h2>Now map yours.</h2><p>Blackbox Drill is a skill for your AI agent. It reads what your AI built, a tool or a link, and makes an article and a map like this.</p>${install()}<p>Then say: “An AI built this and I don’t know how it works. Blackbox.”</p><p><a href="${REPO}">Blackbox Drill on GitHub</a></p></div>${copyScript}`);
};
// The three articles of the README stay where they are: a visitor has no such file, so their button leads to the install box
for (const f of ['signed-out', 'password', 'only-me']) { const json = path.join(here, 'pain', f, 'article.json'), page = json.replace('.json', '.html'); execFileSync('node', [path.join(scripts, 'article.mjs'), json, '--example'], { stdio: ['ignore', 'ignore', 'inherit'] }); fs.writeFileSync(page, dress(read(page), '../../')); }

for (const { folder, from } of EXAMPLES) {
  const dir = path.join(here, folder), json = path.join(dir, 'index.json'), page = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(here, from), json);
  try { execFileSync('node', [path.join(scripts, 'article.mjs'), json, '--example'], { stdio: ['ignore', 'ignore', 'inherit'] }); } finally { fs.unlinkSync(json); }
  fs.writeFileSync(page, dress(read(page), '../'));
}

// Stands first where the window is too narrow to show the sign-in drawing whole, and takes its place
const NARROW = { folder: 'pain/only-me', from: 'pain/only-me/article.json', front: 'Why can nobody else open it?', name: 'only-me', href: 'pain/only-me/article.html' };
// The front page is one screen: the title, the command, and real drawings with no ground behind them. A stack of parts is drawn
// narrow (the map's own phone layout), so that its words stay readable beside the others. --w is the drawing's own width
const drawing = ({ folder, from, front, name = folder, href = folder + '/' }) => {
  const { map } = JSON.parse(read(path.join(here, from))), made = map.form === 'parts' ? flatFile(parts(map, true)) : read(path.join(here, folder, 'map.svg'));
  const svg = made.replace(/<rect [^>]*fill="#F3F5F7"\/>/, ''), w = svg.match(/ width="([\d.]+)"/)[1], h = svg.match(/ height="([\d.]+)"/)[1], alt = svg.match(/<title>(.*?)<\/title>/)[1];
  return `<a class="drawing ${name}" href="${href}" style="--w:${w}"><h2>${front}</h2><div><img src="data:image/svg+xml,${encodeURIComponent(svg)}" width="${w}" height="${h}" alt="${alt}"></div></a>`;
};
fs.writeFileSync(path.join(here, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Blackbox Drill: know how the thing your AI built works</title><meta name="description" content="AI builds faster than anyone can learn. This skill reads what your coding agent built, draws it, and explains every part.">${icon}<meta property="og:title" content="Your AI built it. Know how it works."><meta property="og:description" content="Blackbox Drill reads what your coding agent built, draws it, and explains every part."><meta property="og:image" content="${site}cover.png"><meta property="og:url" content="${site}"><meta name="twitter:card" content="summary_large_image"><script>/* the PDF article used to live here */if(/^#(c\\d+|end)$/.test(location.hash))location.replace('pdf/'+location.hash)</script><style>${articleCss}${siteCss}${frontCss}</style><main>
<header><b>Blackbox Drill</b><a href="${REPO}">GitHub</a></header>
<div class="say"><h1><span>Your AI built it.</span> <b>Know how it works.</b></h1>
${install('get')}</div>
${drawing(NARROW)}
${EXAMPLES.filter((e) => e.front).map(drawing).join('\n')}
</main>${copyScript}</html>`);
console.log(EXAMPLES.map((e) => e.folder + '/').join(' ') + ' and the front page');
