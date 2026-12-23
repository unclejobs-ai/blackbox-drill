# Blackbox Drill

**Your AI built it. Know how it works.**

It says “fixed”. It isn’t, and you can’t tell it where to look. Blackbox Drill draws what your AI built and takes you down to the line of code that does it.

Take signing in. This is what goes on behind the screens you know:

<p align="center">
<a href="https://unclejobs-ai.github.io/blackbox-drill/login-poster/"><picture><source media="(max-width: 700px)" srcset="docs/login-poster/readme-phone.png 2x"><source srcset="docs/login-poster/readme-wide.png 2x"><img src="docs/login-poster/readme-wide.png" alt="You signed in yesterday. How does the site still know you today? Yesterday mina types her name and password. The site scrambles what she typed and compares it with the scramble saved when she joined. The page says Hello, mina. The site tears a ticket: one half goes to this browser, the site keeps the other beside her name. Next morning on the same laptop the page still says Hello, mina: the browser’s half fits the site’s half. On a phone the same address asks to sign in again: this phone holds no half of the ticket."></picture></a>
</p>

<p align="center">The screens are drawn; the numbers and letters come from one test run of a small sample app, not yours. <a href="https://unclejobs-ai.github.io/blackbox-drill/login-poster/">The full poster, with “When it goes wrong”</a></p>

Claude Code, Codex, Cursor and Antigravity are AI programs that work on a project’s files on your computer. If you use one, ask it to run the line below, or type it yourself in a terminal (the window for typed commands; on a Mac, the app named Terminal) opened in your project’s folder:

```sh
npx skills add unclejobs-ai/blackbox-drill
```

It needs your app’s files in a folder on your computer and Node.js 18 or later, which you can get at [nodejs.org](https://nodejs.org). We have only tried it on a Mac. If you only chat with an app builder in your web browser, do not count on it working: we have not tried it there, or on files downloaded from one.

Then ask your AI in your own words and end with the word “Blackbox”: “It keeps asking me who I am. Blackbox.” It is made to explain, not to change your app, and its page goes in a folder of its own.

## Sound familiar?

Three things people wrote. Below each: what you could ask, and what you get back. The pictures were made from a small sign-in site that we ran; “mina” is its test user.

### It says it’s fixed. It isn’t.

> “When there's a bug to fix I just type it into the LLM and pray and hope that it will be able to solve it, because if it can't, I'm screwed.”
> <br>[zmmmmm, on Hacker News](https://news.ycombinator.com/item?id=46189055) (“LLM” is the AI)

**You ask:** “After I sign in it still says ‘Who are you?’. Blackbox.”

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/pain/signed-out-lines.png">
  <img src="docs/pain/signed-out.webp" width="486" alt="A sign-in drawn as a map: your browser, your site, a list of tickets. One press on “Your site” shows the three lines that decide who you are.">
</picture>
</p>

**You get** the line where your name is decided: no ticket from your browser, or a ticket the site can’t find.

**Now you can** tell your AI which half to check: “Is my browser sending the ticket?” [Read the whole article](https://unclejobs-ai.github.io/blackbox-drill/pain/signed-out/article.html)

### Someone asks how it works. You open the chat.

> “No one could explain how it really worked”
> <br>[kren87, about a team’s AI-written code, on Hacker News](https://news.ycombinator.com/item?id=49406419)

**You ask:** “A customer asks how we keep passwords. Blackbox.”

<p align="center"><img src="docs/pain/password/map.svg" width="420" alt="You type a password, the site scrambles it, and compares the scramble with the saved one: same, signed in; not the same, turned away."></p>

**You get** this: the site keeps a scramble of the password, not the password.

**Now you can** answer the customer. The article also points at one thing to fix first: the test user’s password is written in the code. [Read the whole article](https://unclejobs-ai.github.io/blackbox-drill/pain/password/article.html)

### It works on your computer. Then other people need it.

> “Prod is still broken. You still don’t understand the code.”
> <br>[teeray, on Hacker News](https://news.ycombinator.com/item?id=49491199) (“prod” is the live site)

**You ask:** “It works for me. Nobody else can open it. Blackbox.”

<p align="center"><img src="docs/pain/only-me/map.svg" width="285" alt="Your browser reaches your site inside your computer. A friend’s phone cannot get in."></p>

**You get** the reason: your site only lets your own computer in. The article also says to check where your list of users is kept.

**Now you can** check before going live: who may come in, and whether your list of users survives the move. [Read the whole article](https://unclejobs-ai.github.io/blackbox-drill/pain/only-me/article.html)

## What it does not do

- **It does not repair your code.** It shows where to look. You or your AI make the change.
- **It does not judge whether your app is safe.** Finding one thing to fix is not a safety check.
- **It can be wrong.** An AI writes the words and draws the map. When you give it your project, a built-in check makes sure the files and code lines it quotes are really there. It does not check what is said about them.

**To check it:** every article ends with what was read and run, and what was not. Open the line it names. Then try it: sign in, or ask your AI to show you the same thing happening.

**It may not fit your tool.** The command installs it into the four coding AIs named above. We have not tried it inside app builders that live only in a web page.

**Don’t use it** for a quick fact, or when you only want the bug gone and don’t care why.

## Next to what you may already use

- **Asking your AI to “explain this code”:** quick and often good. On our sign-in site, one model wrote about [500 words on the whole file](docs/pain/explain-this-code.txt), for someone who reads code. Blackbox Drill gives a picture you press.
- **[DeepWiki](https://docs.devin.ai/work-with-devin/deepwiki):** writes a wiki with diagrams for a repository. The free version reads public GitHub repositories, so we could not try it on our sample site, which is not published yet.
- **[Code tours](https://github.com/microsoft/codetour):** a person records a walk through the code, step by step. Good when someone who knows the code has time to write it.

## More pictures, each made with the skill

- [How does my site know it’s me?](https://unclejobs-ai.github.io/blackbox-drill/login/)
- [What is under my app in its container?](https://unclejobs-ai.github.io/blackbox-drill/container/)
- [What did my agent read before I typed a word?](https://unclejobs-ai.github.io/blackbox-drill/context/)
- [How does my PDF app find the answer?](https://unclejobs-ai.github.io/blackbox-drill/pdf/)
- [Can I sell an app built on this code?](https://unclejobs-ai.github.io/blackbox-drill/licence/)

## Install

The command is at the top of this page. Then tell your agent what you don't understand: a project, a tool, or just a link.

```text
An AI built this and I don't know how it works. Blackbox.
```

You need [Node.js](https://nodejs.org) 18 or later. An article takes the agent several minutes, longer when there is something to run.

<details>
<summary><b>Install by hand</b> (Claude Code, Codex, Antigravity, Cursor)</summary>

<br>

Copy `skills/blackbox-drill` into your agent's skills folder:

| Agent | One project | Everywhere | Call it by name |
| --- | --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | `/blackbox-drill` |
| Codex | `.agents/skills/` | `~/.agents/skills/` | `$blackbox-drill` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` | say "blackbox drill" |
| Cursor | `.agents/skills/` | `~/.agents/skills/` | say "blackbox drill" |

- **Codex:** the workspace must be writable, because the article is saved as a file.
- **Antigravity:** copy the folder instead of linking it. Its commands can't follow a link out of the workspace.

</details>

## What you get

One article about the one thing you asked. Addy Osmani calls the gap it closes [comprehension debt](https://addyosmani.com/blog/comprehension-debt/): what your system does that nobody understands.

Inside it, one map and a short walk through it:

- **The whole thing on one map.** Real parts, real names, and what travels between them. Numbered steps say where to begin.
- **One part at a time.** As you scroll, the map moves to the part you are reading about and the rest fades. On a phone, Play walks you through it.
- **Down to the real line.** Press a part and go into it: what is inside, which file, the lines that decide with one real input and output, and the reason it works. Esc brings you back up. What you opened keeps its colour, the rest turns dark: that is your gap. Where the page ends, “Drill here” copies one sentence for your agent, and it adds the next depth.
- **A few plain words** for each: what it does here, and what to check or watch out for. Then a link to the official page.
- **The same map as files:** `map.drawio` to change, and `map.svg` and `map-3d.svg` to paste into your docs.

It is one HTML file at `blackbox/<name>/article.html` that works offline, with the map files beside it. It can name files and values from your project, so look before you share it. What you opened and settled stays in your browser.

| Bring | Read about |
| --- | --- |
| Something an AI built for you | what draws it, what carries your data, what runs the model |
| A skill, a hook or an MCP server | what makes it start, what the model does and what the code around it does |
| A repo, a tool or a product | the idea it is built on, and what it could not exist without |
| An article or a concept | the ideas it rests on, and the terms it uses without explaining |

It writes in English unless you ask for another language.

## How it stays honest

The agent reads the code and docs first, and runs the thing when that is safe. It is told to use only what it saw. Every article ends by saying what was read and run, and what could not be checked. It is still written by a model, so follow the link before you rely on a number.

## Development

```sh
node tests/article.mjs
```

It checks that sound articles render, that broken ones are refused with a reason, that a drilled line is the line in the code, and that hostile text stays text. `node docs/build.mjs` rebuilds the front page and every example. To add one, put its `article.json` where the list at the top of that file says. The three sign-in articles in `docs/pain/` are built one by one with `article.mjs`; their sample site is `docs/pain/app.mjs`.

## Thanks

The map is laid out by [ELK](https://github.com/kieler/elkjs) (EPL-2.0), which ships unchanged in `skills/blackbox-drill/scripts/vendor/`.
