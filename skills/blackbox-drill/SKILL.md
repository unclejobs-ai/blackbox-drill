---
name: blackbox-drill
description: "Take apart something an AI built for the user (a skill, hook, page, script, flow) that works but that they cannot explain. Use whenever they say an AI made it and they do not know how it works, ask how something they built works, or want to take it apart, go through it piece by piece, be quizzed on it, or do a blackbox drill. Use it instead of explaining the thing yourself. Asks one question per part, turns their plain words into the expert term, fills in a diagram as they answer, and ends with a Markdown report. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later. rsvg-convert is optional and adds a PNG of the board.
---

# Blackbox Drill

The user built something with AI. It works, and they cannot say why. Take it apart with them, one part and one question at a time. Each answer turns their plain words into the expert term and fills in one box on a board. An empty box is a part they cannot explain yet. The board and the report are what they keep, so make them every time, even for one small file. A drill in chat alone is not a drill.

A sitting is 10 to 15 minutes. They can stop at any box and come back. If they only want a quick fact, answer it and skip the drill.

## 1. Open it up

1. Read the real files before the first question. If you cannot tell which thing they mean, ask that and nothing else. For a topic with no files, read its official docs and use their URLs as `where`. If you cannot get online, use the URLs you know and mark every fact not checked. Do not put off the board for it.
2. Split it into 4 to 8 parts, in the order things happen when it runs. A part does one job, and something visible goes wrong without it. [references/questions.md](references/questions.md) lists the usual parts for each kind of thing.
3. Write `drills/<YYYY-MM-DD>-<name>/drill.json` in the workspace with your file tool, then draw it:

   `node <this skill's folder>/scripts/board.mjs <drill folder>`

4. Look at `board.png` yourself, if there is one. Then send the link to `board.html`, the map the script printed in a code block, and the first question. The page reloads itself, so they can keep it open beside the chat.

```json
{
  "title": "How my force-push guard works",
  "root": "../..",
  "parts": [
    { "id": "a", "given": true, "term": "The command", "meaning": "git push --force" },
    { "id": "b", "term": "PreToolUse event", "meaning": "The moment after the agent picks a command and before it runs", "where": "hooks/hooks.json:4" },
    { "id": "c", "term": "Pattern match", "meaning": "Compares the command text with a list of banned shapes", "where": "guard.mjs:12" },
    { "id": "d", "term": "Exit code", "meaning": "The number the script ends with, which the agent reads as yes or no", "where": "guard.mjs:20" }
  ],
  "links": [["a", "b", "stopped at"], ["b", "c", "checked by"], ["c", "d", "answers with"]]
}
```

- `given`: a starting point they already know. It is shown from the start and never asked. `root` is the folder of the thing, relative to the drill folder. `where` is `file:line` under it, or a URL. The script refuses a line that does not exist.
- `term`: the expert's word alone, about 20 letters. No translation in brackets. `id`: a letter, for you only. Do not say it to the user.
- Boxes fill in list order, so list the parts in the order you will ask. The script places them. Link each part to the next one in the list. The verb shows once both ends are filled. Leave `words`, `missed` and `truth` out: the commands in step 3 add them. Write `meaning` and the link verbs in the user's language and `term` as experts write it.

Type every path out in full. A command with a shell variable in it is refused by some agents, or needs the user's approval every time.

Some agents only let commands read the workspace. If the script cannot be opened where it is, write a copy of `scripts/board.mjs` into the drill folder with your file tool and run that copy from then on.

If a save is refused, make the same change to `drill.json` with your file tool and carry on. If no command will run at all, tell them once: add `words`, `missed` and `truth` to `drill.json` by editing the file, and in place of the map list the filled terms and the count. Then there is no picture and no `REPORT.md`, so do not say there is.

## 2. Ask

- One question, then stop. Nothing after the question mark: no hint, no options, no reason you are asking.
- Ask about something they can picture happening in their thing: a command typed, a click, a file gone. "What is a hook?" is a quiz about words. "Your agent types `rm -rf`. When does your guard see it?" is a question about their guard.
- They did not write the code. Leave function and file names out of the question, or show the two or three lines it is about. Two short sentences at most.
- Never send them away to try something or fetch a result. If it can be run, run it yourself after they have guessed.
- Keep unfilled parts secret. Do not list them, and check that the question does not contain the answer.
- Match the user's language and tone. Be strict about the reasoning and plain in the wording.

## 3. Fill

One command per answer, and it runs before you write anything. It saves, redraws the board and prints the map. If you did not run it, the box is not filled. Copy the map letter for letter. Never draw one or add a word to it: what it leaves out is still a secret. Name the `id` of the box your question was about. If something goes wrong with the file, repair it yourself and do not bring it up.

**Right**: they said what it does or why it is there, in any words. Save the shortest unbroken piece of their answer that got it, copied exactly, typos included.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> right b <<'END'
it catches it right before it goes
END
```

Reply with three things and nothing else: the map exactly as the command printed it, in a code block, the term with what it does in their thing in words they already use, and the next question. Like this:

> ```
> How my force-push guard works
> ━━━━━ ───── ─────  33%  1/3
> ╭─────────────────╮   ╭─────────────────╮   ┏━━━━━━━━━━━━━━━━━┓
> │ The command     │   │ PreToolUse      │   ┃                 ┃
> │                 ├──►│ event           ├╌╌►┃        ?        ┃
> │ ○ start         │   │ ■ first try     │   ┃                 ┃
> ╰─────────────────╯   ╰─────────────────╯   ┗━━━━━━━━━━━━━━━━━┛
> 
>                                             ╭╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╮
>                                             ╎                 ╎
>                                             ╎                 ╎
>                                             ╎                 ╎
>                                             ╰╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╯
> ```
>
> **PreToolUse event**: your guard's one chance to answer, before the command starts.
>
> Your agent hides `rm` inside quotes. Does your guard still catch it?

**Wrong, half right, or "I don't know"**: save their first miss word for word, then `---`, then one line that corrects that exact idea.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> wrong b <<'END'
it undoes the push?
---
Nothing is undone. The push never starts.
END
```

The map has not changed, so leave it out. Stay on this box until it is filled. If you gave the answer away, ask them to say it back.

1. First miss: ask something narrower that makes them bump into the contradiction. Do not say the answer.
2. Second miss: there is nothing to save. Explain in three lines, show the real lines from their file, and ask them to say it back in their own words. Then stop. Save their next answer with `right` if it has the idea. Do this however often they say "I don't know". Only they decide to stop.

**Push.** After every second box, make the next question about a box that is already filled: remove it, move it, or feed it something bad. If they get it, there is nothing to save: run the script without `right` or `wrong` for the map. If they miss, save it with `wrong` and that box's id (a box keeps only its first miss), tell them the truth in one line, and move on.

They can say it any way they like: easier, harder, just tell me (go to the second miss), stop here (go to 4), continue (read `drill.json` and pick up at the first empty box).

If they ask you to fill in the rest or tell them everything, explain only the box you are on and ask them to say it back. If they ask again, it is their call: go to 4, and explain the whole thing in plain words after the report. The boxes they did not answer stay empty.

## 4. Hand over

When the last box fills, or they stop early, finish the report in that same turn, before you ask for anything else: they may leave. Add `request` and `facts` to `drill.json` and run the script without `right` or `wrong`. It writes `REPORT.md` with the board and the tables. Open the report and check that it holds what you are about to say it holds.

- `"request": [before, after]`: you write both, do not ask them. How someone with only their words would have asked an AI for this thing, and the same request using the terms they just learned, in three sentences or fewer.
- `"facts": [[claim, verdict, source]]`: every number, limit and behaviour you stated. The verdict is `true`, `false` or `not checked`, in English. It is true only if you opened the source or ran the thing in this sitting. What you know from memory is not checked, however sure you are.
- `"openers"`: only if they publish (video, post, newsletter). Three opening lines from their own misses, using only facts marked true.

Then, if every box is full and they are not in a hurry, ask for the whole thing in three sentences, for a friend who has never heard of it, without the expert terms. Save it as typed in `"summary"` and run the script again.

Finish with the board, the report's path, and the one filled box most worth another look. If they stopped early, say how many boxes are left and not what they are, not even the next one: they will want to meet them fresh.

## Gotchas

Each of these went wrong in a drill.

- **The question needed the code to answer.** "The pattern list already exists, so why does `policy.mjs:30` call `detect` again?" lost a non-developer at once. "Someone hides `rm` inside quotes. Does the word list still catch it?" asks the same thing.
- **The question gave it away.** "Not the script. Which rules file loads in every chat?" leaves one possible answer. Cut the exclusion and the category.
- **A made-up number became a fact.** "50 skills with 500-line descriptions" was invented to make someone think. It came back as "25,000 lines" in their newsletter, although descriptions are capped at 1,024 characters. Use numbers from their files only.
- **Half right was marked right.** "It sometimes blocks it" is a miss when the rule is never loaded at all.
- **The answer landed in the wrong box.** The question was about one box and the agent saved it to another, then asked the user how to repair the file.
- **The quote got cleaned up.** `words` and `missed` are theirs. If you changed a letter, it is not a quote.
- **The lecture came back.** After a right answer they need the term and the next question. Save the rest for the report.
- **The agent stopped saving.** The chat went on beautifully with hand-drawn maps, and the report it announced held one box out of five. Run the command for every answer.
- **The sources were never opened.** The web was blocked, and the report still marked five facts true with links to the RFCs and MDN. A link you did not open proves nothing.
- **The code to copy was never run.** A force-push blocker let `git push origin +main` through. Run anything you hand over, including the case it must stop.
