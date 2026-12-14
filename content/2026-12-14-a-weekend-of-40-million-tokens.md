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

I do most of my side work in bursts, and this weekend was one giant burst. I had a backlog of repos that were "almost done" - an Android backup app, an Omarchy bar widget, a webcam bridge, a mail archive on an old phone - plus a blog that had drifted out of date. Normally each of those is an evening. This time I sat down with my agent and worked through them back to back.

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

Roughly one project per half-day. The ones from this weekend:

- **[UBack](posts-uback-android-backup.html)**, my Android backup app - the one I trust with the phone that runs my homelab.
- **[SoundThis](posts-soundthis-desktop-audio-streaming.html)**, streaming my desktop's audio to any browser in Rust.
- **A fan-control bar widget** for Omarchy - the [plugin](posts-omarchy-bar-plugin-asus-fan.html) and its [project](projects-omarchy-asus-fan.html).
- **[PhoneCam](posts-phonecam-virtual-webcam-rust.html)**, turning an Android phone into a Linux webcam.
- **The [pje-fluxo](posts-pje-fluxo-jbpm-visualizer.html) workflow graph viewer.**
- **A [mail archive on the phone](posts-mail-archive-on-the-phone.html)** - 150k emails deduplicated from 15 GB to 5 GB.
- **This blog's [writer skill](posts-blog-writer-mymessages-ai-utils.html)** and the post you are reading.

Each one is its own story, and each one has its own post - the links above go there. What I want to capture here is the shape of the weekend: almost none of the time went into typing. It went into *reading what the agent produced, finding the one wrong assumption, and explaining the context it was missing.*

## Thanks to SubQ

All of this ran on **SubQ Savant**, through a **SubQ trial account** - and that is the honest reason I could afford to be this greedy with context this weekend. A trial is a strange gift: it lets you behave like the tool is free long enough to find out what you would actually do with it.

What I found is that I used it less like an autocomplete and more like a very patient pair. The expensive, slow part of a project is rarely the first 80%; it is the last 20% where the bug is bionic's libc, or the dedupe says zero duplicates and is off by 10 GB. That part is exactly where a model that can hold a whole repo in its head pays for itself - and exactly the part where I stopped worrying about the token counter.

> A trial account does not just show you a product. It shows you your own habits with it. I finished the weekend knowing which of my projects I had been avoiding because they needed more context than I could hold alone.

Thanks to SubQ for the trial - and to [my homelab phone](projects-homelab-motog8power.html), which quietly served half of this work while I was at it.

## What I learned

- The token budget goes to *context*, not output. Optimizing the conversation (fewer files, tighter prompts, better cache) matters more than optimizing the prose.
- One project per session beats five projects interleaved - the agent stays in one mental model and I stay in one review mode.
- The last 20% is where the tokens go, and it is worth it: those are the bugs I would otherwise carry for months.

## What's next

Back to normal weekends - but with a shorter backlog, and a much better sense of when a problem is worth handing over. The projects above are all linked from [my projects page](projects.html) if you want the longer versions.
