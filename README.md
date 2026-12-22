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

Blackbox Drill is an agent skill that traces it back from your own words. You say how you think the thing works. The agent reads the real thing, and finds the questions hiding behind what you said:

| You said | Behind it |
| --- | --- |
| "people type their email" | Is each address really that person's? Can one person fill your list with junk? |
| "it gets saved in supabase" | Does the form still save after a quiet week? How would you hear that signups are failing? |
| "I look at the list there" | Who else can open the list? |
| "I'll put it on Vercel" | Does Vercel's free plan allow this page? |
| *nothing about it* | What must you tell people who sign up? |

Those are the black boxes. It opens them with you, one question at a time, until you can answer them yourself.

<p align="center">
  <img src="docs/drill.gif" width="800" alt="A drill about a waitlist page. The builder says how it works in one sentence, and the agent finds seven questions behind it and asks them one at a time. At the end the builder can answer all seven.">
</p>

This is a real drill about a waitlist page an AI wrote. That was all the builder could say about it, and it answered none of the seven questions. Fourteen short answers later they could answer them all, and knew what to fix before posting the page.

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then open your agent and name the thing:

```text
An AI built this for me. What am I not seeing? Do a blackbox drill.
```

A drill takes about 15 short answers, and you can stop at any point and continue another day. You need Node.js 18 or later.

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
2. **It works backwards.** The agent reads the real thing and what it depends on: the plan it runs on, the terms, the docs. Then it takes your sentence apart and asks what each piece needs to be true. Where the real answer would surprise you, there is a black box. You only see how many there are.
3. **It asks, worst first.** "You said it gets saved. Two quiet weeks later someone types their email. What happens?" A question lights up when you can say what happens and why, not when you name the part.
4. **"I don't know" is a fine answer.** That is the blank you came for. The agent explains with your own code or the source's own words, and then tries you on a new situation.

| Bring | It digs for |
| --- | --- |
| Something an AI built for you | who can read your data, what fails without a word, what happens on the second run |
| A repo | the idea it is built on, what it leaves to you, where you would change it |
| A product | what it depends on, where the data and the money go, what is hard to copy |
| An article or a concept | the claim everything rests on, and where it stops being true for you |

It works in the language you write in.

## What you keep

**What you learned**, in lines you can use on the next thing you build. These are from the drill above:

> - Anything in a web page is public, so the database itself has to do the refusing.
> - Ask what a free plan switches off when nobody is looking.
> - When something fails, ask who gets told. A message to the visitor does not tell you.

Every drill adds to `drills/LEARNED.md`. The next one starts with a question from it, and skips what you already learned.

**How you got there**, from what you said at the start to where each light came on:

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/example.html#s1"><img src="docs/way.jpg" alt="A tree that starts at the builder's own sentence. Each branch is a chain of questions and answers, some short, some wrong, ending in a question the builder can now answer."></a>
</p>

**The page**, with your words and what was behind them, what to fix, and what is still open. [Open this one](https://unclejobs-ai.github.io/blackbox-drill/example.html) and click a question:

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/example.html"><img src="docs/page.jpg" alt="The page: what the thing is, a picture of it, how the builder said it works, and under each piece of that sentence the questions that were hiding behind it, now answered"></a>
</p>

| File | What it's for |
| --- | --- |
| `drills/LEARNED.md` | Every lesson from every drill, newest first, with a question to ask yourself again. |
| `drills/<date>-<name>/board.html` | The page above. It is one file, works offline and fills in as you talk. Questions you have not reached stay hidden. It holds a few lines of your code, so look before you share it. |
| `drills/<date>-<name>/REPORT.md` | The same as text, with how to ask an AI for the same thing next time, and which facts were checked. |
| `drills/<date>-<name>/drill.json` | Your progress. Say "continue" to pick up at the first dark question. |

The drill shown here was a real run on a page an AI wrote from a one-paragraph request. Nobody planted the problems. Another AI played the builder. The recording is cut: it skips the middle of the talk, the tool calls and part of the last message.

A lit box means you can answer those questions. It does not mean the thing is safe, so every drill ends with what nobody has checked yet.

## Development

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated drills, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

The one-question-at-a-time method was inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from what you have and looks for what you are missing.
