---
language: en
stream: posts
title: "I Let My AI Read Years of My Chats to Learn My Voice - Then Had to Delete Almost All of It"
slug: blog-writer-mymessages-ai-utils
date: 2026-12-12
extra:
  image: static/posts/covers/posts-blog-writer-mymessages-ai-utils.png
  mermaid: true
tags: ai, mcp, mymessages, ai-utils, privacy, skills, rust
description: How I wired the mymessages MCP into my agent, turned it loose on years of my own chat history to learn how I write, and then caught a privacy mistake before any of it reached the public blog-writer skill.
---

I almost published my own private chats.

It started with a tempting idea: my agent already has a read-only MCP over years of my WhatsApp, Telegram and SMS history - so why not let it read how I actually write and teach the blog-writer skill to sound like me? The answer took one MCP server, one small repo of skills, and one uncomfortable moment where I had to delete most of what I had just written.

## Where this came from

Two older pieces of mine meet here. [mymessages](projects-mymessages.html) is my local-first messaging vault in Rust - it indexes WhatsApp, Telegram and SMS into SQLite with full-text and vector search, and it speaks MCP natively. [ai-utils](projects-ai-utils.html) is where I keep reusable skills; I wrote about it in [Building ai-utils](posts-ai-utils-engineering-checklists.html). This is the story of putting them together - and of the rule that came out of it.

## The problem

The blog-writer skill I had was competent but generic: it knew the site, the bilingual rules, the linking rules, but its "voice" section could have described any developer. What I wanted was my fingerprint - the way I open with a concrete moment, admit when something is hard, get curious about the *why* behind a tool, and quote a number instead of an adjective.

The obvious source is my own writing. And the obvious place to find it is the vault. The catch: a chat history is not a style guide. It is also names, families, employers, jokes, complaints and a lot of things that were said to a few people and should stay with those few people.

## The attempts

**1. Install the MCP.** mymessages already exposes a read-only MCP endpoint (`POST /v1/mcp`) next to its REST API, and its own docs show the config for every client. In ai-utils I wrote one script that registers every MCP server I use into OpenCode and Antigravity through their own CLIs, plus one `mise` task that installs all MCPs and all skills in one go:

```bash
mise run install   # -> install-mcp.sh + install-skills.sh
```

Checking it was alive was the first nice surprise: a single `get_vault_stats` call over the MCP came back with **1,198,951 messages across 3,324 chats**.

**2. Find the right groups.** `list_chats` with a company or project name found the old work groups and direct chats with former colleagues. Then `search_messages` with `is_from_me: true` and a `chat_id` returned only *my* messages - exactly the material I wanted.

**3. Extract the patterns, not the messages.** Reading a hundred or so messages per chat, the fingerprint was easy to see: I start from a lived moment, not a definition; I say when something was annoying or hard; I like the economic or human angle; I criticize arguments, not people; I congratulate and thank people by name; and I trust numbers. That list became a new "style" section in the skill.

**4. The part that went wrong.** To make the style section feel real, I pasted short quotes from those chats as examples - a joke about a former employer, a line thanking a team, a group's name. I even listed the groups I had searched. It felt like flavor. It was not: ai-utils is public, and those lines were not mine to publish - some were in groups with dozens of other people, some mentioned colleagues and families by context.

The fix was a full pass over the file: every quote and every workplace or group name removed, the traits rewritten in general terms, and the group list dropped from the skill entirely. Then a repo-wide grep to be sure nothing was left:

```console
$ grep -rn '<personal terms>' --exclude-dir=.git .
clean: no personal quotes or workplace/group names
```

**5. Write the rule down.** A cleanup fixes the file. A rule fixes the habit. In `AGENTS.md` of ai-utils I added, right under the secrets rule: this repository is public, so never paste content from private sources - chat history, vault exports, session logs - including verbatim personal messages, colleague or family names, group names, phone numbers or chat ids. Describe the idea in general terms instead. When in doubt, paraphrase or leave it out and ask.

## The flow that finally worked

```mermaid
flowchart LR
  V[(mymessages vault)] -->|"search_messages is_from_me"| A[agent]
  A -->|"extract traits"| S[blog-writer skill]
  H[AGENTS.md] -->|"public repo rule"| A
  S --> G{"grep for private terms"}
  G -->|clean| P[publish]
  G -->|"found"| R[remove and paraphrase]
  R --> G
```

The vault feeds the *understanding*, the skill keeps only the *traits*, and the rule plus a grep gate what can be published.

## What I learned

- **An MCP server is the right shape for this.** Read-only tools over my own data, typed arguments like `is_from_me` and `chat_id`, and no need to export anything to a file - the agent queries exactly what it needs.
- **Mining private data is fine; publishing it is not.** The mistake was not reading my chats. It was copying the texture of them into a public file.
- **Generalize examples.** "I quote numbers" teaches the style; the actual number from a private conversation does not.
- **Write the rule next to the code.** A checklist item in `AGENTS.md` is worth more than a good intention after a cleanup.
- **Verify with a search, not with memory.** I thought the file was clean twice before it was.

## What's next

The blog-writer skill now describes the voice without a single private line in it, and every skill in ai-utils goes through the same public-repo rule before it ships. Next I want a tiny check in `mise run lint` that flags suspicious patterns - phone numbers, chat ids, `@lid` ids - in Markdown, so the grep is automatic instead of something I have to remember.

The code lives in [ai-utils](https://github.com/rodvieirasilva/ai-utils) and the vault in [mymessages](https://github.com/rodvieirasilva/mymessages); the project pages are [ai-utils](projects-ai-utils.html) and [mymessages](projects-mymessages.html).

The follow-up reflection is [My Bot Summarized 12,000 Group Messages in 30 Seconds — and Changed How I See Private Chats](posts-private-chats-are-a-social-network.html), after I saw how fast an agent on my phone could profile entire group chats from the same vault.
