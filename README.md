# Blackbox Drill

**Your AI built it. Know how it works.**

AI builds faster than anyone can learn. Every app you ship with it runs on parts you never had to learn, and each new one adds more. This skill reads what your coding agent built, draws it, and explains every part.

<a href="https://unclejobs-ai.github.io/blackbox-drill/container/"><img src="docs/container/map-3d.svg" width="100%" alt="Five layers standing on each other, each as thick as it is heavy: Debian at the bottom, a user called node, Node.js as the thickest, Yarn, and a thin start script on top."></a>

That is what one line, `FROM node:22-slim`, puts under your app. More examples, each made with the skill:

- [How does my site know it’s me?](https://unclejobs-ai.github.io/blackbox-drill/login/)
- [What is under my app in its container?](https://unclejobs-ai.github.io/blackbox-drill/container/)
- [What did my agent read before I typed a word?](https://unclejobs-ai.github.io/blackbox-drill/context/)
- [How does my PDF app find the answer?](https://unclejobs-ai.github.io/blackbox-drill/pdf/)
- [Can I sell an app built on this code?](https://unclejobs-ai.github.io/blackbox-drill/licence/)

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then tell your agent what you don't understand. A project, a tool, or just a link:

```text
An AI built this and I don't know how it works. Blackbox.
```

You need Node.js 18 or later. An article takes the agent several minutes, longer when there is something to run.

<details>
<summary><b>Install by hand</b> (Claude Code, Codex, Antigravity, Cursor)</summary>

<br>

Copy `skills/blackbox-drill` into your agent's skills folder:

| Agent | One project | Everywhere | Call it by name |
| --- | --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | `/blackbox-drill` |
| Codex | `.agents/skills/` | `~/.agents/skills/` | `$blackbox-drill` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` | say "blackbox drill" |
| Cursor | `.agents/skills/` | `~/.agents/skills/` | say "blackbox drill" |

- **Codex:** the workspace must be writable, because the article is saved as a file.
- **Antigravity:** copy the folder instead of linking it. Its commands can't follow a link out of the workspace.

</details>

## What you get

You ship with AI, and it works. Under it sit a framework, a protocol, a model server, a dozen words you nod at. Addy Osmani calls the gap [comprehension debt](https://addyosmani.com/blog/comprehension-debt/): how much exists in your system, minus how much of it anyone understands.

The article closes it with one map and a short walk through it:

- **The whole thing on one map.** Real parts, real names, and what travels between them. Numbered steps say where to begin.
- **One part at a time.** As you scroll, the map moves to the part you are reading about and the rest fades. On a phone, Play walks you through it.
- **Down to the real line.** Press a part and go into it: what is inside, which file, the lines that decide with one real input and output, and the reason it works. Esc brings you back up. What you opened keeps its colour, the rest turns dark: that is your gap. Where the page ends, “Drill here” copies one sentence for your agent, and it adds the next depth.
- **A few plain words** for each: what it does here, and what to check or watch out for. Then a link to the official page.
- **The same map as files:** `map.drawio` to change, and `map.svg` and `map-3d.svg` to paste into your docs.

<a href="https://unclejobs-ai.github.io/blackbox-drill/pdf/#c3"><img src="docs/screen.png" width="100%" alt="The screen about RAG: the map has moved to the prompt, the search and the model, and the rest has faded."></a>

It is one HTML file at `blackbox/<name>/article.html` that works offline, with the map files beside it. It can name files and values from your project, so look before you share it. What you opened and settled stays in your browser.

| Bring | Read about |
| --- | --- |
| Something an AI built for you | what draws it, what carries your data, what runs the model |
| A skill, a hook or an MCP server | what makes it start, what the model does and what the code around it does |
| A repo, a tool or a product | the idea it is built on, and what it could not exist without |
| An article or a concept | the ideas it rests on, and the terms it uses without explaining |

It writes in English unless you ask for another language.

## How it stays honest

The agent reads the code and docs first, and runs the thing when that is safe. It may only use what it saw. Every article ends by saying what was read and run, and what could not be checked. It is still written by a model, so follow the link before you rely on a number.

## Development

```sh
node tests/article.mjs
```

It checks that sound articles render, that broken ones are refused with a reason, that a drilled line is the line in the code, and that hostile text stays text. `node docs/build.mjs` rebuilds the front page and every example. To add one, put its `article.json` where the list at the top of that file says.

## Thanks

The map is laid out by [ELK](https://github.com/kieler/elkjs) (EPL-2.0), which ships unchanged in `scripts/vendor/`.
