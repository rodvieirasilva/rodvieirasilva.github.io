---
language: en
stream: posts
title: "My Bot Summarized 12,000 Group Messages in 30 Seconds — and Changed How I See Private Chats"
slug: private-chats-are-a-social-network
date: 2026-12-26
extra:
  image: static/posts/covers/posts-private-chats-are-a-social-network.png
  mermaid: true
tags: privacy, ai, mcp, mymessages, whatsapp, security, homelab
description: I built mymessages to archive my own chats. Watching my homelab bot summarize years of two group chats in seconds made me realize two uncomfortable things — private messaging is a social network, and most of the messages in my vault are not mine.
---

It took 30 seconds and 8 tool calls. I sent a single message to my self-hosted bot asking it to look through a developer group chat I have been in for years — roughly 12,000 messages spread across nearly 900 active days — and describe how the group talks. Moments later, I did the same in a smaller friends group of about 3,000 messages spanning three years.

Both replies came back uncomfortably good. Patterns, recurring jokes, habits, who cares about what, how each person argues or reacts — distilled cleanly from years of casual conversation I barely remembered having. I laughed for five seconds, and then a much heavier thought landed: *I did this on a spare Android phone as a harmless homelab experiment. Imagine what happens when the person on the other side of the chat has bad intentions.*

## Where this came from

A couple of weeks ago I wrote about [near-instant ingestion in mymessages](posts-mymessages-instant-ingestion.html) — wiring WhatsApp ([waxum](posts-bots-talking-to-bots.html)) and Telegram ([telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html)) into one local SQLite vault with FTS5 full-text search, vector embeddings, and a native MCP server. Soon after, in [I Let My AI Read Years of My Chats to Learn My Voice](posts-blog-writer-mymessages-ai-utils.html), I had my first privacy scare: I pointed an agent at my vault (1.2 million messages across 3,300+ chats) with `is_from_me: true` to study my own writing style, and still had to scrub private context before anything touched my public [ai-utils](projects-ai-utils.html) repo.

Since then, I connected that same read-only MCP endpoint to a lightweight agent running on my [homelab Moto G8 Power](projects-homelab-motog8power.html), right next to the messaging bridges I described in [Compile, Connect, Converse](posts-bots-talking-to-bots.html). Today was the first time I used it inside live group chats to see what the vault could actually synthesize.

That was the moment the name of my own project stopped feeling accurate.

## "mymessages" is mostly not *my* messages

I called the project **[mymessages](projects-mymessages.html)** because I built it for a selfish, completely ordinary reason: I wanted to own a durable, searchable backup of *my* conversations — stored locally as standard Maildir `.eml` files and indexed in SQLite — so switching phones or losing a cloud backup would never erase my history.

Staring at those two group summaries this morning, the obvious truth finally hit me: **an inbox does not only store what I write. It stores everything everyone else sends to me.**

In a one-on-one chat, half the rows belong to the other person. In a twenty-person group chat, 95% of the rows belong to other people. When I back up my account, I am inevitably archiving other people's opinions, bad days, photos, voice notes, complaints, and offhand remarks — things they wrote casually because it felt like talking around a table, not publishing to a database.

## The illusion of the "private" chat

Most people treat social networks and messaging apps as opposite worlds.

On LinkedIn, Instagram, or X, you know you are on a stage. You pause before posting, you avoid sharing your address or your real mood, and you assume strangers and scrapers are reading.

Inside WhatsApp or Telegram, the feeling flips completely. The interface says *end-to-end encrypted*. Messages scroll away in minutes. Conversations feel ephemeral, intimate, almost like speech. People send things in group chats they would never dream of putting on a public profile — work frustrations, family routines, travel dates, financial details, strong political takes, private photos, and half-baked jokes.

**Messaging is still a social network.** It is just a social network with smaller rooms and a much better illusion of privacy.

```mermaid
sequenceDiagram
    participant You as You
    participant Net as E2EE Wire
    participant Peer as Recipient
    participant AI as Vault + AI
    You->>Net: send message
    Net-->>Peer: decrypted copy
    Peer->>AI: archive & index
    AI-->>Peer: search / profile
```

End-to-end encryption does an essential job: it protects your message from your ISP, your Wi-Fi router, and the platform's servers while the bytes are in transit. **It does zero protection once the message lands on the recipient's device.** The moment your message arrives in a 40-person group, 40 different phones hold a plaintext copy on hardware and software you do not control.

You do not know who backs up their chats, who forwards screenshots, who uses a third-party bridge, or who plugged an LLM into their inbox.

## Same tools, very different intents

What shook me today was not how futuristic the technology was — it was how *ordinary* it has become. Nothing in my setup required a zero-day exploit, a data broker, or a server farm. It is a single Rust binary ([mymessages](projects-mymessages.html)), a WhatsApp bridge, an open-source agent, and a spare phone sitting on my desk.

The exact same MCP tools — `list_chats`, `get_chat_history`, `search_messages` — power both completely benign personal utilities and genuinely uncomfortable misuse:

| Capability | Harmless personal use | What someone malicious can do with the same tool |
| --- | --- | --- |
| **Full-history search** | Finding a link, receipt, or technical decision from two years ago | Pulling an out-of-context joke or rant from 2022 to embarrass or pressure someone |
| **Cross-chat correlation** | Searching across work and personal chats for a project detail | Stitching tiny throwaway clues across months (neighborhood, routine, family, travel) into a dossier |
| **Behavioral summaries** | Playful group retrospectives or capturing my own writing habits | Psychological profiling, mapping vulnerabilities, or identifying who trusts whom |
| **Style & tone analysis** | Teaching my [blog-writer](posts-blog-writer-mymessages-ai-utils.html) skill to sound like me | Cloning someone's voice for hyper-convincing spear-phishing or impersonation scams |

When I ran that simple test today, the bot wasn't just doing keyword search. Combining full-text retrieval with an LLM meant it could read between the lines across thousands of messages and infer personality traits, interests, and dynamics that no single message ever stated explicitly.

Before LLMs, archiving a million messages was mostly passive — nobody had the patience to manually read 12,000 old group messages to build a profile of a coworker or acquaintance. **AI collapsed the cost of reading an entire archive to 30 seconds and a few cents of tokens.** That changes the threat model of every chat you have ever joined.

## What this changes for me — as a user and as a builder

I am not deleting [mymessages](projects-mymessages.html). Local-first backups still matter, and owning your own data instead of leaving it trapped inside a proprietary app is still worth fighting for. What changed today is how clearly I see the responsibility on both sides of the screen.

### As someone who sends and receives messages

- **Treat every chat like a social network with a smaller audience.** If a sentence would ruin your week when quoted out of context three years from now, it does not belong in a group chat — and probably not in text at all.
- **Remember who holds the other keys.** Encryption protects the network, not the people in the room. In a group of 30 people, your privacy is only as strong as the least careful device (or the most curious automation) among those 30 endpoints.
- **Care about what you receive, not just what you send.** Everything that lands on your phone becomes part of your local attack surface — photos, documents, voice notes, and other people's secrets sitting in backups you might forget exist.
- **Be deliberate about your online presence.** Small details feel harmless in isolation; indexed and combined over years by an AI, they form a remarkably sharp picture of your life.

### As the author of mymessages

- **Keep it strictly local-first — and watch what leaves the LAN.** Storing SQLite and Maildir locally is only half the story. The moment an AI agent queries my local MCP and sends those snippets to a *cloud* LLM API, private messages just left my network. Using `is_from_me: true` filters, keeping sensitive chats excluded, or running local models for personal-vault queries is not a nice-to-have — it is the next real boundary.
- **Scope what agents are allowed to read.** An agent that helps me check homelab status or search my own notes does not need unrestricted read access to every friend or family chat in the vault. Per-client allowlists and chat-level exclusions belong in [mymessages](projects-mymessages.html) as first-class features.
- **Keep private experiments private.** Even when an experiment is harmless, other people's names, groups, and words never leave the room they were spoken in — and definitely never touch a public blog post or repository.

## What I learned

- **E2EE is transport security, not social privacy.** Once decrypted on the other side, your message lives under someone else's rules, backups, and tools.
- **AI turned passive archives into active intelligence.** Three years of casual chatter used to be noise; now an agent on a spare phone can profile it in half a minute.
- **"My" archive is really a shared archive.** Storing messages sent *to* me carries an ethical duty toward the people who never asked for their casual texts to be indexed by an AI.
- **Harmless demos are the best early warnings.** Seeing how easily my own bot profiled two groups I know well was worth more than a dozen abstract privacy articles.

## What's next

On the [mymessages](projects-mymessages.html) side, this experience pushed two concrete features up my roadmap: **per-token/per-client chat scopes** on the MCP endpoint (so an agent can be restricted to `is_from_me: true` or specific opted-in chats instead of the entire vault) and a **privacy/exclusion list** so sensitive chats never get exposed to LLM tools at all.

If you want the technical backstory behind the vault and the earlier privacy lesson, read [Near-Instant Ingestion: WhatsApp and Telegram into One Local Vault](posts-mymessages-instant-ingestion.html), [I Let My AI Read Years of My Chats to Learn My Voice - Then Had to Delete Almost All of It](posts-blog-writer-mymessages-ai-utils.html), and [Compile, Connect, Converse: waxum on My Phone Homelab](posts-bots-talking-to-bots.html). The project itself lives on [mymessages](projects-mymessages.html).
