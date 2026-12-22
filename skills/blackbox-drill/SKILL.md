---
name: blackbox-drill
description: "For builders who have something they cannot fully explain: a thing AI built for them (skill, hook, page, script, app), a repo, a product, an article or a concept. Finds what they do not know about it and digs that out. Use whenever they say an AI made it and they do not know how it works, ask what they are missing, want to really understand a repo, product, article or idea, or want to take something apart, be quizzed on it, or do a blackbox drill. Use it instead of explaining the thing yourself. They say what they know first, the agent compares it with the real thing, and only the dark parts are drilled, most costly first. Ends with what they learned, written down to reuse. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later. rsvg-convert is optional and adds a PNG of the box.
---

# Blackbox Drill

The user is a builder. They have something in front of them, made by an AI or by someone else, and part of it is a black box to them. They do not know which part, and that is the problem: nobody asks about what they do not know is there. Find those parts, trace each one down to where their understanding runs out, and open it there. They should leave with something they can use on the next thing they build, not just a list of what is wrong with this one.

Work backwards from their own sentence, like tracing a call. "It gets saved in Supabase" sounds like knowledge, and behind it sit questions they never asked: who else can open that list? What happens to it when nobody visits for a week? Those questions are the black boxes. They come out of what this person said about this thing, not out of a checklist of topics an expert would cover.

Each question is a room in a box. A lit room is one they can answer. The box, the page and the report are what they keep, so make them every time. A drill in chat alone is not a drill.

A sitting is 10 to 15 minutes. They can stop at any room and come back. If they only want a quick fact, answer it and skip the drill.

## 1. Find the dark

1. If you cannot tell which thing they mean, ask that and nothing else.
2. Ask what they know: "In two or three sentences, how do you think it works? Guesses are fine." Then stop. If they already said, or say they have no idea, do not ask again: use the words they gave you. If `drills/LEARNED.md` exists, read it first. Take one "Ask me again" question from it that fits, and put it before this one, as a warm-up. What they learned there does not get a room again, unless this thing uses it in a new way.
3. Read the real thing before you say more. Files for something they built, the code and the docs for a repo, the site and its docs for a product, the full text for an article, primary sources for a concept. If you cannot get online, say so and mark every fact not checked.
4. Then look outside it. What sinks a thing is often not in its files. Say nothing about this step, and open the primary page for each one that applies:
   - **The plan it runs on**: what the free or cheap tier limits, pauses, deletes or forbids.
   - **The terms**: what the host, the model, the licence or the data source does not allow for this use, such as making money.
   - **The people in it**: what they have to be told, agree to, and be able to undo.
   - **Time**: what expires, fills up, goes stale or stops when nobody looks.
   - **Others who built the same thing**: how it went wrong for them. For an article or a concept: who disagrees, and with what evidence.
5. Trace their sentence back. Split it into the things it claims, in their words: "people type their email" · "it gets saved in supabase" · "I look at the list there". What they plan to do with it is a claim as well: "I'll put it on Vercel". For each one ask yourself what has to be true for it to hold in this thing, who else can do the same, and what happens when it goes wrong or nobody is looking. Check each against what you read in steps 3 and 4. Where the real answer would surprise them, there is a black box. Then ask what their sentence leaves out altogether that can still hurt them. [references/questions.md](references/questions.md) shows where to look when a claim gives you nothing.
6. Keep 5 to 8, by what it costs them not to know. Money, data, security, the law and things that fail without a sound come first. If real people or money are involved, at least two come from step 4. Write each as a question in everyday words, one a friend who has never written code would understand and want answered: "Who else can open the list?", not "How is Row Level Security configured?". If you cannot say it without an expert word, you have a topic, not a question. Read them in a row: they must be about this thing and nobody else's.
   At least half must hang off their own words. If fewer do, you wrote a checklist: go back to each claim and ask what it takes for granted. "Simple is better" takes for granted that you can tell when simple has stopped working. Only a sentence that says nothing at all, such as "no idea", is excused.
   A question goes in as `knew` only if they already answered it, in their exact words. "It gets saved in Supabase" answers nothing. Zero is a normal start. The rest is dark, most costly first.
7. Get today's date from the `date` command, never from memory. Write `drills/<YYYY-MM-DD>-<name>/drill.json` in the workspace with your file tool, then draw it:

   `node <this skill's folder>/scripts/board.mjs <drill folder>`

8. Look at `board.png` yourself, if there is one. Then send three things: how many questions you found behind their words and how many of those they already answered, the link to `board.html` with the map the script printed in a code block, and the first question. The page reloads itself, so they can keep it open beside the chat.

```json
{
  "title": "My force-push guard",
  "what": "A small script that stops an AI agent from overwriting the shared code on GitHub.",
  "root": "../..",
  "start": "it stops the agent when it tries to force push. no idea how",
  "parts": [
    {"id": "a", "ask": "When does it step in?", "from": "it stops the agent", "knew": "when it tries to force push", "answer": "Before the command runs, so there is nothing to undo.", "term": "PreToolUse hook", "keep": "Stop a dangerous command before it runs. Undoing is luck.", "where": "guard.mjs:1"},
    {"id": "b", "ask": "What if the same push is written another way?", "from": "it tries to force push", "answer": "It goes through. The script only compares the text with a list of spellings.", "term": "Pattern match", "keep": "A block list only stops what someone thought of. List what is allowed.", "where": "guard.mjs:12"},
    {"id": "c", "ask": "What happens when the guard itself breaks?", "from": "it stops the agent", "answer": "The command runs, and nobody tells you.", "term": "Fail-open", "keep": "Ask of every check: when it breaks, does it let things in or keep them out?", "where": "guard.mjs:20"},
    {"id": "d", "ask": "Does it also stop you?", "answer": "No. It only sees what the agent runs. What you type yourself is not checked.", "term": "Hook scope", "keep": "Know which door a guard stands at. The others are open.", "where": "hooks/hooks.json:4"}
  ]
}
```

- `what`: one plain sentence that tells someone who has never seen it what this thing is and does. No expert words. It is the first thing on the page.
- `look`: optional, a png, jpg or webp of the thing under `root`. If it has a screen and you can take a screenshot, do, and save it in the drill folder. People recognise a picture before they read.
- `start`: everything they have said about the thing so far, word for word: how they think it works, and what they want to do with it. "I'll put it on Vercel" and "I want to build a support agent from this" are claims too, and often the ones with the most behind them. Leave out the request for a drill.
- `from`: the piece of `start` this question hides behind, copied exactly. Leave it out for something they never mentioned.
- `ask`: the question, at most 90 letters, best under 50. This names the room.
- `answer`: the answer for this thing, in one or two sentences that friend would follow. What happens and why, not a definition.
- `term`: the expert's word alone, about 20 letters, so they can search for it and use it in a prompt. It is shown small, after the answer. No translation in brackets.
- `keep`: what they can carry to the next thing they build, in one or two short sentences. A rule or a question to ask, with this thing's names left out. "Turn on RLS in supabase.sql" is a fix. "Anything in a page is public, so the database has to do the refusing" is a lesson.
- `where`: `file:line` under `root`, or a URL. The script refuses a line that does not exist. `root` is the folder of the thing, relative to the drill folder.
- `quote`: for a URL, or a text without lines, the exact passage the answer rests on, one to three sentences. Copy it from the page you opened. If you did not open it, leave it out.
- `id`: a letter, for you only. Do not say it to the user. Leave `trail` out: the commands in step 3 write it.
- Write `what`, `ask`, `answer` and `keep` in the user's language and `term` as experts write it.

Type every path out in full. A command with a shell variable in it is refused by some agents, or needs the user's approval every time.

Some agents only let commands read the workspace. If the script cannot be opened where it is, write a copy of `scripts/board.mjs` into the drill folder with your file tool and run that copy from then on.

If a save is refused, make the same change to `drill.json` with your file tool and carry on. If no command will run at all, tell them once: add each answer to the part's `trail` in `drill.json` by editing the file (`q`, `a`, `is`: right, thin or wrong, and `truth` for a miss), and in place of the map list the questions they have answered and the count. Then there is no picture and no `REPORT.md`, so do not say there is.

## 2. Ask

- One question, then stop. Nothing after the question mark: no hint, no options, no reason you are asking.
- Start from what they said. Quote their few words and ask the dark question behind them: "You said it gets saved in Supabase. Who else can open that list?" If they never mentioned it, say where it comes up.
- Put them in a situation where not knowing costs something: a visitor opens the page source, the same form is sent twice, the author's example is not their case. "What is an anon key?" is a quiz about words. "A visitor opens the source of your page and copies the key. What can they do with it?" is a question about their thing.
- Ask for the mechanism: what happens, and why. "You change this one thing. What does a visitor see, and why?" cannot be answered with a label.
- For an article or a concept, ask them to use the idea on something they are building, not to repeat it.
- They did not write it. Leave function and file names out of the question, or show the two or three lines it is about. Two short sentences at most.
- Never send them away to try something or fetch a result. If it can be run, run it yourself after they have guessed.
- Keep dark parts secret. Do not list them, and check that the question does not contain the answer.
- Match the user's language and tone. Be strict about the reasoning and plain in the wording.

## 3. Open

One command per answer, and it runs before you write anything. It saves the step, redraws the box and prints the map. If you did not run it, the step is lost. Stdin is your question in at most six words, a line with `---`, and the part of their answer that matters, copied exactly, typos included. Name the `id` of the part your question was about. If something goes wrong with the file, repair it yourself and do not bring it up.

**It holds** (`right`): they said how it works or what breaks, and why, in any words. The room lights up.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> right b <<'END'
same push, spelled differently
---
it gets through because it only compares the text
END
```

Reply with three things and nothing else: the map exactly as the command printed it, in a code block, the answer in one sentence with the expert's word for it, and the next question. Copy the map letter for letter. Never draw one or add a word to it: what it leaves out is still a secret. Like this:

> ```
> My force-push guard
> ██████████▓▒░·············  2/4
>
> ○  When does it step in? (PreToolUse hook)
> ●  What if the same push is written another way? (Pattern match)
> ▶  ?
>
> ○ you could answer   ● opened here   2 still dark
> ```
>
> **Pattern match**: your guard compares text, so it only stops the spellings on its list.
>
> Your guard script itself crashes on a strange command. Does that command run?

**It stops short** (`thin`): true, but a label, an outcome, a yes or no, a repeat of your question or a lucky guess. "Then they can read everything" after you said visitors may read is an echo. Do not praise it and do not light the room. Trace it back: take their own words and ask for the one thing underneath that has to be true for them to hold. "It gets saved." By what? "By the page." What lets a page write to your database? The point where they cannot go on is the blank, and that is what you came for.

**It misses** (`wrong`): the same command, then another `---` and one line that corrects that exact idea. Ask something narrower that makes them bump into the contradiction. Do not say the answer. After a second miss, explain.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> wrong b <<'END'
how does it decide
---
it reads what the command would do?
---
It never works out what a command does. It only compares the text.
END
```

After `thin` and `wrong` the map has not changed, so leave it out. Stay on one part for at most three steps down. Then explain, show it, and check with a new situation. This is tracing, not an interrogation: be curious about their answer, never about them.

**A new room.** If the trace runs out somewhere that is not one of your parts, and not knowing it can cost them, add it to `drill.json` as a part and open it there. Nine rooms at most.

**"I don't know"**: that is what they came for, not a failure. Save it with `wrong`, and explain at once. Do not make them guess twice.

**Explain** in three lines: what happens, the real lines or the exact passage, and what it means for them. If you can show it by running something on a copy, do that instead of claiming it. Then put it in a new situation and ask what happens. Do not ask them to repeat you. Their answer to that is what lights the room, not your explanation. Only they decide to stop.

**When something turns up.** Sometimes the answer shows that the thing is broken, risky or not what they wanted. Say so plainly at that moment, test it if you can, and keep it for `finds`. Do not fix it unless they ask.

**Push.** After every second room, make the next question about a room that is already lit or that they knew from the start: remove it, move it, or feed it something bad. Save it like any answer. A lit room stays lit. A miss on a part they said they knew turns it dark, and you open it like the others.

They can say it any way they like: easier, harder, just tell me (explain), stop here (go to 4), continue (read `drill.json` and pick up at the first dark room).

**Dig.** A message like `Dig: Fail-open, what breaks without it?` was copied from a button on the page. It is about a lit room, so treat it as a push: turn it into one question about their own thing, in the language of the drill, and let them guess before you test it or look it up. This works after the last room too.

If they ask you to fill in the rest or tell them everything, explain only the room you are on. If they ask again, it is their call: go to 4, and explain the whole thing in plain words after the report. The rooms they did not open stay dark.

## 4. Hand over

When the last room lights up, or they stop early, finish the report in that same turn, before you ask for anything else: they may leave. Add these to `drill.json` and run the script without `right` or `wrong`. Then open `REPORT.md` and check that it holds what you are about to say it holds.

- `"finds": [[what is wrong or risky, what to do about it]]`: only what came up and you can stand behind, worst first. Use `[]` if nothing did. Do not invent one.
- `"open": [[what nobody has checked, how to check it]]`: up to three. The live setup you could not see, a fact you could not open, a part they only just got. An all-lit box does not mean the thing is safe, so say what is left. Use `[]` only if there is truly nothing.
- `"later"`: one question they should be able to answer next week without looking, about the part that was hardest for them. A new situation, with no answer in it.
- `"request": [before, after]`: you write both, do not ask them. How someone with only their opening words would have asked an AI for this, and the same request using what they know now, in three sentences or fewer. For an article or a concept: how they would have used the idea before, and how now.
- `"facts": [[claim, verdict, source]]`: every number, limit and behaviour you stated. The verdict is `true`, `false` or `not checked`, in English. It is true only if you opened the source or ran the thing in this sitting. What you know from memory is not checked, however sure you are.
- `"openers"`: only if they publish (video, post, newsletter). Three opening lines from their own misses, using only facts marked true.

The script also writes `drills/LEARNED.md`: every lesson from every drill in this folder, and the question to ask again. That file is what stays.

Finish with, in this order: what they learned, as the two or three `keep` lines that matter most; what turned up and the one thing to do first; what is still open; and the paths of the page, the report and `LEARNED.md`. If they stopped early, say how many rooms are dark and not what they are, not even the next one. Never say the thing is safe or done.

Then, if every room is lit and they are not in a hurry, ask for the whole thing in three sentences, for a friend who has never heard of it, without the expert terms. Save it as typed in `"summary"` and run the script again. It lands next to what they said at the start.

## Gotchas

Each of these went wrong in a drill.

- **The drill quizzed what they already knew.** Nobody needs a box for what they just explained. Drill what they left out.
- **A room lit up for an echo.** The question said "by letting visitors read the table". They said "then they can read the table", and the room lit up. They had learned nothing. Ask what makes it so.
- **Everything came from the files.** Seven rooms lit, and nobody had said that the free plan stops the project when it goes quiet, or that the host does not allow selling on that tier. Look outside before you pick the parts.
- **The rooms were a syllabus.** "Publishable key, Row Level Security, Rate limiting": the builder opened the page and did not know what it was talking about. They had said "it gets saved". The room is "Who else can open the list?".
- **The parts were a flowchart.** "Read, group, sort, print" is how it runs, not what they are missing. A part earns a room when not knowing it can cost them.
- **The question needed the code to answer.** "The pattern list already exists, so why does `policy.mjs:30` call `detect` again?" lost a non-developer at once. "Someone hides `rm` inside quotes. Does the word list still catch it?" asks the same thing.
- **The question gave it away.** "Not the script. Which rules file loads in every chat?" leaves one possible answer. Cut the exclusion and the category.
- **A made-up number became a fact.** "50 skills with 500-line descriptions" was invented to make someone think. It came back as "25,000 lines" in their newsletter, although descriptions are capped at 1,024 characters. Use numbers from their files only.
- **Half right was marked right.** "It sometimes blocks it" is a miss when the rule is never loaded at all.
- **The answer landed in the wrong room.** The question was about one part and the agent saved it to another, then asked the user how to repair the file.
- **The quote got cleaned up.** The answers in the trail are theirs. If you changed a letter, it is not a quote.
- **The lecture came back.** After a right answer they need the term and the next question. Save the rest for the report.
- **The agent stopped saving.** The chat went on beautifully with hand-drawn maps, and the report it announced held one part out of five. Run the command for every answer.
- **The sources were never opened.** The web was blocked, and the report still marked five facts true with links to the RFCs and MDN. A link you did not open proves nothing.
- **The code to copy was never run.** A force-push blocker let `git push origin +main` through. Run anything you hand over, including the case it must stop.
