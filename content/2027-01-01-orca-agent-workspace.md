---
language: en
stream: posts
title: "How I Integrated Orca Into My AI Agent Workflow"
slug: orca-agent-workspace
date: 2027-01-01
extra:
  image: static/posts/covers/posts-orca-agent-workspace.png
  mermaid: true
tags: ai, agents, orca, herdr, workflow, homelab, windows, ssh
description: Why I left terminal panes and sshpass scripts behind for Orca - 21 projects, 22 worktrees, 106 agent sessions - and the Windows SSH wall that finally made me switch.
---

The most humbling part of my AI coding setup isn't the model. It's reaching the machine.

For months, running an agent on another computer meant one long chain: SSH, a terminal multiplexer, a pane, send-keys. When the target was a Windows box, the chain broke at the first link - SSH just would not cooperate - and with it went the whole idea of driving that machine from my laptop. Today I do that work from Orca: 21 projects registered, 22 worktrees open right now, 106 agent sessions in its database. No SSH session in the middle.

## Where this came from

My homelab is a rooted Moto G8 Power in a corner, running twenty services under process-compose - catalogued at [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power.html) and told in [My Homelab Finally Tells Me Why It Broke](posts-openobserve-homelab-observability.html). Most of my agents don't just edit files: they talk to services that live there over MCP - shared memory, the process dashboard, the WhatsApp bridge, the observability stack. The agent is only as useful as the workspace it runs in, and for a long time my workspace was a shell and a pile of SSH config.

## The problem with a shell

A CLI agent is a process in a terminal. That is fine for one task. It falls apart when you want three agents in parallel, each on its own branch, some of them on a different machine:

- every task is another terminal, another `cd`, another environment to remember;
- parallel tasks share one checkout and step on each other;
- a remote machine means SSH, and SSH means you are now debugging keys, agents and sessions instead of shipping code.

I tried to be disciplined about it: tmux sessions, named panes, scripts that wrapped the whole dance. The deploy script for one of my Windows-hosted services was literally `sshpass` + `ssh` + [herdr](https://github.com/herdrdev/herdr) `pane send-keys` + `Ctrl+C`. It works - exactly as long as SSH works.

And herdr itself is genuinely nice: a terminal workspace manager for AI coding agents, with workspaces, tabs, panes and sessions. I still have it installed (0.9.5). But it is a workspace *inside a shell on a machine*: to drive the Windows PC I had to SSH into it first. When SSH into Windows didn't cooperate, the panes were unreachable and the whole approach evaporated.

## What changed with Orca

Orca is not a better shell - it is a different unit of work. It is an IDE for parallel agentic development, and the things I used to assemble by hand are first-class:

```mermaid
flowchart LR
  P[project] --> M[main worktree]
  P --> A[task worktree A]
  P --> B[task worktree B]
  A --> AG1[agent + terminal]
  B --> AG2[agent + terminal]
  AG1 --> R[review & merge]
  AG2 --> R
```

- **Projects are durable.** 21 of mine are registered, from the homelab repo to the blog you are reading. A project is not a folder I `cd` into - it is a thing with host setups and history.
- **Each task gets a worktree.** 22 active right now. Parallel agents are isolated by construction, so two of them never edit the same file by accident; merging back is a review, not a race.
- **Agents are first-class.** Sessions, accounts, model selection, skills - 25 installed in my setup - and 464 commands in the agent schema. I don't babysit a process; I steer sessions.
- **Automations run without me.** Two are configured; the enabled one checks a pull request every day at 9 and reports back. That is a cron with memory and context.
- **There is a browser inside.** I used it while writing this very post to check the OpenObserve dashboards. An agent that can open a page, click, screenshot and verify is a different animal from one that only edits text.

The scale is not a demo: 6.6 GB of agent data on this machine - 4.3 GB of managed accounts, 958 MB of session transcripts, a 367 MB session database. That is what a workflow looks like after months of daily use, not after a weekend experiment.

![Orca in my agent workflow: 21 projects, 22 worktrees, 106 sessions, 25 skills, 2 automations, 464 commands, 6.6 GB of agent data](/static/posts/covers/posts-orca-agent-workspace.png)

And the machine question: Orca reaches machines through its own paired hosts and environments instead of my SSH config. Where I used to need an interactive SSH session to get a pane on a remote box, the workspace handles it.

## The phone in the loop

I should talk about the phone, because it is the part people ask about. The Moto G8 Power is not a laptop that happens to be always on - it is the always-on half of this setup:

- **20 services** under process-compose, from DNS and the reverse proxy to the MCP servers my agents call;
- **1 day 4 hours of uptime**, 65% battery, 10 GB free of 49 GB;
- roughly **9,000 log lines per hour** flowing into OpenObserve, with 14 days of retention.

My agents use it constantly: memory that survives a session, the process dashboard over MCP, WhatsApp alerts when something breaks. The laptop is where the agents think; the phone is where the homelab answers.

## What I learned

- **Agents need a workspace, not a shell.** The terminal was never the product - it was the interface I had. Worktrees, sessions and context are the product.
- **SSH is a protocol, not a workspace.** The moment the connection is the bottleneck, you are solving the wrong problem.
- **Remote machines are the real test.** Local agents are easy. The Windows box is where the shell-based model showed its limit.
- **Count things.** 21 projects, 22 worktrees, 106 sessions - numbers like these tell you more about a workflow than any review.

## What's next

Consolidating the remaining Windows-hosted bits, writing more automations (the PR watcher is the template), and keeping the phone's stack boring - which, for a homelab, is the highest compliment. herdr stays installed for quick terminal work; Orca is where the agents live now.

The homelab this plugs into is at [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power) and [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power.html), the observability story is in [My Homelab Finally Tells Me Why It Broke](posts-openobserve-homelab-observability.html), and the dashboard the agents read is [process-compose-webui](projects-process-compose-webui.html).
