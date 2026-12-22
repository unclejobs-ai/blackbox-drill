# Finding the layers

Follow one thing the user can see, from the screen down. At each step ask: what must be there for this to work?

| They have | What usually holds it up |
| --- | --- |
| Web app | the framework that draws and routes · where the code runs (browser, server, edge) · how data travels (fetch, JSON, streaming) · where it is kept (database, storage) · who is allowed (session, key, policy) · what puts it online |
| App with AI in it | how the question reaches a model (API, SDK) · what runs the model (vLLM, Ollama, a cloud) · the model and what its name says (size, experts, bits) · how it finds the right text (chunks, embeddings, vector search) · how it uses tools (tool calls, MCP) · why the text arrives word by word |
| Agent skill or plugin | what makes it start (the description) · what is loaded when · the scripts and programs it runs · the checks that stop a bad result · what is left to the model alone · what the agent may do without asking |
| Automation or script | what starts it (cron, webhook, hook) · how programs hand things to each other (stdin, exit codes, JSON) · where secrets live · what happens on a second run |
| Repo | the one idea it is built on · the pattern that shapes its folders · the library it could not exist without · how it is built and shipped. If it holds only text, its trigger, its rules, its loop and what it saves |
| Product they did not build | what its pages load · what its engineers have written about it · the protocol or file format it speaks · what it rents from others |
| Article or concept | the idea it rests on · the older idea it replaces · the terms it uses without explaining · the evidence it stands on. Ways to do the same thing are one layer with a `choice` inside |

## From what they see to a question

| Layer | Weak | Better |
| --- | --- | --- |
| Embedding | What is an embedding? | You asked about "refunds" and it found a page that only says "money back". How? |
| Model server | What does vLLM do? | The model is one big file on your disk. What turns it into something that answers? |
| Streaming | Why does it use SSE? | The answer appears word by word. What would you see if it did not? |
| MCP | What is MCP? | Your coding agent searches the same PDFs, and you never built it a screen. How does it get in? |
| Framework | Why Next.js? | One folder holds both the page and the code that reads your files. What lets them live together? |
| Skill | What is a skill? | You said "drill" and the agent knew eleven steps. Where were they a second ago? |

## How deep to go

Stop where the thing stops being special. Everything rests on electricity in the end. If a layer would be the same under any app they could name, leave it out, unless they asked about it.
