# Blackbox Drill

**Your AI built it. Know how it works.**

An agent skill that reads the real thing and writes you an article about it. When you finish reading, nothing in it is a black box.

<a href="https://unclejobs-ai.github.io/blackbox-drill/"><img src="docs/cover.jpg" width="100%" alt="How your PDF app finds the answer. A question goes into a black box, and an answer with a page number comes out."></a>

[Open this example](https://unclejobs-ai.github.io/blackbox-drill/). It explains an app that an AI built from one paragraph.

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then tell your agent what you don't understand. A project, a tool, or just a link:

```text
An AI built this and I don't know how it works. Blackbox.
```

You need Node.js 18 or later. An article takes the agent a while, because it reads, runs and draws. Pictures use your agent's image quota, about one per idea.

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

The article closes it, one idea per screen:

- **A picture** of what happens, as a thing you could hold. No flowcharts.
- **Its real name**, so you can search for it and use it in a prompt.
- **A few plain words**: what it does here, and what to check or watch out for.
- **A link** to the official page.

<a href="https://unclejobs-ai.github.io/blackbox-drill/#c3"><img src="docs/screen.jpg" width="100%" alt="The screen about RAG: four numbered pages and the question, clipped together in front of the box."></a>

At the end the box is open, with one short text that uses every name. By then you can read it.

It is one HTML file at `blackbox/<name>/article.html` that works offline. It can hold lines of your code, so look before you share it.

The pictures need an agent that can make images, such as Antigravity or Codex. Without one, the article shows the real lines of code instead.

| Bring | Read about |
| --- | --- |
| Something an AI built for you | what draws it, what carries your data, what runs the model |
| A skill, a hook or an MCP server | what makes it start, what the model does and what the code around it does |
| A repo, a tool or a product | the idea it is built on, and what it could not exist without |
| An article or a concept | the ideas it rests on, and the terms it uses without explaining |

It writes in the language you write in.

## How it stays honest

The agent reads the code and docs first, and runs the thing when that is safe. It may only use what it saw. Every article ends by saying what was read and run, and what could not be checked. It is still written by a model, so follow the link before you rely on a number. The pictures are AI-made too.

## Development

```sh
node tests/article.mjs
```

It checks that sound articles render, that broken ones are refused with a reason, and that hostile text stays text. `node docs/build.mjs` rebuilds the example page.
