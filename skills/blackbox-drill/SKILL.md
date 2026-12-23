---
name: blackbox-drill
description: "Write a clear, good-looking article that explains how a thing works, so that nothing in it is a black box for the user any more. One picture per idea, drawn from the real thing, with its real name, plain words, and links to the official page and the exact code. For people who ship with AI and end up with tools, libraries, protocols, models, skills and terms they cannot explain. Works on something AI built for them, a repo, a tool, a product, an article or a concept. Use whenever they say they do not know how something works, that an AI made it, ask what it is made of, send a link they do not understand, or say blackbox. Not for quick factual questions or for fixing the thing."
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
- `hero`: the figure that shows the thing at work. If it has a screen, a real screenshot, cropped to the part that matters. If not, one real use of it with its real result.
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
- `figure`: comes first on the page, large, so it has to carry the idea alone. See below.
- `links`: 1 or 2, each `{label, url, why}`. The official page first, then the exact line of code or section. `why` says what they find there. For code that is only on their machine, name the file and line in `text` or in a `code` thing.

Marks in text: `` `code` ``, `**strong**`, `[label](https://…)`. Write in the user's language, the way a friend who knows it would talk. Short sentences, no invented comparisons.

### Figures

People look at the picture before they read. Draw what happens to one real example, with its real words and values: the page that gets cut, the question that comes in, the line that decides. Use the same example in every figure. A row of boxes with names in them explains nothing, and neither does a table.

Say who sees or does what, and mark one path through it. Everything else stays grey. Yellow means "follow this": use it once or twice per figure, for the same thing on both sides of an arrow.

Every figure has `type`, `alt` and, if it needs one, a short `caption`.

**`scene`**: things on a grid, with arrows. The script draws the arrows and fits the screen.

```json
{ "type": "scene", "alt": "The letter gets a stamp and goes into the right bag", "cols": [1.2, 0.8, 1],
  "things": [
    { "id": "in", "kind": "page", "at": [1, 1], "label": "What you drop in", "title": "Letter", "lines": ["To: Mina Park", "12 Hill Road, 04524 Seoul"], "hot": [1] },
    { "id": "read", "kind": "box", "at": [2, 1], "title": "Sorter", "lines": ["reads only the code"], "focus": true },
    { "id": "bags", "kind": "list", "at": [3, 1], "label": "Bags", "rows": ["03 Jongno", "04 Jung-gu", "05 Gwangjin"], "hot": [1] } ],
  "links": [ { "from": "in", "to": "read" }, { "from": "read", "to": "bags.1", "hot": true } ] }
```

- `at`: `[column, row]`, or `[column, row, columns wide, rows high]`. `cols`: how wide each column is, compared with the others. Two to four columns, one to three rows, at most seven things. `label`: a small line above the thing.
- `page`: a sheet of paper with real text on it. `title`, `lines` (3 to 6 short ones), `hot: [line numbers from 0]`, `behind: true` for a stack. The line `---` is a cut.
- `say`: a speech bubble, for what a person or an AI writes. `text`.
- `list`: rows of which one matters. `rows` (2 to 5), `hot`. An arrow can point at one row: `bags.1`.
- `code`: a real excerpt or terminal output. `lines` (up to 8, each under 50 letters), `hot`.
- `box`: a program, a person or a place. `title`, `lines` (one short one), `focus: true` for the one this chunk is about, `off: true` for something that is missing or not used.
- `shot`: a real screenshot, saved next to the article. `src`, `alt`, `crop: [x, y, width, height]` in pixels. Cut at an empty spot, never through a line of text.
- `links`: `from`, `to`, `label` (one or two words), `hot`, `no: true` for a way that is blocked. Arrows go right or down and never cross a thing.
- `zones`: `[{label, around: [ids]}]` draws a dashed line around things that share a place, such as one computer.
- Inside any text, `==words==` marks them yellow.

**`scale`**: where a few things fall between two ends. `low`, `high`, `items: [{label, note, value, show, focus}]`, at most 5.

**`plot`**: a value over time. `points: [[x, y], …]`, `x`, `y` (axis names), `marks: [{at: index, label}]`, at most 2, each true of that very point.

At least two different kinds of thing in a scene, and no two figures in a row built the same way.

## 4. Check, then hand it over

- Open every link. It must load and say what you claim.
- Compare every number and quoted line with where it came from.
- Take a screenshot of the page and look at every figure at full size. Is it clear without the text? Does an arrow cross something, is a word cut, is one side empty? Then fix it and look again.
- Read the text aloud once and rewrite what nobody would say.

Reply with one sentence about what they will know after reading, and the path to `article.html`. Say what you could not check. If they ask about something in it, answer, and put the answer into the article so it holds next time.
