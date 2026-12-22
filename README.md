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

Blackbox Drill is an agent skill that finds those parts and traces them with you. You say how you think the thing works. The agent reads the real thing and the plans, terms and docs it depends on. Then it follows your own words down, one question at a time, to where your understanding runs out. What you learn there is written down and comes back in your next drill.

<p align="center">
  <img src="docs/drill.gif" width="800" alt="A drill about a waitlist page. A short answer does not light a room, so the agent asks what is underneath it. At the end all seven rooms are lit, and in a new session about another page the agent first asks about what was learned here.">
</p>

This builder asked an AI for a waitlist page and could explain it in one line: "people type their email, it gets saved in supabase, and I look at the list there." That explained none of the seven parts that mattered. By the end they knew why the database has to do the refusing, that a quiet week can switch the free database off, and that the free hosting plan does not allow a page that makes money.

## Install

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Then open your agent and name the thing:

```text
An AI built this for me. What am I not seeing? Do a blackbox drill.
```

A drill takes about 20 answers, and you can stop at any point and continue another day. You need Node.js 18 or later.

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
2. **It finds the dark.** The agent reads the real thing, then looks outside it: what the free plan pauses, what the terms forbid, what your users have to be told. It picks 5 to 8 parts, by what it costs you not to know. You only see how many are dark.
3. **It traces your answer back.** "It gets saved." By what? "By the page." What lets a page write to your database? A room lights up when you can say why, not when you repeat the question or name the part.
4. **"I don't know" is a fine answer.** That is the blank you came for. The agent explains with your own code or the source's own words, and then tries you on a new situation.

| Bring | It digs for |
| --- | --- |
| Something an AI built for you | who can read your data, what fails without a word, what happens on the second run |
| A repo | the idea it is built on, what it leaves to you, where you would change it |
| A product | what it depends on, where the data and the money go, what is hard to copy |
| An article or a concept | the claim everything rests on, and where it stops being true for you |

It works in the language you write in.

## What you keep

**What you learned**, in lines you can use on the next thing you build. This is from the drill above:

> - **Row Level Security**: With a public key, the database has to do the refusing. Check what a stranger may read, add, change and delete.
> - **Double opt-in**: A typed address proves nothing about who typed it.
> - **Project pausing**: Ask what your free plan does when nobody visits, and who tells you.

Every drill adds to `drills/LEARNED.md`. The next one starts with a question from it, and skips what you already learned.

**The way down**, from what you said at the start to where each light came on:

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/example.html#s1"><img src="docs/way.jpg" alt="A tree that starts at the builder's own sentence. Each branch is a chain of questions and answers, some short, some wrong, ending in a lit room."></a>
</p>

**The page**, with what turned up, what is still open and every room to click into. [Open this one](https://unclejobs-ai.github.io/blackbox-drill/example.html):

<p align="center">
  <a href="https://unclejobs-ai.github.io/blackbox-drill/example.html"><img src="docs/page.jpg" alt="The page: what the builder said at the start next to what they say now, a black box with seven lit rooms, and the list of what they learned"></a>
</p>

| File | What it's for |
| --- | --- |
| `drills/LEARNED.md` | Every lesson from every drill, newest first, with a question to ask yourself again. |
| `drills/<date>-<name>/board.html` | The page above. It is one file, works offline and fills in as you talk. Dark rooms stay sealed. It holds a few lines of your code, so look before you share it. |
| `drills/<date>-<name>/REPORT.md` | The same as text, with how to ask an AI for the same thing next time, and which facts were checked. |
| `drills/<date>-<name>/drill.json` | Your progress. Say "continue" to pick up at the first dark room. |

The drill shown here was a real run on a page an AI wrote from a one-paragraph request. Nobody planted the problems. Another AI played the builder. The recording is cut: it skips the middle of the talk, the tool calls and part of the last message.

A lit box means you can explain those parts. It does not mean the thing is safe, so every drill ends with what nobody has checked yet.

## Development

```sh
node tests/stress.mjs 1000
```

This draws 1,000 generated drills, including broken and hostile input. It needs `rsvg-convert` and `xmllint`.

The one-question-at-a-time method was inspired by Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor), which teaches a topic. Blackbox Drill starts from what you have and looks for what you are missing.
