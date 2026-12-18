---
language: en
stream: posts
title: "Compile, Connect, Converse: waxum on My Phone Homelab"
slug: bots-talking-to-bots
date: 2026-12-16
extra:
  mermaid: true
  image: static/posts/covers/posts-bots-talking-to-bots.png
tags: whatsapp, telegram, bots, homelab, mcp, waxum, self-hosting
description: I compiled waxum for Android, hooked it to mymessages so every message lands in a searchable vault, and finally tested it with real people — bots and one human who never noticed they were talking to a bot on my phone.
---

The message arrived on a Sunday night. My own WhatsApp account, in a group called `homelab` where every member is a program, answered `@status` with a battery report. Nothing unusual — my bots do that all the time.

What was unusual happened an hour later. I pointed the agent at waxum's API and told it to start a conversation with a number we had never messaged. The bot answered. Then another. Then one conversation had a human on the other side — someone who never seemed to notice they were talking to a bot running on my phone, or noticed and did not care.

Three things had to be true for that to work. I had to **compile** waxum for Android. I had to **connect** it to mymessages so every message lands in a searchable vault. And I had to **test** it with real people — real numbers, real bots, one real human — not dummy accounts.

This is the story of those three acts.

## Where this came from

Last time I told the story of the [private webhook callbacks in telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html): the SSRF guard, the opt-in, the review that caught the missing port in the `Host` header. That was the messages-coming-in half.

This is the messages-going-out half, on the same [homelab phone](posts-homelab-from-dragonboard-to-motog8power.html): a rooted Moto G8 Power running AdGuard Home, Caddy, SSH and the messaging APIs. The cast: [waxum](https://github.com/imtaqin/waxum) as the WhatsApp gateway, [telegram-mcp](https://github.com/chigwell/telegram-mcp) for Telegram, [mymessages](projects-mymessages.html) as the vault and [phone-status](projects-phone-status.html) as the health reporter and bot brain, all supervised by process-compose — the [web UI](posts-process-compose-webui.html) for it came later.

## Act I: Compile

waxum is a Rust REST gateway: sessions, messages, media and webhooks behind a bearer token. Running it on the phone meant cross-compiling for Android — static musl via Zig and the Android NDK, target `aarch64-linux-android`. Both builds were tested on the device.

The Android build support went upstream as [waxum #209](https://github.com/imtaqin/waxum/pull/209), and everything on the phone is reproducible from [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power): one `mise` task per concern, including `waxum-build` and `waxum-install`.

With #209 and [#210](https://github.com/imtaqin/waxum/pull/210) (the webhook-only CIDR allowlist) merged, the submodule on my machine can eventually become a release download — no more compiling by hand.

## Act II: Connect

[mymessages](https://github.com/rodvieirasilva/mymessages) turns both bridges into one searchable SQLite vault. waxum can push: on startup mymessages asks every session for its webhook list and registers `http://<vault>/v1/webhook/waxum` if it is missing. A received WhatsApp message then hits the vault almost immediately.

That is the happy path. The real work was the 401.

Deliveries reached mymessages: the Telegram webhook answered 200. The waxum webhook did not — every delivery got a 401. Two bugs were stacked. First, mymessages runs as `NT AUTHORITY\SYSTEM` under the Windows process-compose service, so `~/.credentials` resolved to the system profile instead of my user's — `WAXUM_WEBHOOK_SECRET` was never found, and the handler correctly rejected the deliveries. Second, the deployed `mymessages.exe` was stale: an SMB copy had silently failed while the exe was running, so the old watchdog kept killing the service every five minutes.

What made it interesting is how well the system hid both. waxum retried with backoff, then opened its circuit breaker and suspended deliveries: 660 events skipped while the queue waited. Nothing looked down. The messages simply stopped arriving.

The fixes: literal adapter secrets in the TOML config (with env fallback), a proper deploy of the binary, and a verification that actually proves the thing — an unsigned request must get 401, a signed one must get 200. The config change is [`9bf6ae4`](https://github.com/rodvieirasilva/mymessages/commit/9bf6ae4b2938eeff5e9de13cf4a0a7a1451cfe3d) in mymessages.

Under the hood, each bridge gets a thin adapter whose only job is to turn a payload into a `CanonicalMessage` — source, account, conversation, sender, timestamp, body, attachments, raw JSON — and hand it to the shared `StoragePipeline`. Ingestion is idempotent at three levels: message id, content hash (SHA-256 over the normalized message), and media (keyed by its own SHA-256, so the same bytes are stored once). Polling keeps a cursor per session in `sync_checkpoints`, committed only after every message in the pass was processed — a crash costs re-reads, never lost messages.

And because both upstreams refuse webhook targets that resolve to private addresses (an SSRF guard), the waxum fork adds an explicit `WAXUM_ALLOW_PRIVATE_WEBHOOKS` opt-in so a homelab can point webhooks at its own LAN.

## Act III: Test with real people

With the hub finally healthy, I pointed the agent at waxum's API and told it to start a conversation with a number we had never messaged, read the answer, and reply.

Sending text is the easy part. WhatsApp bots are UIs: interactive lists with rows, button menus and Flow forms. A list reply looks like a text message, but its rows live inside a protobuf payload — to pick one you have to decode it and send back the exact row ID. A Flow is another protocol on top: its own payload, its own fields. Answering "1" or "yes" does nothing when the bot expects a form.

A few things I did not expect:

- **The same bot under many names.** Several "different" companies were one automation network resold with a different logo, answering with the same Flow and the same wording.
- **Bots enforce their own limits.** Some refuse a second conversation from the same client, politely and immediately.
- **The interface is the personality.** The ones that felt "smart" were just the ones with a clearer menu; the model behind them rarely mattered.

And one conversation had a human on the other side. They never seemed to notice they were talking to a bot — or they noticed and did not care. Either way, they did what I needed.

I kept the blast radius small: only numbers with no previous conversation, one message at a time, everything logged. A bot that can start conversations is a bot that can spam; the difference is entirely in the rules you give it.

## Green is a claim

A few nights later the group got the opposite lesson. phone-status tried to reply and waxum answered:

```
503 Service Unavailable: {"success":false,"error":{"code":503,"message":"Client not connected"}}
```

process-compose showed waxum running. Its readiness probe was green. It was green because the probe asked `/health` — which only says the HTTP server is up, not that the WhatsApp client is connected. waxum had just restarted, the socket was listening, and the session was still pairing.

That is the same lesson as the web UI: "running" is not "ready". A probe has to assert the thing you actually depend on. If the thing you depend on is "can I send a WhatsApp message", probing the HTTP port is not enough. I went back through my process-compose file after this one too: the AdGuard probe pointed at `/`, which answers 302, and process-compose counts anything but 200 as a failure. A probe that can never pass is as bad as no probe at all.

```mermaid
sequenceDiagram
    participant Me as Me
    participant WX as waxum
    participant MM as mymessages
    participant PS as phone-status
    Me->>WX: /status
    WX->>MM: webhook (CanonicalMessage)
    WX->>PS: webhook (or poll)
    PS->>PS: battery, uptime, services
    PS->>WX: reply with @status
    WX->>Me: message in the group
```

## What I learned

- **Compile, connect, converse — in that order.** The Android build had to exist before anything could send, and the vault had to receive before the conversations mattered.
- **Bots are people-shaped interfaces.** Menus, buttons, flows: the protocol is the personality.
- **The queue is a rug.** A 401 becomes "suspended deliveries" and disappears from the dashboard; only the breaker opening makes it visible.
- **Green is a claim, not a fact.** Probe the dependency, not the socket.
- **Most competitors are the same product.** Under different names, the same automation answers.
- **The human does not need to know.** One conversation worked because the other side just answered the questions — bot or not.

## What's next

On the waxum side, both PRs are merged — the webhook-only CIDR allowlist ([#210](https://github.com/imtaqin/waxum/pull/210)) and the Android build in upstream CI ([#209](https://github.com/imtaqin/waxum/pull/209)) — which means the submodule on my machine can eventually become a release download.

In the group, the next step is boring: more probes, fewer silent failures. A bot is only as good as the answer it gives when something is wrong.

The related projects are [mymessages](projects-mymessages.html), [phone-status](projects-phone-status.html), [process-compose-webui](projects-process-compose-webui.html) and [homelab-motog8power](projects-homelab-motog8power.html); the previous chapter is [Merging Private Webhook Callbacks into telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html), and the contribution is on my [resume](/resume.html).
