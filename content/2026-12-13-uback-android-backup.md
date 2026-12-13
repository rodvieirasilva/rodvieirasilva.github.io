---
language: en
stream: posts
title: "UBack: Building an Android Backup I Can Actually Trust"
slug: uback-android-backup
date: 2026-12-13
extra:
  image: static/posts/covers/posts-uback-android-backup.png
tags: android, flutter, dart, kotlin, smb, s3, backup, sha256
description: How I built UBack, a Flutter and Kotlin Android backup app for media, WhatsApp and Telegram archives over SMB2/SMB3 and S3 - with mandatory SHA-256 read-back verification and a deletion rule that never trusts a copy it did not verify.
---

A backup is not a backup until you have read it back. That is the sentence that shaped this whole project. I had years of photos, WhatsApp media and chat databases living on one phone, a NAS with plenty of space, and a drawer full of sync tools that copy files and hope. I wanted an Android app that treats a backup as a transaction: write, verify, and only then delete.

The result is **UBack** (Ultimate Backup): a Flutter/Dart app with native Kotlin services that backs up media, messaging archives and folders to SMB2/SMB3 shares or S3-compatible storage. It is open source at [rodvieirasilva/uback](https://github.com/rodvieirasilva/uback), and this is the story of the decisions inside it.

## The Problem With "Copy and Pray"

Phone backups fail in boring ways. A file gets truncated on a flaky Wi-Fi transfer. A rename happens before the data is flushed. The destination is full, and the tool reports success because it only checked that the write call returned. Then you delete the original.

So the app has one invariant that everything else bends around: every upload is written to `<target>.uback.tmp`, the remote size and the full streaming SHA-256 are read back, and only then is it atomically renamed to `<target>`. In Crop mode, local deletion happens strictly after that verified read-back. With multiple destinations, deletion only happens on the final destination after every prior copy succeeded.

The same rule protects the things that should never be deleted: WhatsApp chat databases and device snapshots (contacts, SMS, call logs) are strictly read-only, even in Crop mode. A backup tool that can destroy the only copy of a chat database is not a backup tool.

## The Engine

The SMB2/SMB3 client is mine, and it pipelines: dynamic I/O and LargeMTU buffer sizes (64 KB for small files, 256 KB for photos and documents, 1 MB for medium videos, 4 MB for huge `.crypt15` databases and 4K videos), concurrent multi-credit writes, and SHA-256 computed in a single pass while uploading instead of a separate hashing pass before it. There are optional parallel workers for many small files.

The S3 side is zero-SDK: a native AWS Signature V4 implementation that works against MinIO, Garage, Cloudflare R2, Backblaze B2 and AWS S3. No giant SDK, no dependency on a vendor's Android artifacts - just the signing algorithm and HTTP.

The destination layout is deliberately boring and date-organized:

```
smb://{host}:{port}/{share}/{base_path}/{device_name}/{source}/{YYYY}/{MM}/{filename}
```

Camera photos land under `camera/2025/04/`, sent WhatsApp videos under `whatsapp/sent/videos/2025/04/`, custom folders under `custom/dji-media/2025/04/`. It is the layout I would have hand-built, which is exactly the point.

## WhatsApp Deltas: Export Only What Is New

Backing up the WhatsApp database naively means copying a multi-hundred-megabyte `.crypt15` file every time. Instead, UBack decrypts the backup on-device (AES-256-GCM + zlib), and exports only rows newer than a watermark (`_id > watermark`) into a self-contained SQLite `.db` delta, with the referenced `chat`, `jid` and `message_media` context included so the delta can be merged later without gaps.

The audit of real archives turned up the details that break naive implementations: WhatsApp also writes tiny `msgstore-increment-*.crypt15` sidecars next to the full database. Excluding the sidecars, choosing the newest full backup by modification time, wiping the temporary decrypted database in a `finally`, and committing the watermark only after the SHA-256 read-back is what guarantees a contiguous, gap-free chain.

Telegram got a similar treatment through TDLib, with resumable chat deltas. And all of it shares a portable remote state file (`{basePath}/{device}/.uback/state.json`): watermarks, cumulative totals and recent history. Reinstalling the app or switching phones does not restart the backfill.

## The Bugs That Taught Me Something

- **TDLib under R8.** Release builds crashed with `Can't find class org.drinkless.tdlib.TdApi` because the minifier renamed the reflection-based classes. The fix is an explicit ProGuard keep rule - and the lesson is that "it works in debug" means nothing for a release build.
- **Telegram backfill stalls.** High-volume channels were re-scanned without advancing. The fix was a dual-cursor watermark (one for the live head, one for backward history), private chats first, and bounded time/message budgets per run.
- **Impacket SMB2 EOF.** Syncing the state file hit packet deserialization errors when reading past EOF on some servers. An offset-bounded `readSmallFileBytes` plus an atomic `writeSmallFileVerified` (`.uback.tmp` → read back → rename) made state sync work across Samba, Windows SMB, Impacket and S3.
- **109 MB of APK.** Enabling legacy JNI packaging and `arm64-v8a` split builds cut the release APK to **18.8 MB**, signed and verified with `apksigner` v1+v2+v3.

## Quality Gates

Every change is gated by `flutter analyze`, ≥ 80% Dart line coverage, headless Android emulator E2E tests against live local SMB2 and S3 servers (verifying hashes, remote state, WhatsApp delta merges and the Crop safety invariants), Gitleaks, and automated dark/light screenshot capture.

That is the part I am proudest of: the tests run against real servers, not mocks. A backup app that only passes with fakes has proven nothing.

## What I Learned

- **Verification is the feature.** Everything else - UI, speed, sources - is comfort around the one promise that matters.
- **The dangerous operations are the ones that look finished.** Deletion is a transaction, so it needs a gate, not a checkbox.
- **Real archives are messier than the spec.** The `.crypt15` sidecars, the SMB server quirks, the TDLib reflection classes - all of it only appears in the field.

The app is on the [project page](projects-uback.html), and the WhatsApp archive it feeds ends up in [mymessages](posts-mymessages-instant-ingestion.html), where the deltas become searchable.

## Related Pages

- Project: [UBack](projects-uback.html)
- The vault that reads these backups: [Near-Instant Ingestion: WhatsApp and Telegram into One Local Vault](posts-mymessages-instant-ingestion.html)
- The homelab that receives them: [From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html)
- [My resume](resume.html)
