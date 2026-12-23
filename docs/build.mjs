// node docs/build.mjs: every example whose article.json exists becomes <folder>/index.html, and the front page shows its picture
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { flow } from '../skills/blackbox-drill/scripts/map.mjs'; import { turns } from '../skills/blackbox-drill/scripts/turns.mjs'; import { parts } from '../skills/blackbox-drill/scripts/parts.mjs'; import { css3d } from '../skills/blackbox-drill/scripts/solid.mjs'; import { sceneOf, code, data } from '../skills/blackbox-drill/scripts/scene.mjs';
// The one list. To add an example, put its article.json where `from` says and run this file. `part`: the chunk the first one shows further down. `below`: not among the first questions, linked further down.
const EXAMPLES = [
  { folder: 'login', from: 'examples/login/article.json', question: 'How does my site know it’s me?', part: 'c3' },
  { folder: 'container', from: 'examples/container/article.json', question: 'What is under my app in its container?' },
  { folder: 'context', from: 'examples/context/article.json', question: 'What did my agent read before I typed a word?' },
  { folder: 'pdf', from: 'article.json', question: 'How does my PDF app find the answer?' },
  { folder: 'licence', from: 'examples/licence/article.json', question: 'Can I sell an app built on this code?', below: true },
];
const REPO = 'https://github.com/unclejobs-ai/blackbox-drill', here = import.meta.dirname, scripts = path.join(here, '../skills/blackbox-drill/scripts'), read = (f) => fs.readFileSync(f, 'utf8');
const articleCss = read(path.join(scripts, 'article.css')), drillCss = read(path.join(scripts, 'drill.css')), siteCss = read(path.join(here, 'site.css')), frontCss = read(path.join(here, 'front.css'));
if (!articleCss.includes('--pill:')) throw Error('article.css has no shape scale yet: join the engine branch first');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('not found: ' + a); return s.slice(i + a.length, j); };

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

// The article itself, unchanged, with a way home on top and the install box below. Returns its picture for the front page.
const buildExample = async ({ folder, from, question, below, part = 'c0' }) => {
  const dir = path.join(here, folder), json = path.join(dir, 'index.json'), page = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(here, from), json);
  try { execFileSync('node', [path.join(scripts, 'article.mjs'), json, '--example'], { stdio: ['ignore', 'ignore', 'inherit'] }); } finally { fs.unlinkSync(json); }
  const made = read(page), svg = between(made, '<svg id="view"', '</svg>'), mapCss = between(made, '<style>', '</style>').slice(articleCss.length + drillCss.length).replace(css3d, ''), top = between(made, '<section id="top"', '</section>'), pan = (s) => '<div class="pan">' + between(s, '<div class="pan">', '</svg>') + '</svg></div>', section = made.slice(made.indexOf(`<section id="${part}"`));
  const { map } = JSON.parse(read(path.join(here, from))), form = map.form ?? 'flow', M = await ({ flow, turns, parts })[form](map), scene = sceneOf(map, M, form === 'parts' && parts(map, true), { room: [711, 800], px: 12.8 }); // the board at 1440 by 932: names 14 px, second lines 12.8
  fs.writeFileSync(page, dress(made, '../'));
  return { folder, question, below, part, mapCss, scene, words: between(section, '<div class="words">', '</div>'), still: pan(section).replace('id="fade"', 'id="fade-part"'),
    // a map too wide for a phone comes with its parts listed
    picture: `<div class="pic" id="pic-${folder}"><div class="canvas"><svg${svg.replace(' id="map"', '')}</svg></div><div class="story"><section${top.slice(0, top.indexOf('>'))}>${pan(top)}${top.match(/<ul class="route".*<\/ul>/s)?.[0] ?? ''}</section></div></div>`, css: `#pic-${folder}{${mapCss}}` };
};

const built = []; for (const e of EXAMPLES) if (fs.existsSync(path.join(here, e.from))) built.push(await buildExample(e)); const shown = built.filter((e) => !e.below), more = built.filter((e) => e.below), many = shown.length > 1, first = shown[0];
const choice = shown.map(({ folder: f }) => `.first:has(#q-${f}:checked){.pic:not(#pic-${f}){display:none}#pic-${f}{display:block}}`).join('');
const questions = shown.map((e, i) => `<div class="q${many ? '' : ' only'}">${many ? `<label class="pill"><input type="radio" name="q" id="q-${e.folder}"${i ? '' : ' checked'}>${e.question}</label>` : `<span class="pill">${e.question}</span>`}<a href="${e.folder}/" aria-label="Read this one: ${e.question}">Read this one</a></div>`).join('');
const FOLDERS = [['Claude Code', '.claude/skills/', '~/.claude/skills/', '<code>/blackbox-drill</code>'], ['Codex', '.agents/skills/', '~/.agents/skills/', '<code>$blackbox-drill</code>'], ['Antigravity', '.agents/skills/', '~/.gemini/config/skills/', 'say “blackbox drill”'], ['Cursor', '.agents/skills/', '~/.agents/skills/', 'say “blackbox drill”']];
const byHand = FOLDERS.map(([agent, project, everywhere, call]) => `<tr><th scope="row">${agent}</th><td data-label="One project"><code>${project}</code></td><td data-label="Everywhere"><code>${everywhere}</code></td><td data-label="Call it by name">${call}</td></tr>`).join('');

fs.writeFileSync(path.join(here, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Blackbox Drill: know how the thing your AI built works</title><meta name="description" content="AI builds faster than anyone can learn. This skill reads what your coding agent built, draws it, and explains every part.">${icon}<meta property="og:title" content="Your AI built it. Know how it works."><meta property="og:description" content="Blackbox Drill reads what your coding agent built, draws it, and explains every part."><meta property="og:image" content="${site}cover.png"><meta property="og:url" content="${site}"><meta name="twitter:card" content="summary_large_image"><script>/* the PDF article used to live here */if(/^#(c\\d+|end)$/.test(location.hash))location.replace('pdf/'+location.hash)</script><style>${articleCss}${css3d}${siteCss}${frontCss}${shown.map((e) => e.css).join('')}.part-map{${first.mapCss}.strip{fill:url(#fade-part)}}${many ? choice : ''}</style><main>
<div class="first"><div class="say"><p class="top"><b>Blackbox Drill</b><a href="${REPO}">GitHub</a></p>
<h1><span>Your AI built it.</span> <span>Know how it works.</span></h1>
<p class="lede">AI builds faster than anyone can learn. This skill reads what your coding agent built, draws it, and explains every part.</p>
${install('get')}
<fieldset class="ask"><legend>Bring an app, a repo or a link. For example:</legend>${questions}</fieldset></div>
<div class="board"><div class="switch"></div>${shown.map((e) => e.picture).join('')}</div></div>
<p class="why">Every app you build with AI runs on parts you never had to learn, and each new one adds more. Blackbox Drill turns them into things you know.</p>
<div class="scene"><figure class="ask-it"><div class="term"><i aria-hidden="true"></i><pre><span>$</span> npx skills add <b>unclejobs-ai/blackbox-drill</b>
<span>$</span> claude
<span>&gt;</span> An AI built this and I don’t know
  how it works. Blackbox.</pre></div><figcaption>Say it in your project, or with a link. It takes your agent several minutes, longer when there is something to run.${more.map((e) => ` It reads documents too: <a href="${e.folder}/">${e.question}</a>`).join('')}</figcaption></figure>
<figure class="get-it"><a href="container/"><picture><source media="(max-width:820px)" srcset="page-phone.webp" width="750" height="1908"><img src="page.webp" width="1440" height="932" loading="lazy" alt="The finished article: What your app’s container stands on, beside its five layers, each as thick as it is heavy."></picture></a><figcaption>You get one HTML file that works offline, and the same map to edit in draw.io.</figcaption></figure></div>
<div class="part"><div class="part-map">${first.still}</div><div class="words">${first.words}<p class="more"><a href="${first.folder}/#${first.part}">Read “${first.question}”</a></p></div></div>
<details class="hand"><summary>Install by hand</summary><p>Copy <a href="${REPO}/tree/main/skills/blackbox-drill">the skill’s folder</a> into the folder your agent reads. You need Node.js&nbsp;18 or&nbsp;later.</p><table><thead><tr><th scope="col">Agent</th><th scope="col">One project</th><th scope="col">Everywhere</th><th scope="col">Call it by name</th></tr></thead><tbody>${byHand}</tbody></table></details>
</main>${copyScript}<script>${code()}const scenes=${data(Object.fromEntries(shown.map((e) => [e.folder, e.scene])))};</script>${script('front.js')}</html>`);
console.log(shown.map((e) => e.folder + '/').join(' ') + ' and the front page');
