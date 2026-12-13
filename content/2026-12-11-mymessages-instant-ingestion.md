---
language: en
stream: posts
title: "Near-Instant Ingestion: WhatsApp and Telegram into One Local Vault"
slug: mymessages-instant-ingestion
date: 2026-12-11
extra:
  image: static/posts/mymessages-ingestion/webui.png
tags: rust, sqlite, whatsapp, telegram, mcp, webhooks, homelab
description: How mymessages captures WhatsApp from waxum and Telegram from telegram-mcp - webhook plus bounded polling, idempotent ingestion, shared media storage and searchable capture metadata.
---

The [homelab](/posts-homelab-from-dragonboard-to-motog8power.html) now runs two messaging bridges on a rooted phone: **waxum** for WhatsApp and **telegram-mcp** for Telegram. This is how [mymessages](/projects-mymessages.html) turns both into one searchable SQLite vault - in near real time, and without ever storing the same message twice.

![mymessages web UI with faceted search](/static/posts/mymessages-ingestion/webui.png)

## Two bridges, one pipeline

waxum is a Rust REST gateway: sessions, messages, media and webhooks behind a bearer token. telegram-mcp is an MCP server: the same Telegram account exposed as JSON-RPC tools over Streamable HTTP. They speak completely different protocols, so each gets a thin adapter whose only job is to turn a payload into a `CanonicalMessage` - source, account, conversation, sender, timestamp, body, attachments, raw JSON - and hand it to the shared `StoragePipeline`.

From there everything is identical: attachments are written into the phone backup tree, the message goes into SQLite (FTS5 + optional vectors), and the web UI, REST API and MCP server all read the same rows.

## Webhook first, polling as a safety net

waxum can push: on startup mymessages asks every session for its webhook list and registers `http://<vault>/v1/webhook/waxum` if it is missing. A received WhatsApp message then hits the vault almost immediately:

```
WARN mymessages::api::timing: SLOW API POST /v1/webhook/waxum -> 200 in 1845ms
```

Polling still matters, for two reasons. Messages *sent from the phone* are not re-published as webhook events, and anything that happened while the vault was down would be lost - so every five minutes a history pass walks `GET /sessions/{id}/messages` newest-first, stops at the last seen cursor stored in `sync_checkpoints`, and skips anything older than the configured window (seven days by default). Webhook and polling overlap constantly, which leads to the next problem.

## Ingesting exactly once

The pipeline is idempotent at three levels:

1. **Message id** - the canonical id (`source:account:message_id`) is checked before writing. Whichever capture path arrives first wins; later copies are dropped without touching FTS or attachment rows.
2. **Content hash** - a SHA-256 over the normalized message catches re-deliveries with a different id.
3. **Media** - attachments are keyed by their own SHA-256, so when the same bytes arrive again the stored file is reused instead of written a second time. Since media lives inside the UBack backup tree, a file captured live and later seen by a backup import is one file on disk, not two.

## The Cursor Is a Promise

Polling needs a cursor, and a cursor is easy to get wrong in a way that loses messages silently. `sync_checkpoints` is keyed by `(adapter, scope)` - waxum keeps one cursor per session, Telegram one per chat plus one for the event log - and a pass only commits its cursor after every message in it was processed.

Two details make it safe. `history.overlap` (default `20`) re-reads that many messages *behind* the cursor on the next pass; re-reading is free because messages already captured are skipped by id/hash before any media download. And if a message in the window still fails, the cursor is committed just *before* it, never past it, so the next pass retries it. A crash costs a few re-reads, never a lost message.

## The Vault Has a Second Life as Email

The SQLite database is the query store, but it is not the archive. Every message can also be written as a standard **Maildir / RFC 5322 `.eml`** file with full MIME attachments - the format every email client has read for decades.

That choice buys two things. First, longevity: if mymessages disappears tomorrow, the messages are still readable by Thunderbird, mutt or any script that parses email. Second, zero-loss rebuilding: the SQLite database can be erased and completely re-indexed from the Maildir archive at any moment, because the index is derived data and the email tree is the source of truth. Attachments can even be stored as zero-duplication external references, so the same media file is not copied into every message that mentions it.

It is the same philosophy as the rest of the vault: capture once, store in an open format, and treat the fast index as disposable.


## Metadata: which adapter, which capture method

Every message records how it got here, searchable like any other field:

```
meta.adapter:waxum        meta.capture:webhook
meta.adapter:telegram_mcp meta.capture:polling
meta.adapter:uback        meta.capture:backup
```

`adapter` names the bridge (`waxum`, `telegram_mcp`, `evolution`, `waha`, `folder`, `uback`…), `capture` says whether it was a webhook push, a polling pass, a backup scan or a folder import. Combine them with the normal query syntax - `meta.capture:webhook after:2026-12-01 type:image` - and you can answer "what arrived live this month" without guessing.

## The millisecond bug

The first webhook messages looked fine in the UI and were invisible in every date filter. WhatsApp payloads carry timestamps in **milliseconds**, and the adapter was storing them as **seconds** - putting the messages in the year 58915. The fix is a small normalization on every upstream timestamp, plus a maintenance command that repairs what is already stored:

```
$ mymessages repair-timestamps --config mymessages.toml
Repaired 62 message timestamp(s) (62 ms, 0 us); stats rebuilt
```

It rewrites the rows and rebuilds the trigger-maintained materialized stats, so dashboards and chat ordering agree with the repaired data.

## What it looks like

![real-time search and filtering in mymessages](/static/posts/mymessages-ingestion/realtime-filter.gif)

## Caveats worth knowing

- Both upstreams intentionally refuse webhook targets that resolve to private addresses (an SSRF guard). The waxum fork adds an explicit `WAXUM_ALLOW_PRIVATE_WEBHOOKS` opt-in so a homelab can point webhooks at its own LAN, and the same escape hatch is proposed for telegram-mcp.
- Telegram bot sessions cannot call the history methods Telegram reserves for user accounts. For a bot the adapter falls back to the event log, which carries sender, date and ids but no text - full Telegram content needs a user-account session.
- The UBack adapter and the live bridges share the same media tree, so `attachments.external_path` always points at one file, regardless of who captured it first.
