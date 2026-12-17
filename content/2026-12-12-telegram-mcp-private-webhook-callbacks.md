---
language: en
stream: posts
title: "Merging Private Webhook Callbacks into telegram-mcp"
slug: telegram-mcp-private-webhook-callbacks
date: 2026-12-12
extra:
  image: static/posts/covers/posts-telegram-mcp-private-webhook-callbacks.png
  mermaid: true
tags: telegram, mcp, python, ssrf, webhooks, homelab, open-source
description: The journey of PR #615 - from an SSRF guard that blocked my own LAN receiver to a merged opt-in, including the review round that caught a missing Host port and unbracketed IPv6 literals.
---

The merge landed at 19:35 UTC: [PR #615](https://github.com/chigwell/telegram-mcp/pull/615) in [chigwell/telegram-mcp](https://github.com/chigwell/telegram-mcp), released in [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17). What looks like a small diff - one env var and a handful of lines in the callback path - took two review rounds and taught me more about URL authorities than I expected. This is how it went.

## Where this came from

My [homelab](/posts-homelab-from-dragonboard-to-motog8power.html) runs on a rooted Moto G8 Power. Among other things it runs telegram-mcp, which exposes my Telegram bot over MCP, and [mymessages](/projects-mymessages.html), the SQLite vault where I want every message to land.

The dream is simple: something happens on Telegram, telegram-mcp pushes it to mymessages over the LAN, and it is searchable a second later. No polling, no cloud relay, just two services on the same phone talking to each other.

## The wall

The first attempt died immediately, and for a good reason. telegram-mcp has an SSRF guard on callback URLs, and it is strict on purpose:

- only `https`
- only port 443
- no credentials, no fragment
- and the resolved address must be publicly routable

That last rule is the important one. A webhook URL is attacker-controlled input. If the server happily connects to `169.254.169.254` or `127.0.0.1`, it becomes a proxy for probing the internal network. So the guard resolves the host, checks every address, and then - this is the clever part - `post_webhook` resolves the host **once**, connects to that resolved IP, and keeps the original hostname for the `Host` header and the TLS SNI. That pinning closes the DNS-rebinding window: a second resolution between the check and the connect could otherwise point somewhere else.

My receiver is `http://mymessages.home.arpa` on the same phone. Private address, plain HTTP, port 80. Blocked three times over.

## The first patch

I forked the repo, created `allow-private-webhooks`, and added an opt-in: `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` (also `true`/`yes`/`on`). With it set, `callback_url` accepts `http` or `https` on any port, and `post_webhook` skips the address check. The default stays exactly as before - that mattered to me from the start, because a security escape hatch that changes default behavior is not an escape hatch, it is a regression.

I also fixed a small thing I noticed while testing: the pinned request URL kept the resolved IP but dropped the target scheme and non-default port. It now keeps both. Two tests went in (`test_private_callback_requires_opt_in`, `test_private_webhook_delivery_when_allowed`), a `docs/configuration.md` entry, and the suite passed: 69 tests.

Then I opened the PR and waited.

## Review round one: Black

The first comment was about formatting:

> Hi, could you run the repository’s Black formatter on telegram_mcp/event_webhooks.py and tests/test_mcp_events.py and push the changes? The formatting check currently fails.

Fair. I ran Black, pushed, and the five checks went green. Nothing interesting, but it is a reminder that a red CI is a red PR no matter how good the logic is.

## Review round two: the authority bug

Then came the comment that actually mattered:

> Thanks for adding private callbacks! Could you please preserve the port in the Host header when it is non-default, and bracket IPv6 literals? For example, http://example.local:8080/ should send Host: example.local:8080. Tests for these cases would be helpful.

Yes. The pinned URL had the port, but the explicit `Host` header was set to just `host` - the hostname. So a request to `http://example.local:8080/` went out as:

```
POST http://192.168.1.10:8080/...
Host: example.local
```

For a receiver doing virtual-host routing, that is the wrong site. The URL says one thing, the header says another, and the header is what most servers believe. The fix is to build one authority string and use it consistently:

```python
host_header = f"[{host}]" if ":" in host else host
if port != default_port:
    host_header += f":{port}"
```

The IPv6 part was the same bug in a different costume. `urlsplit("http://[fd00::1]:8080/")` gives `hostname == "fd00::1"` - brackets stripped. They have to go back when the host is used inside an authority, or the result is not a valid URL at all. I also stopped running IP literals through IDNA, which makes no sense for an address.

Two tests were added: one asserting the `Host` header and pinned URL for a non-default port, one for an IPv6 literal. 71 tests passing, Black clean.

## What the flow looks like now

```mermaid
sequenceDiagram
    participant App as mymessages
    participant TM as telegram-mcp
    participant DNS as DNS
    participant RX as Receiver :8080
    App->>TM: register callback
    TM->>TM: validate scheme + address
    TM->>DNS: resolve mymessages.home.arpa
    DNS-->>TM: 192.168.1.10
    TM->>RX: POST (Host: mymessages.home.arpa:8080)
    RX-->>TM: 200 OK
    TM-->>App: event delivered
```

The guard, layer by layer:

| Layer | Default | With `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` |
| --- | --- | --- |
| `callback_url` (eager) | https, port 443, no credentials/fragment | http or https, any port |
| `post_webhook` address check | public unicast only | skipped for operator-configured callbacks |
| DNS pinning | always | always |

## What I took from it

- **An opt-in must not move the default.** The whole diff is conditional on one env var; with it unset, the old code path is untouched.
- **`Host` is part of the URL you think you are calling.** I had tested the pinned URL and missed the header that overrides it. The review caught what my test did not: I asserted `request.url`, not `request.headers["host"]`.
- **IPv6 is a permanent edge case.** Brackets appear and disappear depending on which layer you are in - `urlsplit` input has them, `.hostname` does not, the authority needs them again.
- **Small PRs get fast, careful reviews.** Two rounds, both specific and both right.

## What's next

The same problem exists on the WhatsApp side. My [waxum PR #210](https://github.com/imtaqin/waxum/pull/210) started with a global switch and is being narrowed to a webhook-only CIDR allowlist (`WAXUM_PRIVATE_WEBHOOK_CIDRS`) so a homelab can name exactly the networks it trusts, with link-local always blocked. Different repo, same lesson: scope the escape hatch to the thing that needs it.

On the phone, the next step is boring: update the Termux clone to v3.5.17 and set `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` so Telegram push events finally reach the vault.

The contribution is listed in my [resume](/resume.html), and the PR is [chigwell/telegram-mcp#615](https://github.com/chigwell/telegram-mcp/pull/615).

The next chapter is [The Night My Homelab Bots Talked to Other Bots](posts-bots-talking-to-bots.html) - what happened once the messages started flowing.
