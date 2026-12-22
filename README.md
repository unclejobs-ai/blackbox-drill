<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.jpg">
    <img src="docs/cover-light.jpg" alt="Blackbox Drill. Your AI built it. It works. Can you explain it?">
  </picture>
</h1>

<p align="center">
  For builders: find out what you don't know about the thing in front of you.<br>
  <a href="#about">About</a> · <a href="#install">Install</a> · <a href="#how-it-goes">How it goes</a> · <a href="#what-you-keep">What you keep</a> · <a href="#development">Development</a>
</p>

## About

You shipped something an AI built. Or you are leaning on a repo, a product or an article that you only half understand. The trouble is not the part you know is fuzzy. It is the part you don't know is there.

Blackbox Drill is an agent skill that finds those parts and opens them with you. You say how you think the thing works. The agent reads the real thing, compares, and drills only what you left out, starting with whatever costs you most not to know.

<p align="center">
  <img src="docs/drill.gif" width="800" alt="A drill about a waitlist page. The builder can explain one of seven parts at the start. By the end all seven are open, and five problems have turned up.">
</p>

This builder asked an AI for a waitlist page and could explain it in one line: "people type their email, it gets saved in supabase, and I look at the list there." That covered one part of seven. By the end they knew which key must never go on the page, that a script could flood the list, and that nobody would tell them if signups stopped.

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then open your agent and name the thing:

```text
An AI built this for me. What am I not seeing? Do a blackbox drill.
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

1. **You go first.** Two or three sentences on how you think it works. Guesses are fine.
2. **It finds the dark.** The agent reads the real thing and splits it into 4 to 8 parts. What you explained is lit. The rest is dark, and you only see how many.
3. **It asks, worst first.** Each question puts you in a spot where not knowing costs something: "A stranger copies the key from your page. What can they do with your list?"
4. **"I don't know" is a fine answer.** The agent explains with your own code or the source's own words, runs a test when it can, and then tries you on a new situation.

| Bring | It digs for |
| --- | --- |
| Something an AI built for you | who can read your data, what fails without a word, what happens on the second run |
| A repo | the idea it is built on, what it leaves to you, where you would change it |
| A product | what it depends on, where the data and the money go, what is hard to copy |
| An article or a concept | the claim everything rests on, and where it stops being true for you |

It works in the language you write in.

## What you keep

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/example.html"><img src="docs/page.jpg" alt="The page: a black box with seven rooms, one known at the start and six opened in the drill, and below it what the builder said at the start next to what they say now"></a>
</p>

**[Open this page](https://unclejobs-ai.github.io/blackbox-drill/example.html)** and click a room. You see why the part matters, what you first thought, and the code or the passage behind it. Dark rooms stay sealed: the page does not contain them.

Each room has buttons for digging deeper. They copy a line to paste into the chat, and the agent turns it into the next question.

Everything is saved in `drills/<date>-<name>/`:

| File | What it's for |
| --- | --- |
| `board.html` | The page above. It is one file, works offline and fills in as you talk. It holds a few lines of your code, so look before you share it. |
| `REPORT.md` | Where you started and where you are now, what turned up and what to do about it, and how to ask an AI for the same thing next time. |
| `drill.json` | Your progress. Say "continue" another day to pick up at the first dark room. |

The drill shown here was a real run. An AI wrote the waitlist page from a one-paragraph request and nobody planted the problems. Another AI played the builder. The recording is cut: it skips the middle of the talk, the tool calls and some of the last message.

## Development

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated drills, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

The one-question-at-a-time method was inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from what you have and looks for what you are missing.
