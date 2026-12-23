---
name: blackbox-drill
description: "Write a clear, good-looking article that explains how a thing works, so that nothing in it is a black box for the user any more. One coloured panel per idea: its real name, plain words, the real thing shown, and links to the official page and the exact code. For people who ship with AI and end up with tools, libraries, protocols, models, skills and terms they cannot explain. Works on something AI built for them, a repo, a tool, a product, an article or a concept. Use whenever they say they do not know how something works, that an AI made it, ask what it is made of, send a link they do not understand, or say blackbox. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later.
---

# Blackbox Drill

The user ships things with AI. Every one of them stands on parts they did not choose and cannot explain. Drill into the thing and write them an article. When they finish reading, they know every name in it, can use it in a prompt, and know where to read more.

They want to know. Never ask them to guess, never test them, never hide a name to reveal it later. If you cannot tell which thing they mean, ask that one question. Otherwise start.

## 1. Read the real thing

Code, config, docs, the primary page of whatever it stands on. Run it if that is safe, and keep the output. [references/where-to-look.md](references/where-to-look.md) says what usually holds each kind of thing up.

Use only what you saw. Never invent a number, a file, a line or an output, and never describe a part from its name. Do experiments in a folder of their own, not on the user's data, and leave no server, container or setting behind.

## 2. Choose the names

Follow one thing they can see, from start to end. Pick the 3 to 6 names they must know to understand it. A name earns its place if it explains something they would notice and they will meet it again elsewhere. Put them in an order where each needs only the ones before. Leave side features out.

## 3. Write

Write `blackbox/<name>/article.json` in the workspace, then run:

`node <this skill's folder>/scripts/article.mjs blackbox/<name>/article.json`

It makes `article.html` beside it: one file, no network needed. If something is missing or wrong, it says what. Downloads, experiments and helper files go in `blackbox/<name>/sources/`.

- `title`: a question or a statement they would really say.
- `lede`: 2 or 3 sentences. The trouble without this thing, then what it does.
- `hero`: one figure that shows what it is good for, with real values.
- `chunks`: each has `name`, `claim`, `text`, `figure`, `links`.
- `summary`: one or two sentences that use every name, written as `[[name]]`. By now they can read it.
- `more`: 2 or 3 links for reading on.
- `source`: one or two sentences. What you read and ran, with the version, and anything you could not check.
- `lang` and `labels: {summary, more}` (the two small headings) only when the article is in neither English nor Korean.

A chunk stands on its own:

- `name`: the expert's word for it, set big. They can search for it and use it in a prompt.
- `claim`: what it explains, in everyday words, about 30 letters.
- `text`: 2 or 3 short paragraphs of 2 or 3 sentences. What it is, how it works here, and what they can do with that: what to check, what to type, where they have met it already.
- One new word per chunk, its `name`. If a second one is truly needed, it gets its own chunk before this one. Otherwise say it in plain words or leave it to the link. Abbreviations, option names, function names and formulas count as new words. Someone who knows nothing must be able to read the chunk once and tell a friend what it said.
- `figure`: the thing itself, not a diagram of it. It adds something the text does not say.
- `links`: 1 or 2, each `{label, url, why}`. The official page first, then the exact line of code or section. `why` says what they find there. For code that is only on their machine, name the file and line in `text` or in a `file` figure.

Marks in text: `` `code` ``, `**strong**`, `[label](https://…)`. Write in the user's language, the way a friend who knows it would talk. Short sentences, no invented comparisons.

### Figures

Every one has `type` and `alt`. Pick the one the idea asks for. Two of the same type never follow each other.

- `fan`, one input and different results: `from`, `note`, `to: [{when, out}]`. `from` and `out` under 20 letters.
- `swap`, before and after: `before: {label, lines}`, `after: {label, lines}`. The after is set very large: a few letters, and clear on its own.
- `terminal`, what they type and see: `lines: [{at, in} | {out} | {hot}]`. `at` is the folder, `hot` the line that matters.
- `file`, a real excerpt: `name`, `lines`, `hot: [line numbers from 0]`.
- `pairs`, a small table: `head`, `rows`.
- `bars`, amounts compared: `items: [{label, value, show, how}]`.
- `nest`, things inside things: `items: [{name, note, hot}]`, outermost first.
- `line`, a value over time: `points: [[x, y], …]`, `marks: [{at: index, label}]`, `x`, `y` (axis names). At most 2 marks, each true of that very point.

## 4. Check, then hand it over

- Open every link. It must load and say what you claim.
- Compare every number and quoted line with where it came from.
- Look at the page, as a screenshot if you can. Read it aloud once and rewrite what nobody would say.

Reply with one sentence about what they will know after reading, and the path to `article.html`. Say what you could not check. If they ask about something in it, answer, and put the answer into the article so it holds next time.
