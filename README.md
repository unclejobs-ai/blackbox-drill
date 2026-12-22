<h1 align="center">
  <img src="docs/logo.svg" width="128" alt=""><br>
  Blackbox Drill
</h1>

<p align="center">
  Your AI built it. It works. Can you explain it?<br>
  An agent skill that takes it apart with you, one question at a time.<br>
  <a href="#about">About</a> · <a href="#install">Install</a> · <a href="#a-turn">Example</a> · <a href="#what-you-keep">What you keep</a> · <a href="#development">Development</a>
</p>

## About

Blackbox Drill is for the things you made with AI and can't explain: skills, hooks, scripts, web pages, flows.

The agent reads the files and asks what would happen in a real situation. You answer in your own words, in your own language. Each part you can explain fills in a box and gets the name an expert would use. The empty boxes are what you don't understand yet.

<p align="center">
  <img src="docs/drill.gif" width="720" alt="A drill in the terminal: with each answer a part gets its expert term and your words, and a small train moves along the progress bar">
</p>

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then open your agent in the folder of the thing you built, and say:

```text
Take this apart with me. I have no idea how it works.
```

A drill takes 10 to 15 minutes. You need Node.js 18 or later.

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

## A turn

This one is about a script that totals daily orders.

> **Agent:** Tomorrow the `shipping` column moves to the front of your orders file. What happens to your report?
>
> **You:** It would show the wrong numbers, since it reads by position.
>
> **Agent:** Not quite. Here's the line that does the math: `int(row["shipping"])`. What is it using to find the number?
>
> **You:** The column's name, not its position.
>
> **Agent:** That's **header-keyed parsing**. Moving a column changes nothing.

After each answer the map prints again, right in the chat:

```text
How my daily report works
-[##>─────────────────────   20%  1/5

○  The command            Running daily_report.py on an orders
│                         file
│  ↓ opens
◐  Header-keyed parsing   “It's looking up the column by its
┆                         name, "shipping", not by its
┆                         position”
┆
▶  ?
·
·
·

   ● first try   ◐ missed once
```

The train is one of twelve progress bars. The title of the drill picks which one you get.

<p align="center">
  <img src="docs/bars.gif" width="600" alt="The twelve progress bars running side by side: smooth, train, fade, water, bricks, snake, domino, zip, mower, lights, fuse and typing">
</p>

If you miss, you get a narrower question, not the answer. If you miss again, the agent explains and you say it back.

## What you keep

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/board-done-dark.png">
  <img src="docs/board-done-light.png" alt="The finished board: each box holds the expert term, the answer in plain words and the line of code">
</picture>

Each drill is saved in `drills/<date>-<name>/`:

| File | What it's for |
| --- | --- |
| `board.html` | The board. Keep it open and it fills in as you talk. |
| `REPORT.md` | Your words beside the expert terms, what you got wrong, and a better way to ask for the same thing next time. |
| `drill.json` | Your progress. Say "continue" another day to pick up where you stopped. |

The example is shortened from a test drill in which a second AI played the learner. The recordings add color and motion; in the chat the map is plain text.

## Development

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated boards, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

The progress bars were inspired by [benji's CLI bars](https://x.com/benjix/status/2135142192515850297). The method was inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from something you already have.
