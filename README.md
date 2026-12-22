# Blackbox Drill

You asked an AI to build something. It works. You cannot say why.

Blackbox Drill is an agent skill that takes the thing apart with you, one part and one question at a time. You answer in your own words. Each answer fills in a box on a diagram and gives you the word an expert would use for what you just said. An empty box is a part you cannot explain yet.

![A board after two of five answers. The box being asked is blue, the rest are empty and unnamed.](docs/board-halfway.png)

## What a turn looks like

> **Agent:** Tomorrow your orders file arrives with the `shipping` column moved to the very front, its heading moved along with its numbers. What happens to your report?
>
> **You:** I'd guess the report would just show the wrong numbers now, since it's reading by column position.
>
> **Agent:** Not quite on this one, so the box stays open. Here's a piece of the line that does the math: `int(row["shipping"])`. What is it using to find the shipping number in each order?
>
> **You:** It's looking up the column by its name, "shipping", not by its position.
>
> **Agent:** **Header-keyed parsing**: your script finds each value by its column name in the first line, so moving a column along with its heading changes nothing.

A wrong answer gets a narrower question, not the solution. After a second miss the agent explains in three lines, shows you the real code, and asks you to say it back.

## What you keep

![The finished board](docs/board-done.png)

Everything lands in `drills/<date>-<name>/`:

- `board.html` fills in while you talk. Keep it open beside the chat.
- The chat shows the same board as a map, so it also works in a plain terminal:

  ```
  How my daily report works
  ━━━━━ ━━━━━ ───── ───── ─────  40%  2/5
  ╭─────────────────╮   ╭─────────────────╮   ╭─────────────────╮
  │ The command     │   │ Header-keyed    │   │ Deduplication   │
  │                 ├──►│ parsing         ├──►│                 │
  │ ○ start         │   │ ◩ missed once   │   │ ◩ missed once   │
  ╰─────────────────╯   ╰─────────────────╯   ╰─────────────────╯
                                                       ▼
  ╭╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╮   ╭╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╮   ┏━━━━━━━━━━━━━━━━━┓
  ╎                 ╎   ╎                 ╎   ┃                 ┃
  ╎                 ╎   ╎                 ╎   ┃        ?        ┃
  ╎                 ╎   ╎                 ╎   ┃                 ┃
  ╰╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╯   ╰╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╯   ┗━━━━━━━━━━━━━━━━━┛
  ```

  `■` right the first time, `◩` missed once, the thick box is being asked, dashed boxes are still empty.
- `REPORT.md` has the board, your words next to the expert terms, what you got wrong and what is really true, and a better way to ask for the same thing next time. It also lists every claim the agent made, marked true, false or not checked.
- `drill.json` is the whole state. Say "continue" another day and the drill picks up at the first empty box.

The example above came from a test in which a second AI played the learner.

## Install

You need Node.js 18 or later. `rsvg-convert` is optional: without it the report uses the SVG instead of a PNG.

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Or copy `skills/blackbox-drill` into the folder your agent reads:

| Agent | In one project | Everywhere | Call it by name |
| --- | --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | `/blackbox-drill` |
| Codex | `.agents/skills/` | `~/.agents/skills/` | `$blackbox-drill` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` | say "blackbox drill" |
| Cursor | `.agents/skills/` | `~/.agents/skills/` | say "blackbox drill" |

In Antigravity, copy the folder instead of linking it. Its commands cannot follow a link out of the workspace, and the agent then has to make its own copy of the script first.

In Codex, the workspace has to be writable, since every answer is saved to a file.

Then, in the folder of the thing you built:

> Take this apart with me. I have no idea how it works.

It works on skills, hooks, web pages, scripts and flows, and on a topic with no files if you call it by name. It answers in the language you write in. The headings on the board and in the report stay in English.

## Tests

`node tests/stress.mjs 1000` throws 1,000 drills at the drawing script: plain ones, emoji, right-to-left text, hostile markup, and 38 kinds of broken file. It needs `rsvg-convert` and `xmllint`. On macOS each run is boxed in with `sandbox-exec`.

## Credit

The one-question-at-a-time method was inspired by [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor) from Jane Street. Socratic-tutor teaches a topic and scores you. Blackbox Drill starts from a thing you already have and leaves you a diagram and a report.

MIT
