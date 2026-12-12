---
language: en
stream: posts
title: "Merging Private Webhook Callbacks into telegram-mcp"
slug: telegram-mcp-private-webhook-callbacks
date: 2026-12-12
extra:
  image: static/posts/covers/posts-telegram-mcp-private-webhook-callbacks.png
tags: telegram, mcp, python, ssrf, webhooks, homelab, open-source
description: The opt-in for private webhook callbacks landed in telegram-mcp - how the SSRF guard works, what the review round changed (Host header ports, IPv6 literals) and what it unlocks for the homelab.
---

The [homelab](/posts-homelab-from-dragonboard-to-motog8power.html) runs [telegram-mcp](https://github.com/chigwell/telegram-mcp) on the phone, and [mymessages](/projects-mymessages.html) wants Telegram events pushed to it over the LAN. That was impossible: telegram-mcp only accepted public HTTPS callbacks on port 443 - an SSRF guard doing its job, but with no way out for a private receiver.

[PR #615](https://github.com/chigwell/telegram-mcp/pull/615) adds the opt-in, and it is now merged and released in [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17): `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1`.

## What the guard actually does

The callback path has two layers. `callback_url` validates the input eagerly: https only, port 443 only, no credentials or fragment. `post_webhook` then resolves the host **once**, connects to the resolved IP, and keeps the original hostname for the `Host` header and for TLS SNI. That pinning is what closes the DNS-rebinding window - a second resolution between check and connect could otherwise point at `169.254.169.254`.

With the opt-in set, the first layer also accepts `http` and any port, and the second skips the public-address check for the resolved addresses.

## The review round that mattered

The maintainer asked for Black formatting first - mechanical, quickly pushed. Then a second review caught two real details:

1. **The port was missing from the `Host` header.** The pinned request URL kept `:8080`, but the explicit header was just `mymessages.home.arpa`. A receiver with virtual hosts would route the request to the wrong place. Now `http://example.local:8080/` sends `Host: example.local:8080`.
2. **IPv6 literals were not bracketed.** `urlsplit` strips the brackets from `[fd00::1]`, so they have to be put back for the authority: `Host: [fd00::1]:8080`. The literal is also no longer run through IDNA.

Both got tests ([commit 375f752](https://github.com/chigwell/telegram-mcp/pull/615)): one asserting the Host header and pinned URL for a non-default port, one for IPv6.

## Using it

```bash
export TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1
# then register a callback such as:
#   http://mymessages.home.arpa:8080/v1/webhook/telegram
```

Only enable this on trusted networks: it deliberately relaxes the SSRF protection for operator-configured callbacks. The default stays strict.

The same conversation is happening on the WhatsApp side - my [waxum](https://github.com/imtaqin/waxum) PR replaces the global switch with a webhook-only CIDR allowlist, so a homelab can name exactly the networks it trusts.
