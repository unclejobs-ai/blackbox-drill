---
name: blackbox-drill
description: "Write a clear, good-looking article that explains how a thing works, so that nothing in it is a black box for the user any more. One screen per idea: a photograph-like picture of what happens, its real name, a few plain words and a link. For people who ship with AI and end up with tools, libraries, protocols, models, skills and terms they cannot explain. Works on something AI built for them, a repo, a tool, a product, an article or a concept. Use whenever they say they do not know how something works, that an AI made it, ask what it is made of, send a link they do not understand, or say blackbox. Not for quick factual questions or for fixing the thing."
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

Work in `blackbox/<name>/` in the workspace. Write `article.json`, put the pictures beside it, then run:

`node <this skill's folder>/scripts/article.mjs blackbox/<name>/article.json`

It makes `article.html`: one file, no network needed, one idea per screen, words on the left and the picture on the right. If something is missing or wrong, it says what. Downloads and experiments go in `blackbox/<name>/sources/`.

```json
{
  "title": "How the letter finds your door",
  "lede": "You write six digits and drop it in a box. Two days later it is there. Here is what happens in between.",
  "closed": { "src": "closed.png", "alt": "A letter goes into the box and comes out on a doormat." },
  "chunks": [
    { "name": "Postcode", "claim": "A place, as a number", "text": ["…", "…"], "picture": { "src": "postcode.png", "alt": "…" }, "links": [{ "label": "Postcode finder", "url": "https://…" }] }
  ],
  "end": "Open.",
  "open": { "src": "open.png", "alt": "The box, open." },
  "summary": "The [[Postcode]] says where. …",
  "source": "Two short sentences: what you read and ran, with the version, and what you could not check. The pictures are AI-made."
}
```

- `title`: what it does, under 40 letters. `lede`: at most three short sentences.
- `closed` and `open`: the box shut, with one real thing going in and its real result coming out, and the box open at the end with everything in it visible.
- `name`: the expert's word for it. `claim`: what it does here, under 35 letters.
- `text`: two paragraphs, together at most 60 words. First what it is and does here. Then what they can do with that: what to check, what to type, what to watch out for.
- At most two things in `code` letters per chunk, and only what they can type or see. Leave out options, exceptions and settings: the link has them.
- One new word per chunk, its `name`. If another is truly needed, it gets its own chunk before this one. Otherwise say it in plain words. Someone who knows nothing must be able to read it once and tell a friend.
- `links`: one or two. The official page, or the exact line of code.
- `summary`: two or three sentences that use every name, as `[[name]]`. By now they can read it.
- Marks in text: `` `code` ``, `**strong**`. Write in the user's language, the way a friend who knows it would talk. Short sentences.

## 4. Make the pictures

Read [references/pictures.md](references/pictures.md) first. Never draw boxes with arrows, flowcharts, icons, tables or charts. The picture shows what happens as a thing you could hold.

If you have an image tool, or another agent on this machine does, make one picture per chunk plus `closed` and `open`. If not, tell the user in one line that the pictures need one, and give each chunk real lines instead: `"picture": { "from": "package.json", "lines": ["…"], "hot": [2], "alt": "…" }`, up to 9 lines, the one that matters marked.

## 5. Check, then hand it over

- Open every link. It must load and say what you claim.
- Compare every number and quoted line with where it came from.
- Open the page in a browser at laptop size and at phone width, and look at every screen, not at one long image. Is the picture whole? Do words cover it? Is every word in it spelled right? Does it show what the text says, no more? If the subject reaches under the words, make the picture again.
- Read the text aloud once and rewrite what nobody would say.

Reply with one sentence about what they will know after reading, and the path to `article.html`. Say what you could not check. If they ask about something in it, answer, and put the answer into the article so it holds next time.
