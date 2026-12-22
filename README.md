# Blackbox Drill

**Your AI built it. It works. Can you explain it?**

An agent skill that takes the thing apart with you, one question at a time. Each part you can explain fills in a box. The empty boxes are what you don't understand yet.

![A board two answers in: two boxes filled, one marked with a question mark, two still empty](docs/board-halfway.png)

## Start

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Open your agent in the folder of the thing you built, and say:

> Take this apart with me. I have no idea how it works.

A drill takes 10 to 15 minutes. You need Node.js 18 or later.

## How it works

1. **It asks.** The agent reads your files, then asks what would happen in a real situation. You don't need to read code.
2. **You answer in your own words.** If you miss, you get a narrower question. If you miss again, it explains and you say it back.
3. **The box fills in.** You get the term an expert would use for what you just said.

For example, with a script that totals daily orders:

> **Agent:** Tomorrow the `shipping` column moves to the front of your orders file. What happens to your report?
>
> **You:** It would show the wrong numbers, since it reads by position.
>
> **Agent:** Not quite. Here's the line that does the math: `int(row["shipping"])`. What is it using to find the number?
>
> **You:** The column's name, not its position.
>
> **Agent:** That's **header-keyed parsing**. Moving a column changes nothing.

<sub>Shortened from a test drill in which a second AI played the learner. The boards come from the same drill.</sub>

## What you keep

![The finished board: all five questions answered, each box holding the expert term, the learner's words and the line of code](docs/board-done.png)

Each drill is saved in `drills/<date>-<name>/`:

| File | What it's for |
| --- | --- |
| `board.html` | The board. Keep it open and it fills in as you talk. |
| `REPORT.md` | Your words beside the expert terms, what you got wrong, and a better way to ask for the same thing next time. |
| `drill.json` | Your progress. Say "continue" another day to pick up where you stopped. |

It works on skills, hooks, scripts, web pages and flows, and it asks in the language you write in.

## More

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

<details>
<summary><b>Run the tests</b></summary>

<br>

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated boards, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

</details>

## Credit

Inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from something you already have.

[MIT](LICENSE)
