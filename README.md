<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.jpg">
    <img src="docs/cover-light.jpg" alt="Blackbox Drill. Your AI built it. It works. Can you explain it?">
  </picture>
</h1>

<p align="center">
  Take apart what your AI built, and learn what it is made of.<br>
  <a href="https://unclejobs-ai.github.io/blackbox-drill/"><b>See an example</b></a> · <a href="#install">Install</a> · <a href="#how-it-goes">How it goes</a> · <a href="#what-you-keep">What you keep</a>
</p>

## About

You ship with AI, and it works. Under it sit a framework, a protocol, a model server, a skill, a dozen words you nod at. Each one you can't explain is a black box. Addy Osmani calls the pile [comprehension debt](https://addyosmani.com/blog/comprehension-debt/): the gap between how much exists in your system and how much of it anyone understands. No dashboard shows it.

Blackbox Drill is an agent skill that shows it to you and helps you pay it off. It starts from the finished thing, works backwards through how it was made, and opens the black boxes with you one at a time.

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/drill-dark.gif"><img src="docs/drill.gif" width="860" alt="A drawing of how the app works, with eight parts blacked out. One after another turns into a real picture: the question, the owner's guess and its real name appear beside it."></picture></a>
</p>

This is a real app. An AI built it from one paragraph: drop in PDFs, chat with them, see the page each answer came from. It is made of eight parts. [Open it](https://unclejobs-ai.github.io/blackbox-drill/) to read what was asked about each one and what the owner said.

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then open your agent in the project and say:

```text
An AI built this for me and I don't know how it works. Blackbox drill.
```

A drill takes about 15 short answers. Stop whenever you like and say "continue" another day. You need Node.js 18 or later.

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

- **Codex:** the workspace must be writable, because every answer is saved to a file.
- **Antigravity:** copy the folder instead of linking it. Its commands can't follow a link out of the workspace.
- **Optional:** with `rsvg-convert` installed, you also get the board as a PNG.

</details>

## How it goes

1. **It takes the thing apart.** The agent reads the real code and follows one thing you can see, all the way down. It picks 5 to 8 layers: frameworks, libraries, protocols, models, skills, functions, terms. Each one starts black and says only what you see it do: "Answers without the internet".
2. **It draws your thing.** The picture is made for this one thing, so no two look alike: a fake mailer plugged in where the real one was, a funnel that keeps ten passages out of 500 pages. The parts you can't explain are blacked out.
3. **You guess first.** Every question starts from something you have seen it do. Not "What is Ollama?" but "The app says nothing leaves your Mac. So who is doing the answering?"
4. **The box opens.** You get its real name, Ollama, and see what it is, what it does in your thing, what you would lose without it, and the line of code where it shows.
5. **You say it back.** At the end, what you said at the start is written again in exact words, ready to paste into your next prompt.

Some boxes have more inside. Here the AI model does one of four jobs, and the app's own code does the rest:

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/inside-dark.jpg"><img src="docs/inside.jpg" width="860" alt="Inside RAG: a clipboard with numbered passages and the rule to use only these. Beside it, the four steps: Gather, Number, Set rules, and Write, which the AI model does."></picture>
</p>

It works on more than apps:

| Bring | It takes apart |
| --- | --- |
| Something an AI built for you | what draws it, what carries your data, what runs the model, what lets agents in |
| A skill, a hook or an MCP server | what makes it start, what the model does and what the code around it does |
| A repo or a product | the idea it is built on, and the pieces it could not exist without |
| An article or a concept | the ideas it rests on, and the terms it uses without explaining |

It asks in the language you write in. The page's own labels are in English or Korean.

## What you keep

The builder of the app above started here:

> It works and I have no idea how.

Fifteen answers later:

> An AI built this Next.js app for me. I drop in PDFs that get chunked page by page, ask questions that are answered with RAG, using hybrid search and a model running on Ollama, and citation mapping and PDF.js show me the page the answer came from. It works, and coding agents can search the same PDFs through MCP.

Everything is saved in your project:

| File | What it's for |
| --- | --- |
| `drills/LEARNED.md` | Every name you can explain, from every drill, and the ones still black. Point your agent at it, and it stops explaining what you know and starts explaining what you don't. |
| `drills/<date>-<name>/board.html` | The page. One file, works offline. It holds a few lines of your code, so look before you share it. |
| `drills/<date>-<name>/REPORT.md` | The same as text, with every guess you made on the way. |
| `drills/<date>-<name>/drill.json` | Your progress. |

The questions happen in the chat. The agent checks each answer against your code, asks again when it is only a name or a repeat of the question, and saves what holds. The page shows how far you are.

The example is a replay, not a live drill. The app and the code lines are real. The chat is shortened and rearranged from a real run in which another AI played the owner: in three of the eight parts the answer was first given to a different question.

## Development

```sh
node tests/stress.mjs 1000
node tests/scene.mjs
```

The first draws 1,000 generated drills, including broken and hostile input. The second checks that a drawing is used when it is sound and refused when it is not. It needs `rsvg-convert` and `xmllint`.

## Thanks

- Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), for asking one question at a time and judging the answers strictly.
- Lauren Tan's `reframe`, for saying it again in the expert's words.
- Antigravity's `/learn`, for keeping what was learned in a file the agent reads.
