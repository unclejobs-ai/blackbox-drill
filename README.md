# Blackbox Drill

**Your AI built it. Know how it works.**

<p align="center"><a href="https://unclejobs-ai.github.io/blackbox-drill/"><img src="docs/cover.png" width="720" alt="The front page: Your AI built it. Know how it works. The install command, with drawings of a sign-in, a container and what an agent reads first."></a></p>

```sh
npx skills add unclejobs-ai/blackbox-drill
```

Run it in your project’s folder, then tell your AI: “It keeps asking me who I am. Blackbox.”

- **It says it’s fixed. It isn’t.** [See what decides who you are](https://unclejobs-ai.github.io/blackbox-drill/pain/signed-out/article.html)
- **Someone asks how it works.** [See how a password is checked](https://unclejobs-ai.github.io/blackbox-drill/pain/password/article.html)
- **It works for me, nobody else can open it.** [See why they are kept out](https://unclejobs-ai.github.io/blackbox-drill/pain/only-me/article.html)

It does not repair your code, does not judge safety, and can be wrong; every article ends with what was read and run.

You need [Node.js](https://nodejs.org) 18 or later and a coding agent that works on your files; so far tried on a Mac only.

<details>
<summary><b>Install by hand</b> (Claude Code, Codex, Antigravity, Cursor)</summary>

<br>

Copy `skills/blackbox-drill` into your agent’s skills folder:

| Agent | One project | Everywhere | Call it by name |
| --- | --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | `/blackbox-drill` |
| Codex | `.agents/skills/` | `~/.agents/skills/` | `$blackbox-drill` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` | say “blackbox drill” |
| Cursor | `.agents/skills/` | `~/.agents/skills/` | say “blackbox drill” |

Codex needs a writable workspace. For Antigravity, copy the folder instead of linking it.

</details>

[MIT licence](LICENSE)
