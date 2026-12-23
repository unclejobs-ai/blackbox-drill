---
name: blackbox-drill
description: "Take a finished thing apart to see how it was made, and close the gap in what its builder knows. For people who ship with AI and end up with frameworks, libraries, protocols, models, agent skills, MCP servers, functions and terms they cannot explain (comprehension debt). Works on something AI built for them, a repo, a product, an article or a concept. Use whenever they say an AI made it and they do not know how it works, ask what it is made of or how something like this gets built, want to understand their own stack, or want to take something apart, be quizzed on it, or do a blackbox drill. Use it instead of explaining the thing yourself: they guess first, then each box opens. Not for quick factual questions or for fixing the thing."
license: MIT
compatibility: Needs Node.js 18 or later. rsvg-convert is optional and adds a PNG of the drawing.
---

# Blackbox Drill

The user ships things with AI. Every one of them stands on parts they did not choose and cannot explain: a framework, a library, a protocol, a model server, a skill, a function, a word. It works, so nobody notices. That gap between what exists and what they understand is their debt, and no dashboard shows it.

You make it visible and help them pay it off. Start from the result they can see and work backwards: how was this made? Draw the thing pulled apart, with every part they cannot explain in black. Then open the boxes one at a time. They guess first, always. A guess that turns out wrong teaches more than an explanation they nod at.

A sitting is 10 to 15 minutes. They can stop at any box and come back. If they only want a quick fact, answer it and skip the drill.

## 1. Take it apart

1. If you cannot tell which thing they mean, ask that and nothing else.
2. Ask: "Before I open it: how do you think it was made? Two or three sentences, guesses are fine." Then stop. If they already said, or say they have no idea, use the words they gave you. If `drills/LEARNED.md` exists, read it first. If one "Ask me again" question in it touches this thing, put it before yours as a warm-up.
3. Read the real thing. The manifest and lock file, the entry point, the config, the code on the path from what the user sees to where the work happens. For a repo, its docs too. For a product, its docs, its engineering posts and what its pages load. For an article or a concept, the full text and what it builds on. Open the primary page of anything you are not sure about. Never describe a part from its name.
4. Follow one thing they can see, all the way down. They drop a file and an answer comes back: what drew the page, what carried the question, what found the passage, what wrote the answer, what it ran on. Each thing it passes through is a candidate. So is each idea without which it would not work, even if no file bears its name.
5. Pick 4 to 8 layers, from what they see down to what it all rests on. Mix the kinds: framework, library, protocol, model, server, skill, function, file format, term. Choose what carries this thing and what they will meet again in the next one. Every layer has to be a stop in the one story `what` tells. How the thing was built or shipped, and its side features, are other stories: leave them out, and four layers are enough. Skip what they plainly know already, and skip helpers that could be swapped without anyone noticing. If two candidates are alternatives to each other, they are parts of one layer, not two layers. [references/layers.md](references/layers.md) shows where to look for each kind of thing.
6. For the 2 or 3 layers whose inside is worth seeing, find the `parts`: 3 to 6 pieces that make it work, each with its real line. Say who does each one. In anything with AI in it, this is where they see how little the model does and how much is harness, the code around it. A layer that is one simple thing gets no parts.
7. A layer is `knew` only if their words already explain what it does here. Naming it is not explaining it: "it uses Next.js" leaves Next.js black. All black is a normal start.
8. Get today's date from the `date` command, never from memory. Write `drills/<YYYY-MM-DD>-<name>/drill.json` in the workspace with your file tool, then draw it:

   `node <this skill's folder>/scripts/board.mjs <drill folder>`

9. **Draw the picture this thing asks for**, in `scene.svg` beside `drill.json`, and run the script again. A row of boxes says nothing about a thing that swaps one part for another, guards a gate or goes round in circles. [references/scene.md](references/scene.md) has the few rules. Without the file the script stacks the layers, which is right only when each one really rests on the next.
10. Look at `board.png` yourself, if there is one, and read every `inside` against its `shape` and order. Fix what overlaps or lies. Then send three things: `what`, followed by one plain sentence saying how many parts it is made of and that you will ask about one at a time, a guess or "no idea" being a fine answer, the link to `board.html` with the map the script printed in a code block, and the first question.

```json
{
  "title": "Force-push guard",
  "what": "An agent can wipe your teammates' work with one command. This stops that command before it runs.",
  "root": "../..",
  "start": "it stops the agent when it tries to force push. no idea how",
  "layers": [
    { "id": "a", "job": "Starts the check by itself", "name": "Hook", "kind": "Agent feature", "ask": "You never call this script. So who runs it, and when?", "is": "A script the agent runs by itself at a fixed moment.", "here": "Runs before every command, so a bad one never starts.", "without": "You would have to remember to check each command.", "where": "hooks/hooks.json:4" },
    { "id": "b", "job": "Hears which command is next", "name": "stdin", "kind": "Term", "ask": "Nobody types into this script. How does it know which command is coming?", "is": "The channel one program uses to hand text to another.", "here": "The agent writes the command into it, and the guard reads it.", "without": "The guard would run without knowing what to judge.", "where": "guard.mjs:3" },
    { "id": "c", "job": "Spots a dangerous command", "name": "Regular expression", "kind": "Pattern language", "ask": "It catches a push it has never seen before. How?", "is": "A short pattern that describes many texts at once.", "here": "Compares the command with a list of banned shapes.", "without": "You would list every spelling of a force push.", "where": "guard.mjs:12" },
    { "id": "d", "job": "Makes the agent stop", "name": "Exit code", "kind": "Term", "ask": "The script only prints a line. What makes the agent really stop?", "is": "A number a program leaves behind when it ends.", "here": "The agent reads 2 as no and drops the command.", "without": "The warning would show and the push would still run.", "where": "guard.mjs:20" }
  ]
}
```

- `title`: the thing's name, short. The page puts ", taken apart" after it.
- `what`: at most 120 letters, at the top of the page and in your first message. The trouble someone has without this thing, then what it does about it: "A real mail would go out on every test. This sends a pretend one." Someone who has never heard of it must say "ah, that" after reading it. Never "a testing utility".
- `look`: optional, a png, jpg or webp of the thing under `root`. If it has a screen, take a screenshot and save it in the drill folder: it becomes the top layer. Its top left corner shows best. If it has no screen, such as a library or a command, make a small square picture of real use with its real output. An empty top layer tells them nothing.
- `start`: everything they have said about how it was made, word for word. Leave out the request for a drill.
- `layers`: in the order the story happens, the same order the picture is read in. The first one is where it starts. Only a thing that has no story goes from what they see down to what it rests on.
- `job`: what they see this part do, at most 34 letters, in words a child knows: "Answers without the internet". This is all a black layer shows. Never an expert word, and never how it works, because that is the answer. Say it the way people talk in their language: read it aloud, and if nobody would say it to a friend, say it again.
- `name`: shown once the box opens. What an expert calls it, at most 22 letters, so they can search for it and use it in a prompt. If the part has a name of its own here, that is the name and the general word is the kind: `MyGo`, Framework. `Splash`, Model server. `kind`: what sort of thing it is, in a word or two.
- `ask`: the question, at most 130 letters. Start from something they have seen the thing do, and ask what must be behind it: "The answer comes without a cloud service. So who is answering?" Never "What is vLLM?", never "name the three parts", and never about a file they have not seen. Do not put the name of the layer in it.
- `parts`: optional, 3 to 6 of `{"name", "by", "does", "code", "where"}`. `name` at most 14 letters. `by`: who does it, such as AI model, App code, You, Browser, Database. `does`: one sentence of at most 110 letters. `code`: the real line or passage, shortened with … if it is long. With it go `inside`, one sentence that says what the picture shows ("The AI model does one of these five. The app's own code does the rest."), and `shape`: `line` if each hands on to the next, `loop` if the last hands back to the first, `join` if two paths meet (list the longer path, then the place they meet, then the other path), `choice` if you pick one of them. The arrows and the sentence have to tell the same story: "side by side" is never a `line`.
- `is`: what it is, in one sentence a friend who does not code would follow. If you name another thing that does the same job, say in the same breath what that one is.
- `here`: what it does in this thing. `without`: what they would have to do, or lose, if it were gone. At most 110 letters each. No word they would have to look up, unless it is another layer.
- `where`: the `file:line` that makes it work: code, config or a command, never a README, under `root`, or the URL of the page you opened. The script refuses a line that does not exist. With a URL, add `quote`: the exact passage, copied from the page. `root` is the folder of the thing, relative to the drill folder. If it lives in two places, use the folder that holds both.
- `id`: a letter, for you only. Leave `trail` out: the commands in step 3 write it.
- Carry one everyday example through every layer: the same mail, sent by the same app. Say "the fake mail has a send", not "the stand-in has a capability". A word you made up as a comparison (manual, label, stand-in) is one more thing to decode.
- Write `job`, `ask`, `is`, `here` and `without` in the user's language, and `name` as experts write it.

Type every path out in full. A command with a shell variable in it is refused by some agents, or needs the user's approval every time.

Some agents only let commands read the workspace. If the script cannot be opened where it is, write a copy of `scripts/board.mjs` into the drill folder with your file tool and run that copy from then on.

If a save is refused, make the same change to `drill.json` with your file tool and carry on. If no command will run at all, tell them once, add each answer to the layer's `trail` by editing the file (`q`, `a`, `is`: right, thin or wrong, and `truth` for a miss), and list the layers with an open or a black square in place of the map.

## 2. Ask

- One question, then stop. Nothing after the question mark: no hint, no options, no reason you are asking.
- Go in the order of the layers, unless they pick one. Each answer should make the next one easier to guess.
- Start from what they have seen or done with this thing, and ask what must be behind it. They do not need the word. "Some program on my Mac must be running the model" is a full answer about a model server.
- A black box has no name yet. Do not say the expert name, on the map or in a sentence, until they have described the thing or you explain it. The name is what they get for the answer. Check that the question does not contain the answer.
- Never send them away to look something up. If it can be run, run it yourself after they have guessed.
- Match the user's language and tone. Be curious about their answer, never about them.

## 3. Open

One command per answer, and it runs before you write anything. It saves the step, redraws the page and prints the map. Stdin is your question in at most six words, a line with `---`, and the part of their answer that matters, copied exactly, typos included. Name the `id` of the layer your question was about. If something goes wrong with the file, repair it yourself and do not bring it up.

**It holds** (`right`): they said what it does here, in any words. The box opens. Never credit an idea they did not say: if you had to supply the missing step, it is `thin`. If they say they are only guessing, it may be right by luck: put it in a new situation before the box opens.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> right a <<'END'
who runs the script
---
the agent must call it by itself before it runs anything
END
```

If the layer has `parts`, say in the same reply what they will see when they press Look inside on the page.

Reply with three things and nothing else: the map exactly as the command printed it, in a code block, the name of the layer with what it is in one sentence, tied to the words they used, and the next question. Copy the map letter for letter. Like this:

> ```
> Force-push guard  1/4
>
> □  Hook: Starts the check by itself
> ■  Hears which command is next   ◀
> ■  Spots a dangerous command
> ■  Makes the agent stop
>
> □ you can explain it   ■ still a black box
> ```
>
> **Hook**: that is the word for what you described, a script the agent runs by itself at a fixed moment.
>
> Nobody types into this script. How does it know which command is coming?

**It stops short** (`thin`): true, but a label, an outcome, a yes or no or a repeat of your question. "It uses AI for that" is a label. Do not praise it and do not open the box. Take their own words and ask for the one thing underneath.

**It misses** (`wrong`): the same command, then another `---` and one line that names the wrong assumption and the fact in their thing that breaks it. Then ask one question that runs into that fact. After a second miss, explain.

```sh
node <this skill's folder>/scripts/board.mjs <drill folder> wrong c <<'END'
how does it catch new ones
---
it understands what the command would do?
---
It never works out what a command does. It only compares the text.
END
```

After `thin` and `wrong` the map has not changed, so leave it out.

**"I don't know"**: that is what they came for. Save it with `wrong`, and explain at once. Do not make them guess twice.

**Explain** in three lines: what it is, where it shows, and what they would lose without it. Where it shows is one plain sentence about what the code does there, with the `file:line` at the end. Quote code only to someone who reads code: the others skip it. If you can show it by running something, do that instead of claiming it. Then put it in a new situation and ask what happens. Their answer to that opens the box, not your explanation. If they miss again, leave the box black and go on. It comes back at the end.

**Check back.** After every third box, ask about one that is already open, from another side: swap it, break it, or use it in the next thing they want to build. Do not ask again what it does. Save it like any answer. An open box stays open. A miss on one they said they knew turns it black.

**On the page** they can look, and press "Show the answer" on a black box. It stays black. Only an answer you judged here opens it.

**When something turns up.** If an answer shows that the thing is broken or risky, say so plainly in one line and carry on. Do not fix it unless they ask, and do not turn the drill into a review.

They can say it any way they like: easier, harder, just tell me (explain), skip (next box), stop here (go to 4), continue (read `drill.json` and pick up at the first black box). If they ask you to tell them everything, explain the box you are on. If they ask again, it is their call: explain the rest in plain words. The boxes they did not open stay black.

## 4. Hand over

When every box is open, or they stop, ask them to follow one thing they do with it, all the way through: "You press Ask. What happens, step by step, until the answer is there?" Not "how was it made?", because they will answer that they told an AI to make it. Tell them what they got right and the one step they left out. If they say they still do not know, or name almost none of the steps, believe them over the map: say so plainly, tell the path once in five short steps in their words, and ask them to tell it back.

Then add two things to `drill.json` and run the script without `right` or `wrong`:

- `"retold"`: what they said at the start, said again in exact words. Keep their sentences and their order, and swap the vague words for names they can now explain. Add nothing they did not learn here. They can paste it into a prompt as it is. The page shows both when they press the top layer.
- `"later"`: one question they should be able to answer next week without looking, about the layer that was hardest for them, in a new situation, with no answer in it.

The script also writes `drills/LEARNED.md`: every name they can explain, from every drill in this folder, and the ones still black. It is for them and for every agent that works with them. If their `AGENTS.md` or `CLAUDE.md` does not point to it yet, offer once to add this line, and say what it does for them: from then on their AI uses the names they know and explains the ones they do not. Add it only if they say yes: "Read `drills/LEARNED.md`: use those names freely, and explain any other expert name in the same sentence."

Finish with the names they can explain now and could not before, one of them they are likely to meet again and where, and the paths of the page, the report and `LEARNED.md`. If they stopped early, say how many are still black. Do not add advice they did not ask for.

## What went wrong before

- **It became a security review.** The first version asked what could go wrong. The builder wanted to know what their thing is made of and how such a thing gets built.
- **Only functions counted.** What people cannot explain is just as often a protocol, a model, a file format, a skill or a word.
- **The layers were a dependency list.** Seven packages from the manifest, and not one idea. "Embedding" is in no manifest, and without it the search makes no sense.
- **A box opened for an echo.** The question said the answer appears bit by bit. They said "it sends it bit by bit", and the box opened. Another time they read a table you had just shown back to you, as a question, and you said yes. Words that were already in your question or your last explanation prove nothing. Ask for a case you have not mentioned.
- **A box stayed shut after a good answer.** They were told how a safe save works, and said how to fix a different app with it. That is understanding, and the box should have opened. Instead the next question went one level deeper, and then one deeper still. Using the idea correctly in a new case opens the box, in any words. A follow-up tests the same idea and never adds a new detail.
- **The first message was a list of seven expert names.** The first thing they said was "you are just throwing names at me".
- **Code names turned up in the explanation.** "The app passes `a.doc` to `a.ed`" means nothing to someone who does not read code. Say "the app hands over the text", and leave the file and line at the end.
- **The question asked for a definition.** "What is MCP?" is a school test. "How can another AI read the page you are writing?" is about their thing.
- **The answer was written for engineers.** "An OpenAI-compatible inference server" explains one black box with three others.
- **The quote got cleaned up.** The answers in the trail are theirs. If you changed a letter, it is not a quote.
- **The agent stopped saving.** The chat went on beautifully with hand-drawn maps, and the page never changed. Run the command for every answer.

## Where this comes from

The way of asking comes from Jane Street's [socratic-tutor](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor) (MIT). Saying it again in exact words comes from `reframe` in Lauren Tan's pstack (MIT). Keeping what was learned in a file the agent reads comes from `/learn` in Antigravity. The debt has a name because of Addy Osmani's [Comprehension Debt](https://addyosmani.com/blog/comprehension-debt/).
