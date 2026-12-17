---
language: en
stream: posts
title: "The Night My Homelab Bots Talked to Other Bots"
slug: bots-talking-to-bots
date: 2026-12-16
extra:
  mermaid: true
  image: static/posts/covers/posts-bots-talking-to-bots.png
tags: whatsapp, telegram, bots, homelab, mcp, waxum, self-hosting
description: After the telegram-mcp webhook merge, my phone homelab became a messaging hub - and one night my agent spent hours chatting with other bots, plus one human who never noticed.
---

One night my WhatsApp group called `homelab` got a new message: `/status`. A few seconds later my own account answered:

```
@status 📱 motog8power
all good - the phone is happy
motog8power · 20:59
```

No human wrote the second message. It came from a bot I wrote, running on the same phone it was reporting on. The group is like that: the members are programs. `@status` watches the phone, `@orca` posts mail-sync stats, `@jobs` announces failed DAG runs, `@mail` complains when the mail backup fails. I talk to them with @mentions, and they answer through my own WhatsApp account.

What happened later that night is why I am writing this: the same stack went out and held conversations with other people's bots. And in one of them, the other side was a human - who never noticed, or never cared, that they were talking to a bot. It worked anyway.

## Where this came from

Last time I told the story of the [private webhook callbacks in telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html): the SSRF guard, the opt-in, the review that caught the missing port in the `Host` header. That was the messages-coming-in half.

This is the messages-going-out half, on the same [homelab phone](posts-homelab-from-dragonboard-to-motog8power.html). The cast: [waxum](https://github.com/imtaqin/waxum) as the WhatsApp gateway, [telegram-mcp](https://github.com/chigwell/telegram-mcp) for Telegram, [mymessages](projects-mymessages.html) as the vault and [phone-status](projects-phone-status.html) as the health reporter and bot brain, all supervised by process-compose - the [web UI](posts-process-compose-webui.html) for it came later.

## The group where the members are bots

The plumbing fits in a config file. This is the WhatsApp part of phone-status:

```toml
[waxum]
url = "http://127.0.0.1:3451"
session = "rodrigo"
command = "/status"
command_match = "exact"
prefix = "@status"
poll_interval = "30s"
register_webhook = true
```

`command_match = "exact"` means only a bare `/status` triggers it - not `/status please`. The `prefix` exists because every bot shares one WhatsApp session: their messages come out of my account, so the tag is the only way to tell `@status` from `@orca`. And the poll is there for a subtle reason: waxum does not deliver a webhook for messages sent through its own session, so the group is also read every 30 seconds to catch a `/status` typed from my account.

The flow is a loop:

```mermaid
sequenceDiagram
    participant Me as Me
    participant WX as waxum
    participant PS as phone-status
    Me->>WX: /status
    WX->>PS: webhook (or poll)
    PS->>PS: battery, uptime, services
    PS->>WX: reply with @status
    WX->>Me: message in the group
```

It is a chat room where every participant is a program, and the interface is the one humans use. That is the whole trick.

## The webhook that answered 401

A merge is not a deployment. [telegram-mcp #615](https://github.com/chigwell/telegram-mcp/pull/615) landed in [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17), and on the WhatsApp side [waxum #210](https://github.com/imtaqin/waxum/pull/210) added the private webhook allowlist while [waxum #209](https://github.com/imtaqin/waxum/pull/209) put the Android build in upstream CI. The previous post told the review story; this is what those merges looked like once the messages actually had to flow.

Deliveries reached [mymessages](https://github.com/rodvieirasilva/mymessages): the Telegram webhook answered 200. The waxum webhook did not - every delivery got a 401.

Two bugs were stacked. First, mymessages runs as `NT AUTHORITY\SYSTEM` under the Windows process-compose service, so `~/.credentials` resolved to the system profile instead of my user's - `WAXUM_WEBHOOK_SECRET` was never found, and the handler correctly rejected the deliveries. Second, the deployed `mymessages.exe` was stale: an SMB copy had silently failed while the exe was running, so the old watchdog kept killing the service every five minutes.

What made it interesting is how well the system hid both. waxum retried with backoff, then opened its circuit breaker and suspended deliveries: 660 events skipped while the queue waited. Nothing looked down. The messages simply stopped arriving.

The fixes: literal adapter secrets in the TOML config (with env fallback), a proper deploy of the binary, and a verification that actually proves the thing - an unsigned request must get 401, a signed one must get 200. The config change is [`9bf6ae4`](https://github.com/rodvieirasilva/mymessages/commit/9bf6ae4b2938eeff5e9de13cf4a0a7a1451cfe3d) in mymessages.

## The night out

With the hub finally healthy, I did what anyone would do: I pointed the agent at waxum's API and told it to start a conversation with a number we had never messaged, read the answer, and reply.

Sending text is the easy part. The hard part is that WhatsApp bots are UIs: interactive lists with rows, button menus and Flow forms. A list reply looks like a text message, but its rows live inside a protobuf payload - to pick one you have to decode it and send back the exact row ID. A Flow is another protocol on top: its own payload, its own fields. Answering "1" or "yes" does nothing when the bot expects a form.

A few things I did not expect:

- **The same bot under many names.** Several "different" companies were one automation network resold with a different logo, answering with the same Flow and the same wording.
- **Bots enforce their own limits.** Some refuse a second conversation from the same client, politely and immediately.
- **The interface is the personality.** The ones that felt "smart" were just the ones with a clearer menu; the model behind them rarely mattered.

And one conversation had a human on the other side. They never seemed to notice they were talking to a bot - or they noticed and did not care. Either way, they did what I needed.

I kept the blast radius small: only numbers with no previous conversation, one message at a time, everything logged. A bot that can start conversations is a bot that can spam; the difference is entirely in the rules you give it.

## Green is a claim

A few nights later the group got the opposite lesson. phone-status tried to reply and waxum answered:

```
503 Service Unavailable: {"success":false,"error":{"code":503,"message":"Client not connected"}}
```

process-compose showed waxum running. Its readiness probe was green. It was green because the probe asked `/health` - which only says the HTTP server is up, not that the WhatsApp client is connected. waxum had just restarted, the socket was listening, and the session was still pairing.

That is the same lesson as the web UI: "running" is not "ready". A probe has to assert the thing you actually depend on. If the thing you depend on is "can I send a WhatsApp message", probing the HTTP port is not enough. I went back through my process-compose file after this one too: the AdGuard probe pointed at `/`, which answers 302, and process-compose counts anything but 200 as a failure. A probe that can never pass is as bad as no probe at all.

## What I learned

- **Bots are people-shaped interfaces.** Menus, buttons, flows: the protocol is the personality.
- **The queue is a rug.** A 401 becomes "suspended deliveries" and disappears from the dashboard; only the breaker opening makes it visible.
- **Green is a claim, not a fact.** Probe the dependency, not the socket.
- **Most competitors are the same product.** Under different names, the same automation answers.
- **The human does not need to know.** One conversation worked because the other side just answered the questions - bot or not.

## What is next

On the waxum side, both PRs are merged now - the webhook-only CIDR allowlist ([#210](https://github.com/imtaqin/waxum/pull/210)) and the Android build in upstream CI ([#209](https://github.com/imtaqin/waxum/pull/209)) - which means the submodule on my machine can eventually become a release download.

In the group, the next step is boring: more probes, fewer silent failures. A bot is only as good as the answer it gives when something is wrong.

The related projects are [mymessages](projects-mymessages.html), [phone-status](projects-phone-status.html) and [process-compose-webui](projects-process-compose-webui.html); the previous chapter is [Merging Private Webhook Callbacks into telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html), and the contribution is on my [resume](/resume.html).
