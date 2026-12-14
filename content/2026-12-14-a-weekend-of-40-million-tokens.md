---
language: en
stream: posts
title: "The Weekend I Spent 40 Million Tokens Building My Homelab"
slug: a-weekend-of-40-million-tokens
date: 2026-12-14
extra:
  image: static/posts/covers/posts-a-weekend-of-40-million-tokens.png
tags: ai, homelab, rust, opencode
description: Two days, a dozen projects and about 40 million tokens of AI-assisted work - from the Android backup app to this blog writer - all on a SubQ trial account.
---

I opened the usage stats on a Sunday night and found I had burned through roughly **40 million tokens** in one weekend. Not scraping, not a data pipeline: just me, an AI coding agent and a very long list of half-finished projects.

## Where this came from

I do most of my side work in bursts, and this weekend was one giant burst. I had a backlog of repos that were "almost done" - [UBack, my Android backup app](posts-uback-android-backup.html) ([project](projects-uback.html)), the [Moto G8 Power homelab](projects-homelab-motog8power.html) with its [mail archive](posts-mail-archive-on-the-phone.html), [phone-status](posts-phone-status-update-checker.html) ([project](projects-phone-status.html)), [ai-utils](posts-ai-utils-engineering-checklists.html) ([project](projects-ai-utils.html)), [mymessages](posts-telegram-mcp-private-webhook-callbacks.html) ([project](projects-mymessages.html)) - plus a blog that had drifted out of date. Normally each of those is an evening. This time I sat down with my agent and worked through them back to back.

This post is the retrospective: what that much AI-assisted work actually bought me, and what it cost.

## The numbers

From my local opencode database (all of it on my machine, nothing sent anywhere to compile this):

| What | Amount |
| :--- | ---: |
| Assistant messages | ~3.9k |
| Input tokens | ~36.9M |
| Output tokens | ~1.3M |
| Reasoning tokens | ~1.5M |
| Cache-read tokens | ~1.44B |

The headline is that input dominates - almost all of the volume is *context*, the repo, the files, the conversation, being re-read on every turn. Cache reads are the same thing counted again at a discount, which is why the bill stays sane despite the huge number. The output, the part I actually read, is a tiny fraction: 1.3M tokens of text and 1.5M of reasoning over two days.

That ratio is the whole lesson of AI-assisted work: you pay for the model to keep *everything* in view, and you get back a thin stream of decisions, diffs and explanations.

## What the tokens built

Roughly one project per half-day. What actually got worked on this weekend, session by session:

- **[UBack](posts-uback-android-backup.html)**, my [Android backup app](projects-uback.html) - incremental WhatsApp backup for every table, a group-based config tree, and a long look at Glance backup versus a Termux Maildir.
- **The [Moto G8 Power homelab](projects-homelab-motog8power.html)** - Thunderbird wired up for the email backups, the mail backup moved under `/data/adb`, and the [mail archive](posts-mail-archive-on-the-phone.html) taking shape.
- **[phone-status](posts-phone-status-update-checker.html)** ([project](projects-phone-status.html)) - the update checker and GitHub releases.
- **[ai-utils](posts-ai-utils-engineering-checklists.html)** ([project](projects-ai-utils.html)) - a new skill for guiding Android app work.
- **[mymessages](posts-telegram-mcp-private-webhook-callbacks.html)** ([project](projects-mymessages.html)) - Waxum and telegram-mcp providers.
- **This blog** - rewriting the [TCC post](posts-xdevolution-technical-school-tcc.html) about [Xdevolution](projects-xdevolution.html), and the post you are reading.

Most of them are their own story with their own post - the links above go there. What I want to capture here is the shape of the weekend: almost none of the time went into typing. It went into *reading what the agent produced, finding the one wrong assumption, and explaining the context it was missing.*

## Thanks to SubQ

All of this ran on **SubQ Savant**, through a **free trial account from [SubQ](https://subq.ai)** - and to be clear: this weekend cost me nothing. Zero. Every one of those 40 million tokens was free, which is the honest reason I could afford to be this greedy with context. A trial is a strange gift: it lets you behave like the tool is free long enough to find out what you would actually do with it.

What I found is that I used it less like an autocomplete and more like a very patient pair. The expensive, slow part of a project is rarely the first 80%; it is the last 20% where the bug is bionic's libc, or the dedupe says zero duplicates and is off by 10 GB. That part is exactly where a model that can hold a whole repo in its head pays for itself - and exactly the part where I stopped worrying about the token counter.

> A trial account does not just show you a product. It shows you your own habits with it. I finished the weekend knowing which of my projects I had been avoiding because they needed more context than I could hold alone.

Thanks to [SubQ](https://subq.ai) for the free trial - and to [my homelab phone](projects-homelab-motog8power.html), which quietly served half of this work while I was at it.

## What I learned

- The token budget goes to *context*, not output. Optimizing the conversation (fewer files, tighter prompts, better cache) matters more than optimizing the prose.
- One project per session beats five projects interleaved - the agent stays in one mental model and I stay in one review mode.
- The last 20% is where the tokens go, and it is worth it: those are the bugs I would otherwise carry for months.

## What's next

Back to normal weekends - but with a shorter backlog, and a much better sense of when a problem is worth handing over. The projects above are all linked from [my projects page](projects.html) if you want the longer versions.
