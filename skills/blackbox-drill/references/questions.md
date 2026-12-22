# Finding the questions

## From their words to the black box

Waitlist page: "people type their email, it gets saved in supabase, and I look at the list there".

| They said | It holds only if | So ask |
| --- | --- | --- |
| people type their email | the person typing owns that address | Is the address really theirs? |
| it gets saved | the database is awake when they press the button | What happens to a signup if nobody visited for a week? |
| I look at the list there | nobody else can | Who else can open the list? |
| (never mentioned) | people know what they agreed to | What did you promise the people on the list? |

An article: "smaller teams ship faster". It holds only if the teams compared did the same kind of work. So ask: whose teams were these, and do they look like yours?

A repo: "it syncs my files". It holds only if two edits never meet. So ask: you change a file on two laptops. Which one survives?


## When a claim gives you nothing

What builders can explain is what they see. What they miss is mostly here. Keep only the ones that exist in this thing.

| They have | Look here first |
| --- | --- |
| Agent skill | what makes it start, and what makes it not start · what loads into every chat · rules that vanish when it is not loaded · scripts it runs without asking |
| Hook or guard | what it never sees · how it decides · what happens when it crashes |
| Web page or app | what a visitor can read in the source · who is allowed to read and write the data · what happens when the same thing is sent twice · what it says when it fails |
| API or automation | where the key lives · what a second run does · what is lost when it stops halfway · what it costs when it is called a thousand times |
| Agent or prompt | what it always sees · which tools it can use without asking · when it stops · who checks the result |
| Data or spreadsheet | what one row means · how rows are matched · which rows are dropped without a word |
| Anything with real users | what its plan pauses or deletes · what the host's terms forbid · what people must be told and can undo · who notices when it stops |
| A repo they use or fork | the one idea it is built on · what it leaves to you · where you would change it · what the licence asks · what it does badly on purpose |
| A product they use, sell or copy | what it really sells · where the data goes · what it depends on · where the money comes from · what is hard to copy |
| An article or a paper | the claim everything rests on · what the evidence covers and what it does not · what the author has to gain · where it stops being true for them |
| A concept | the problem it was made for · what it costs · the nearest thing it gets confused with · when not to use it |

## Seven ways to ask

| Move | Example, for a guard that blocks dangerous commands |
| --- | --- |
| Predict | Your agent types `rm -rf build`. What does it see next on its screen? |
| Remove | (show one line) This line is gone. Which command gets through that did not before? |
| Move | Put this check after the command instead of before. What is it still good for? |
| Order | Two rules match the same command. Which one answers? |
| Bad input | The guard is handed something it cannot read. Does the command run? |
| Why both | The rules file already says "never force push". Why does this script exist too? |
| Find it | Which line would you change to also block `git clean`? |

Use Predict or Remove for a first question. Keep Bad input, Why both and Find it for the push.

## Fixing a weak question

| Weak | Why | Better |
| --- | --- | --- |
| What does the hook do? | They can repeat the word back | Your agent types `rm -rf`. When does your guard see it? |
| It blocks before running, right? | Yes or no, and it says the answer | Same question as above |
| Where do the rules live, and why there, and what if they are missing? | Three questions | Ask the last one |
| Why does `policy.mjs:30` call `detect` after `legacyCheck`? | Only someone who read the code can answer | Someone hides `rm` inside quotes. Does the word list still catch it? |
| Imagine 10,000 rules… | Not their thing | Yours has 9 rules. Which one runs first? |

## After a miss

They said the guard "undoes" a bad push.

- **First miss, narrower:** "At the moment your guard says no, has GitHub received anything yet?"
- **Second miss or "I don't know", three lines and the real code:**

  > Your guard never undoes anything. The agent asks for permission before each command, and your script answers. A no means the command never starts.
  >
  > `"PreToolUse": [{ "command": "node guard.mjs" }]`

  Then a new situation, not a repeat: "You type the same push yourself, without the agent. Does your guard answer?"
