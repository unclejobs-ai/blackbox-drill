<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.jpg">
    <img src="docs/cover-light.jpg" alt="Blackbox Drill. Your AI built it. It works. Can you explain it?">
  </picture>
</h1>

<p align="center">
  An agent skill that takes it apart with you, one question at a time.<br>
  <a href="#about">About</a> · <a href="#install">Install</a> · <a href="#how-it-goes">How it goes</a> · <a href="#dig-in">Dig in</a> · <a href="#what-you-keep">What you keep</a> · <a href="#development">Development</a>
</p>

## About

You made something with AI: a skill, a hook, a script, a web page. It works, and you can't say why.

Blackbox Drill takes it apart with you. The agent reads the files and asks what would happen in a real situation. You answer in your own words, in your own language. Each answer gives you the term an expert would use, and one more part of the thing makes sense.

<p align="center">
  <img src="docs/drill.gif" width="800" alt="A drill in the terminal about a script that totals daily orders. The person gets the first question wrong, then right, and by the fourth answer works out that the script leaves items out of the total.">
</p>

Four answers in, this one turned up a bug: when an order has two items, the script counts only the first. Nobody had asked for a bug hunt. The question was just "what goes into the day's total?"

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

## How it goes

- **One question at a time**, about something you can picture. You never have to read code to answer.
- **A wrong answer gets a narrower question**, not the solution. If you miss again, the agent explains it in three lines and you say it back.
- **Claims get tested.** When the agent can run your script to check an answer, it does.
- **Stop whenever you like.** Say "continue" another day and it picks up at the next part.

## Dig in

Each drill leaves you a page that looks like a terminal and works like one: arrow keys to move, or click. Open a part to see what you first thought, what you said in the end, and the lines of code it is about.

<p align="center">
  <a href="https://htmlpreview.github.io/?https://github.com/unclejobs-ai/blackbox-drill/blob/main/docs/example.html"><img src="docs/page.jpg" alt="The page for one part, header parsing: the first guess, the corrected answer, the code with one line highlighted, and three buttons for digging deeper"></a>
</p>

**[Try the page from this drill](https://htmlpreview.github.io/?https://github.com/unclejobs-ai/blackbox-drill/blob/main/docs/example.html)**

Want more? Press "what breaks without it?" and paste the line it copies into the chat. You guess first, then the agent tests it on a copy of your script. Parts you haven't reached stay sealed: the page doesn't contain them.

## What you keep

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/board-done-dark.png">
  <img src="docs/board-done-light.png" alt="The finished board: each box holds the expert term, the answer in plain words and the line of code">
</picture>

Each drill is saved in `drills/<date>-<name>/`:

| File | What it's for |
| --- | --- |
| `board.html` | The page above. Keep it open and it fills in as you talk. It is one file and works offline. It includes a few lines of your code, so look before you share it. |
| `REPORT.md` | Your words beside the expert terms, what you got wrong, and a better way to ask for the same thing next time. |
| `drill.json` | Your progress. Say "continue" another day to pick up where you stopped. |

The drill shown here was a real run on a small sample script, with an AI playing the learner. The recording covers the first four answers, word for word, without the file link and the tool calls.

## Development

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated boards, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

The method was inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from something you already have.
