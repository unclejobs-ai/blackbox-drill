# Parts and questions

## Where the parts are

Look for these first, then keep only the ones that exist in the user's files.

| They built | Parts that usually matter |
| --- | --- |
| Agent skill | what makes it start · what loads after that · files read only when needed · scripts it runs · rules that must hold even when it is not loaded |
| Hook or guard | the moment it fires · what it is handed · how it decides · how it says no · what happens when it crashes |
| Web page or app | what the browser gets first · where the data comes from · what a click changes · what is still there after a reload · who is allowed in |
| API or automation | what starts it · what it accepts · the call it makes · where the key lives · what happens on failure or a second run |
| Agent or prompt | what it always sees · what it looks up · the tools it can use · when it stops · who checks the result |
| Data or spreadsheet | one row's meaning · how rows are matched · what is calculated · what is typed by hand · what breaks if two people edit |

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
- **Second miss, three lines and the real code:**

  > Your guard never undoes anything. The agent asks for permission before each command, and your script answers. A no means the command never starts.
  >
  > `"PreToolUse": [{ "command": "node guard.mjs" }]`

  Then: "Say that back to me your way."
