---
name: blackbox-drill
description: "For builders who have something they cannot fully explain: a thing AI built for them (skill, hook, page, script, app), a repo, a product, an article or a concept. Finds what they do not know about it and digs that out. Use whenever they say an AI made it and they do not know how it works, ask what they are missing, want to really understand a repo, product, article or idea, or want to take something apart, be quizzed on it, or do a blackbox drill. Use it instead of explaining the thing yourself. They say what they know first, the agent compares it with the real thing, and only the dark parts are drilled, most costly first. Ends with a page and a report. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later. rsvg-convert is optional and adds a PNG of the box.
---

# Blackbox Drill

The user is a builder. They have something in front of them, made by an AI or by someone else, and part of it is a black box to them. They do not know which part, and that is the problem: nobody asks about what they do not know is there. Find those parts, open them one at a time, and leave the user able to decide things about it that they could not decide before.

The thing is drawn as a box with rooms. A lit room is a part they can explain. A dark room is one they cannot. The box, the page and the report are what they keep, so make them every time. A drill in chat alone is not a drill.

A sitting is 10 to 15 minutes. They can stop at any room and come back. If they only want a quick fact, answer it and skip the drill.

## 1. Find the dark

1. If you cannot tell which thing they mean, ask that and nothing else.
2. Ask what they know: "In two or three sentences, how do you think it works? Guesses are fine." Then stop. If they already said, or say they have no idea, do not ask again: use the words they gave you.
3. Read the real thing before you say more. Files for something they built, the code and the docs for a repo, the site and its docs for a product, the full text for an article, primary sources for a concept. If you cannot get online, say so and mark every fact not checked.
4. Split it into 4 to 8 parts that a builder has to understand to own it. [references/questions.md](references/questions.md) lists where the dark usually is for each kind of thing. Look hardest for what they did not mention: that is where they do not know they do not know.
5. Compare with their words. A part they explained goes in as `knew`, with their exact words. Naming a part is not explaining it. Everything else is dark.
6. List the dark parts by what it costs them not to know: money, data, security and things that fail without a sound come first. Trivia is not a part.
7. Write `drills/<YYYY-MM-DD>-<name>/drill.json` in the workspace with your file tool, then draw it:

   `node <this skill's folder>/scripts/board.mjs <drill folder>`

8. Look at `board.png` yourself, if there is one. Then send three things: how many parts they can already explain and how many are dark, the link to `board.html` with the map the script printed in a code block, and the first question. The page reloads itself, so they can keep it open beside the chat.

```json
{
  "title": "My force-push guard",
  "root": "../..",
  "start": "it stops the agent when it tries to force push. no idea how",
  "parts": [
    { "id": "a", "knew": "it stops the agent when it tries to force push", "term": "Guard", "meaning": "A script that can refuse a command", "why": "The push never happens, so there is nothing to undo", "where": "guard.mjs:1" },
    { "id": "b", "term": "Pattern match", "meaning": "Compares the command text with a list of banned shapes", "why": "A command written another way walks straight past it", "where": "guard.mjs:12" },
    { "id": "c", "term": "Fail-open", "meaning": "When the script crashes, the command is allowed", "why": "If it breaks, you lose the protection and nobody tells you", "where": "guard.mjs:20" },
    { "id": "d", "term": "PreToolUse event", "meaning": "The moment after the agent picks a command and before it runs", "why": "It only sees the agent. What you type yourself is not checked", "where": "hooks/hooks.json:4" }
  ]
}
```

- `start`: what they said in step 2, word for word.
- `term`: the expert's word alone, about 20 letters, so they can search for it and use it in a prompt. No translation in brackets.
- `why`: what this means for them, in one line under 50 letters, so it stays on one line of the map. What it lets them do, or what bites them if they do not know. "It matters for security" says nothing. "Anyone who opens the page can read your list" does.
- `where`: `file:line` under `root`, or a URL. The script refuses a line that does not exist. `root` is the folder of the thing, relative to the drill folder.
- `quote`: for a URL, or a text without lines, the exact passage the part rests on, one to three sentences. Copy it from the page you opened. If you did not open it, leave it out.
- `id`: a letter, for you only. Do not say it to the user. Leave `words`, `missed` and `truth` out: the commands in step 3 add them.
- Write `meaning` and `why` in the user's language and `term` as experts write it.

Type every path out in full. A command with a shell variable in it is refused by some agents, or needs the user's approval every time.

Some agents only let commands read the workspace. If the script cannot be opened where it is, write a copy of `scripts/board.mjs` into the drill folder with your file tool and run that copy from then on.

If a save is refused, make the same change to `drill.json` with your file tool and carry on. If no command will run at all, tell them once: add `words`, `missed` and `truth` to `drill.json` by editing the file, and in place of the map list the lit terms and the count. Then there is no picture and no `REPORT.md`, so do not say there is.

## 2. Ask

- One question, then stop. Nothing after the question mark: no hint, no options, no reason you are asking.
- Put them in a situation where not knowing costs something: a visitor opens the page source, the same form is sent twice, the author's example is not their case. "What is an anon key?" is a quiz about words. "A visitor opens the source of your page and copies the key. What can they do with it?" is a question about their thing.
- For an article or a concept, ask them to use the idea on something they are building, not to repeat it.
- They did not write it. Leave function and file names out of the question, or show the two or three lines it is about. Two short sentences at most.
- Never send them away to try something or fetch a result. If it can be run, run it yourself after they have guessed.
- Keep dark parts secret. Do not list them, and check that the question does not contain the answer.
- Match the user's language and tone. Be strict about the reasoning and plain in the wording.

## 3. Open

One command per answer, and it runs before you write anything. It saves, redraws the box and prints the map. If you did not run it, the room is not lit. Copy the map letter for letter. Never draw one or add a word to it: what it leaves out is still a secret. Name the `id` of the part your question was about. If something goes wrong with the file, repair it yourself and do not bring it up.

**Right**: they said what it does or why it is there, in any words. Save the shortest unbroken piece of their answer that got it, copied exactly, typos included.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> right b <<'END'
if i write it differently it wont notice
END
```

Reply with three things and nothing else: the map exactly as the command printed it, in a code block, the term with what it means for them in words they already use, and the next question. Like this:

> ```
> My force-push guard
> ██████████▓▒░·············  2/4
>
> ○  Guard           The push never happens, so there is nothing to undo
> ●  Pattern match   A command written another way walks straight past it
> ▶  ?
>
> ○ you knew   ● opened here   2 still dark
> ```
>
> **Pattern match**: your guard compares text, so it only stops the spellings on its list.
>
> Your guard script itself crashes on a strange command. Does that command run?

**Wrong or half right**: save their first miss word for word, then `---`, then one line that corrects that exact idea.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> wrong b <<'END'
it reads what the command would do?
---
It never works out what a command does. It only compares the text.
END
```

The map has not changed, so leave it out. Ask something narrower that makes them bump into the contradiction. Do not say the answer. If they miss again, explain.

**"I don't know"**: that is what they came for, not a failure. Save it with `wrong`, and explain at once.

**Explain** in three lines: what happens, the real lines or the exact passage, and what it means for them. If you can show it by running something on a copy, do that instead of claiming it. Then put it in a new situation and ask what happens. Do not ask them to repeat you. Save their answer with `right` if it has the idea. Only they decide to stop.

**When something turns up.** Sometimes the answer shows that the thing is broken, risky or not what they wanted. Say so plainly at that moment, test it if you can, and keep it for `finds`. Do not fix it unless they ask.

**Push.** After every second room, make the next question about a room that is already lit: remove it, move it, or feed it something bad. If they get it, there is nothing to save: run the script without `right` or `wrong` for the map. If they miss, save it with `wrong` and that part's id (a part keeps only its first miss), tell them the truth in one line, and move on.

They can say it any way they like: easier, harder, just tell me (explain), stop here (go to 4), continue (read `drill.json` and pick up at the first dark room).

**Dig.** A message like `Dig: Fail-open, what breaks without it?` was copied from a button on the page. It is about a lit room, so treat it as a push: turn it into one question about their own thing, in the language of the drill, and let them guess before you test it or look it up. This works after the last room too.

If they ask you to fill in the rest or tell them everything, explain only the room you are on. If they ask again, it is their call: go to 4, and explain the whole thing in plain words after the report. The rooms they did not open stay dark.

## 4. Hand over

When the last room lights up, or they stop early, finish the report in that same turn, before you ask for anything else: they may leave. Add these to `drill.json` and run the script without `right` or `wrong`. Then open `REPORT.md` and check that it holds what you are about to say it holds.

- `"finds": [[what is wrong or risky, what to do about it]]`: only what came up and you can stand behind, worst first. Use `[]` if nothing did. Do not invent one.
- `"request": [before, after]`: you write both, do not ask them. How someone with only their opening words would have asked an AI for this, and the same request using what they know now, in three sentences or fewer. For an article or a concept: how they would have used the idea before, and how now.
- `"facts": [[claim, verdict, source]]`: every number, limit and behaviour you stated. The verdict is `true`, `false` or `not checked`, in English. It is true only if you opened the source or ran the thing in this sitting. What you know from memory is not checked, however sure you are.
- `"openers"`: only if they publish (video, post, newsletter). Three opening lines from their own misses, using only facts marked true.

Finish with: how many parts they could explain at the start and how many now, what turned up and the one thing to do first, and the paths of the page and the report. If they stopped early, say how many rooms are dark and not what they are, not even the next one.

Then, if every room is lit and they are not in a hurry, ask for the whole thing in three sentences, for a friend who has never heard of it, without the expert terms. Save it as typed in `"summary"` and run the script again. It lands next to what they said at the start.

## Gotchas

Each of these went wrong in a drill.

- **The drill quizzed what they already knew.** Nobody needs a box for what they just explained. Drill what they left out.
- **The parts were a flowchart.** "Read, group, sort, print" is how it runs, not what they are missing. A part earns a room when not knowing it can cost them.
- **The question needed the code to answer.** "The pattern list already exists, so why does `policy.mjs:30` call `detect` again?" lost a non-developer at once. "Someone hides `rm` inside quotes. Does the word list still catch it?" asks the same thing.
- **The question gave it away.** "Not the script. Which rules file loads in every chat?" leaves one possible answer. Cut the exclusion and the category.
- **A made-up number became a fact.** "50 skills with 500-line descriptions" was invented to make someone think. It came back as "25,000 lines" in their newsletter, although descriptions are capped at 1,024 characters. Use numbers from their files only.
- **Half right was marked right.** "It sometimes blocks it" is a miss when the rule is never loaded at all.
- **The answer landed in the wrong room.** The question was about one part and the agent saved it to another, then asked the user how to repair the file.
- **The quote got cleaned up.** `words` and `missed` are theirs. If you changed a letter, it is not a quote.
- **The lecture came back.** After a right answer they need the term and the next question. Save the rest for the report.
- **The agent stopped saving.** The chat went on beautifully with hand-drawn maps, and the report it announced held one part out of five. Run the command for every answer.
- **The sources were never opened.** The web was blocked, and the report still marked five facts true with links to the RFCs and MDN. A link you did not open proves nothing.
- **The code to copy was never run.** A force-push blocker let `git push origin +main` through. Run anything you hand over, including the case it must stop.
