// node docs/build.mjs: every example whose article.json exists becomes <folder>/index.html, and the front page shows its picture
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
// The one list. To add an example, put its article.json where `from` says and run this file.
const EXAMPLES = [
  { folder: 'login', from: 'examples/login/article.json', question: 'How does my site know it’s me?' },
  { folder: 'context', from: 'examples/context/article.json', question: 'What did my agent read before I typed a word?' },
  { folder: 'pdf', from: 'article.json', question: 'How does my PDF app find the answer?' },
  { folder: 'licence', from: 'examples/licence/article.json', question: 'Can I sell an app built on this code?' },
];
const REPO = 'https://github.com/unclejobs-ai/blackbox-drill', here = import.meta.dirname, scripts = path.join(here, '../skills/blackbox-drill/scripts'), read = (f) => fs.readFileSync(f, 'utf8');
const articleCss = read(path.join(scripts, 'article.css')), siteCss = read(path.join(here, 'site.css')), frontCss = read(path.join(here, 'front.css'));
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('not found: ' + a); return s.slice(i + a.length, j); };

const install = (id) => `<div class="cmd"${id ? ` id="${id}"` : ''}><code>npx skills add <span>unclejobs-ai/blackbox-drill</span></code><button type="button" aria-live="polite" hidden>Copy</button></div>`;
const copyScript = `<script>document.querySelectorAll('.cmd button').forEach(b=>{b.hidden=false;b.onclick=async()=>{const c=b.previousSibling;try{await navigator.clipboard.writeText(c.textContent);b.textContent='Copied'}catch{getSelection().selectAllChildren(c);b.textContent='Selected'}setTimeout(()=>b.textContent='Copy',1800)}})</script>`;

// On a phone the picture is below the questions: pressing one brings it into view.
const followScript = `<script>document.querySelector('.ask').onchange=()=>{if(matchMedia('(max-width:820px)').matches)document.querySelector('.board').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}</script>`;

// The article itself, unchanged, with a way home on top and the install box below. Returns its picture for the front page.
const buildExample = ({ folder, from, question }) => {
  const dir = path.join(here, folder), json = path.join(dir, 'index.json'), page = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(here, from), json);
  try { execFileSync('node', [path.join(scripts, 'article.mjs'), json], { stdio: ['ignore', 'ignore', 'inherit'] }); } finally { fs.unlinkSync(json); }
  const made = read(page), svg = between(made, '<svg id="view"', '</svg>'), mapCss = between(made, '<style>', '</style>').slice(articleCss.length), [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(' ');
  let s = swap(made, '</style>', siteCss + '</style>');
  s = swap(s, '<main>', '<p class="top"><a class="home" href="../">Blackbox Drill</a><a href="#get">Get the skill</a></p><main>');
  s = swap(s, '</main>', `</main><div class="get" id="get"><h2>Now map yours.</h2><p>Blackbox Drill is a skill for your AI agent. It reads what your AI built, a tool or a link, and makes an article and a map like this.</p>${install()}<p>Then say: “An AI built this and I don’t know how it works. Blackbox.” <a href="${REPO}">Blackbox Drill on GitHub</a></p></div>${copyScript}`);
  fs.writeFileSync(page, s);
  return { folder, question, picture: `<svg class="pic" id="pic-${folder}"${svg.replace(' id="map"', '')}</svg>`, css: `#pic-${folder}{max-width:${w * 1.35}px;max-height:${h * 1.35}px;${mapCss}}` }; // 1.35: the article's camera stops there too
};

const shown = EXAMPLES.filter((e) => fs.existsSync(path.join(here, e.from))).map(buildExample), many = shown.length > 1;
const choice = shown.map(({ folder: f }) => `.first:has(#q-${f}:checked){.pic:not(#pic-${f}),.read a:not(#read-${f}){display:none}#pic-${f}{display:block}#read-${f}{display:inline-block}}`).join('');
const questions = shown.map((e, i) => (many ? `<label class="q"><input type="radio" name="q" id="q-${e.folder}"${i ? '' : ' checked'}><span>${e.question}</span></label>` : `<p class="q"><span>${e.question}</span></p>`)).join('');
const reads = shown.map((e) => `<a id="read-${e.folder}" href="${e.folder}/" aria-label="Read this one: ${e.question}">Read this one</a>`).join('');
const FOLDERS = [['Claude Code', '.claude/skills/', '~/.claude/skills/', '<code>/blackbox-drill</code>'], ['Codex', '.agents/skills/', '~/.agents/skills/', '<code>$blackbox-drill</code>'], ['Antigravity', '.agents/skills/', '~/.gemini/config/skills/', 'say “blackbox drill”'], ['Cursor', '.agents/skills/', '~/.agents/skills/', 'say “blackbox drill”']];
const byHand = FOLDERS.map(([agent, project, everywhere, call]) => `<tr><th scope="row">${agent}</th><td data-label="One project"><code>${project}</code></td><td data-label="Everywhere"><code>${everywhere}</code></td><td data-label="Call it by name">${call}</td></tr>`).join('');

fs.writeFileSync(path.join(here, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Blackbox Drill: know how the thing your AI built works</title><meta name="description" content="AI builds faster than anyone can learn. This skill reads what your coding agent built, draws it, and explains every part."><script>/* the PDF article used to live here */if(/^#(c\\d+|end)$/.test(location.hash))location.replace('pdf/'+location.hash)</script><style>${articleCss}${siteCss}${frontCss}${shown.map((e) => e.css).join('')}${many ? choice : ''}</style><main>
<div class="first"><div class="say"><p class="top"><b>Blackbox Drill</b><a href="${REPO}">GitHub</a></p>
<h1><span>Your AI built it.</span> <span>Know how it works.</span></h1>
<p class="lede">AI builds faster than anyone can learn. This skill reads what your coding agent built, draws it, and explains every part.</p>
${install('get')}
<fieldset class="ask"><legend>Bring an app, a repo or a link. For example:</legend>${questions}<p class="read">${reads}</p></fieldset></div>
<div class="board">${shown.map((e) => e.picture).join('')}</div></div>
<div class="row"><h2>Why it exists</h2><p>Every app you build with AI runs on parts you never had to learn, and each new one adds more. Blackbox Drill turns them back into things you know.</p></div>
<div class="row"><h2>What you get</h2><dl><dt>The whole thing on one map</dt><dd>Real parts, real names, and what travels between them.</dd><dt>Each part in a few plain words</dt><dd>What it does here, what to check, and a link to the official page.</dd><dt>A page that is yours</dt><dd>One HTML file that works offline, and the same map to change in draw.io.</dd></dl></div>
<div class="row"><h2>How you ask</h2><div><p class="prompt">“An AI built this and I don’t know how it works. Blackbox.”</p><p>Say it in your project, or with a link. Your agent needs several minutes, longer when there is something to run.</p></div></div>
<div class="row hand"><h2>Install by hand</h2><div><p>Copy <a href="${REPO}/tree/main/skills/blackbox-drill">the skill’s folder</a> into the one your agent reads. You need Node.js&nbsp;18 or&nbsp;later.</p><table><thead><tr><th scope="col">Agent</th><th scope="col">One project</th><th scope="col">Everywhere</th><th scope="col">Call it by name</th></tr></thead><tbody>${byHand}</tbody></table></div></div>
</main>${copyScript}${many ? followScript : ''}</html>`);
console.log(shown.map((e) => e.folder + '/').join(' ') + ' and the front page');
