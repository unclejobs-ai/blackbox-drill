---
name: blackbox-drill
description: "Explain how a thing works as an article around one diagram, so that nothing in it is a black box for the user any more. A clean map of the whole thing, drawn as a flow, a conversation or an opened box, whichever fits; as they read, it moves to each part with its real name, a few plain words and a link. For people who ship with AI and end up with tools, libraries, protocols, models, skills and terms they cannot explain. Works on something AI built for them, a repo, a tool, a product, an article or a concept. Use whenever they say they do not know how something works, that an AI made it, ask what it is made of, ask for a diagram or architecture map of it, send a link they do not understand, or say blackbox. Also when a message says to drill a box to a depth in an article.json. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later.
---

# Blackbox Drill

The user ships things with AI. Every one of them stands on parts they did not choose and cannot explain. Drill into the thing and write them an article. When they finish reading, they know every name in it, can use it in a prompt, and know where to read more.

They want to know. Never ask them to guess, never test them, never hide a name to reveal it later. If you cannot tell which thing they mean, ask that one question. Otherwise start.

**If they sent `drill "<box>" to "<depth>" in <file>`,** the article is already there. Go straight to [Drill one depth](#drill-one-depth) and do only that.

## 1. Read the real thing

Code, config, docs, the primary page of whatever it stands on. Run it if that is safe, and keep the output. [references/where-to-look.md](references/where-to-look.md) says what usually holds each kind of thing up.

Use only what you saw. Never invent a number, a file, a line or an output, and never describe a part from its name. Do experiments in a folder of their own, not on the user's data. A tool you run also loads this computer's own settings, rules and keys: switch them off or point it at an empty home, or its output describes the user and not the thing. Nothing private goes into the article: replace home paths, names, addresses and tokens. Before installing a package there, give that folder its own `package.json` (`npm init -y`), or npm installs into the project above it. Leave no server, container or setting behind.

## 2. Choose the names

Follow one thing they can see, from start to end. Pick the 3 to 6 names they must know to understand it. A name earns its place if it explains something they would notice and they will meet it again elsewhere. Put them in an order where each needs only the ones before. Leave side features out.

## 3. Draw the map

One diagram holds the whole thing. The script does the layout, the lines and the look. You decide what is on it. Work in `blackbox/<name>/` in the workspace, and start `article.json` with `map`.

Say their question in one plain sentence. What it asks for picks `form`:
- **Where does it go, what happens to it?** `flow`: one thing travels through places and changes on the way.
- **Who says what to whom, and when?** `turns`: two to four parties go back and forth. The order matters, and so does who remembers what.
- **What is in it, how much of each?** `parts`: one thing, opened. Nothing travels.

If the same two boxes need three lines between them, it is `turns`. If you are inventing arrows, it is `parts`.

### Flow

```json
"map": {
  "alt": "How a letter travels from the box to the door",
  "groups": [ { "id": "post", "title": "Post office" }, { "id": "hall", "title": "Sorting hall", "in": "post" } ],
  "nodes": [ { "id": "you", "kind": "person", "title": "You" },
    { "id": "scan", "kind": "step", "title": "Scanner", "lines": ["reads the postcode"], "tone": "app", "in": "hall" },
    { "id": "ok", "kind": "choice", "title": "Readable?", "in": "hall" },
    { "id": "list", "kind": "db", "title": "Address list", "lines": ["code, street, round"], "tone": "data", "in": "post" } ],
  "edges": [ { "from": "you", "to": "scan", "label": "04524", "step": 1 },
    { "from": "scan", "to": "ok", "step": 2 },
    { "from": "ok", "to": "list", "label": "yes", "step": 3 } ] }
```

- Follow one real example from start to end and number those edges with `step`: 1, 2, 3.
- `label` says what travels along the line, with the real value where you saw one: the question, the file, `[2]`, `yes`. Under 20 letters. Not "sends" or "calls".
- `kind` is the shape: `person`, `window` (something with a screen), `step` (code that does something), `choice` (a yes or no), `page` (a text or file handed on), `db` (where things are kept), `model` (an AI model or another engine).
- `tone` is who it belongs to: `app` its own code, `data` what is stored, `ai` models, `out` things from outside, `plain`. The same tone means the same thing all over the map. Where nothing belongs to anyone, as in a text, let it say what a part does.
- `title`: the real name, under 18 letters. `lines`: one line, under 28 letters, in plain words.
- `groups` are real borders: a computer, a program, a service. Two or three. An outer group comes before the one inside it.
- `refused: true` on an edge that is turned away: the line stops with a cross, and no arrowhead, at the wall of the border it may not enter (or at the box itself).
- 7 to 12 nodes, `dash: true` for a side path. Everything on the map is true, in every form: if you did not see it in the code or docs, do not draw it.

### Turns

```json
"map": { "form": "turns", "alt": "How a table gets its soup",
  "nodes": [ { "id": "guest", "kind": "person", "title": "Guest" }, { "id": "waiter", "kind": "step", "title": "Waiter", "tone": "app" } ],
  "edges": [ { "when": "You order", "from": "guest", "to": "waiter", "label": "soup, table 4", "keeps": { "id": "slip", "title": "Slip", "lines": ["4: soup"] } },
    { "from": "waiter", "to": "waiter", "label": "soup left: yes" } ] }
```

- `nodes` are the parties, left to right, the one the reader knows first. `edges` are the messages, first to last, at most 12. The script numbers them. `from` and `to` the same: something it does by itself.
- `keeps`: what the receiver holds on to from then on. `when`: a new moment begins here. Use the same real value wherever it comes back, so the eye can follow it.
- In `focus`, a number is a message: `[1, "slip"]`. `groups` go around neighbours.

### Parts

```json
"map": { "form": "parts", "alt": "What is in the suitcase", "unit": "grams",
  "nodes": [ { "id": "case", "title": "Suitcase", "size": 9000 }, { "id": "shoes", "title": "Shoes", "size": 2100, "in": "case" }, { "id": "rest", "title": "Clothes", "lines": ["for five days"], "size": 6900, "in": "case" } ] }
```

- The first node is the whole. `in` puts a part inside another, listed before it. Keep the order they have in the real thing. No edges, no groups.
- `size` only where you measured it. The parts must add up to what they are in, so name the rest too. If the source only gives 18.1k, write 18100 and say "about" in the text. The script draws to scale and says where it could not. A part without a size gets a small dashed box, so give the reason in its `lines`: "0 tokens", "not listed". What is still free goes in the `lines` of the whole.
- `"layers": true` only if each part really rests on the one after it, 2 to 8 of them, top first. The page then opens in 3D, as a stack.

## 4. Write around it

```json
{
  "title": "How the letter finds your door",
  "lede": "You write six digits and drop it in a box. Two days later it is there. Here is what happens in between.",
  "map": { },
  "chunks": [
    { "name": "Postcode", "claim": "A place, as a number", "focus": ["scan", "ok", "list"], "text": ["…", "…"], "links": [{ "label": "Postcode finder", "url": "https://…" }] }
  ],
  "end": "The whole map.",
  "summary": "The [[Postcode]] says where. …",
  "source": "Two or three short sentences: what you read and ran, with the version, and what you could not check."
}
```

- **Write in English**, also when the user writes to you in another language, unless they ask for the article in that language. Then set `lang`.
- `title`: what it does, under 40 letters. `lede`: at most three short sentences.
- `chunks`: one per name, in the order of the steps. `focus`: the 2 to 4 nodes it is about, the main one first. In Parts one is enough. The map moves there while they read.
- `name`: the expert's word for it, the same word as on the map where it is on the map. `claim`: what it does here, under 35 letters.
- `text`: two paragraphs, together at most 60 words. Quote only the words that matter and link the whole text. First what it is and does here. Then what they can do with that: what to check, what to type, what to watch out for.
- At most two things in `code` letters per chunk, and only what they can type or see. Leave out options, exceptions and settings: the link has them.
- One new word per chunk, its `name`. If another is truly needed, it gets its own chunk before this one. Otherwise say it in plain words. Someone who knows nothing must be able to read it once and tell a friend.
- `links`: one or two. The official page, or the exact line of code.
- `summary`: two or three sentences that use every name, as `[[name]]`. By now they can read it.
- Marks in text: `` `code` ``, `**strong**`. The way a friend who knows it would talk. Short sentences.

## 5. Drill one part to the bottom

The map is the cover. Under a box lie four more depths, and the reader goes down one press at a time: `part` (what is inside it), `place` (which file), `function` (the lines that decide), `reason` (why it works at all). Take the one box their question is about all the way down. Leave the others: every box has a “Drill here” that brings the reader back to you.

Say where the project is, seen from `article.json`, in `"code": "../.."`. The script then compares every path and every line with it. Add one depth after the other as in [Drill one depth](#drill-one-depth), from `part` to `reason`.

Then run `node <this skill's folder>/scripts/article.mjs blackbox/<name>/article.json`. It makes `article.html`, one file that needs no network, `map.drawio`, the same map to open and change in draw.io, and `map.svg` and `map-3d.svg` for a README or a slide. The page has a Flat and 3D switch, and Play: for Turns, and on a phone for every map, where it goes from part to part. 3D helps when what stands on what is the point, as in a stack of layers. With arrows, or more than 9 nodes, send people to Flat. If something is missing or wrong, it says what. Downloads and experiments go in `blackbox/<name>/sources/`.

## 6. Check, then hand it over

- Look at the page in a browser at laptop size (about 1440 by 850), screen by screen, and once at phone width with Play. Read the map from step 1 to the last: does it tell the story without the text? Does a line cross a node, or does a label sit on another one? Usually one node or edge too many is the reason: take it out.
- Compare every line of the map, every number and every name with where it came from. Open every link: it must load and say what you claim.
- Read the text aloud once and rewrite what nobody would say.

Reply with one sentence about what they will know after reading, and the path to `article.html`. Say what you could not check. If they ask about something in it, answer, and put the answer into the article so it holds next time.

## Drill one depth

For `drill "pdfjs" to "function" in blackbox/my-app/article.json`, from the folder the path starts in:

1. `node <this skill's folder>/scripts/article.mjs blackbox/my-app/article.json --drill pdfjs function` prints the box, the depths above it and the shape to fill in. Do not open `article.json` or the rest of this guide.
2. Read only the code this box is about: the file in `place` if there is one, else find it by the names in the depths above. For `function`, run it once with one real input and keep the output, in a folder of its own, without touching the user's data. For `reason`, open the official page.
3. Write that one depth to `blackbox/my-app/sources/pdfjs-function.json`, in the shape you were shown.
4. Run the same command with that file at the end. It puts the depth in, compares paths and lines with the code, and builds the page. If something is wrong it changes nothing and says what.
5. Look at the page once, at `#/pdfjs/function`. Reply with one sentence: what they will see there now.

One depth is one new idea, for someone who does not read code. Words used here must have been explained above.

- **part**: 3 to 7 pieces with real values on the lines. `way` is the piece that holds the idea. A piece can be drilled too, as `box/piece`, from `place` on.
- **place**: the real folder, at most 16 rows, only what helps to find the file. One file in `lit`.
- **function**: one or two lines, not the whole function. `says` is what a friend would say; the code is the proof under it. Break the code by sense and indent it, so the words in `mark` stand alone in their piece. If it puts two things together, name them in `from`, and each result shows its two shares.
- **reason**: two real cases that show why, tried and not imagined, and one official source. After it comes nothing.
- `text`: one paragraph, under 60 words, in every depth.
