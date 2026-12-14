---
language: en
stream: posts
title: "How I Back Up My Phone Homelab: 150k Emails in 5 GB"
slug: mail-archive-on-the-phone
date: 2026-12-14
extra:
  image: static/posts/covers/posts-mail-archive-on-the-phone.png
  mermaid: true
tags: homelab, android, termux, magisk, email, mbsync, deduplication, rust
description: Five mailboxes, 150k messages and OAuth2 logins that only Thunderbird has - archived by a rooted Moto G8 Power and deduplicated from 15 GB to 5 GB with hardlinks.
---

The dry run said zero duplicates. It was off by 10 GB.

I had just moved my whole mail pipeline into root space on the phone, pointed the deduplicator at 145,415 mail files and got back: *0 redundant files*. Two thirds of the archive turned out to be the same bytes under different names - but only after I found the one line that made every copy unique.

## Where this came from

My homelab's always-on machine is a rooted **Moto G8 Power** running Android 11, Magisk and Termux - DNS, DHCP, the reverse proxy, SSH, the messaging APIs. I wrote about [moving it off the DragonBoard](posts-homelab-from-dragonboard-to-motog8power.html) and the whole thing is catalogued in the [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power.html) project.

This is the first workload where the phone is not only serving something - it is *keeping* something: an archive of every email I have, from five mailboxes, with the folder structure of each one.

## Five mailboxes behind a GUI

The accounts are spread over Gmail and Microsoft, and all of them are OAuth2-only - no password login anymore. The logins live in **Thunderbird** on the NAS, which is a GUI application that wants hundreds of megabytes of RAM. The phone has 4 GB and no display.

What the phone needs is not a mail client but a fetcher: **mbsync** (from isync) speaks IMAP and writes Maildir - one file per message, atomic delivery, no database.

The catch is OAuth2. mbsync needs XOAUTH2, and the Termux `isync` package is built without SASL. Termux's libsasl has no XOAUTH2 plugin either. So I built both on the phone: `cyrus-sasl-xoauth2` and isync with `--with-sasl`. The refresh tokens come out of Thunderbird's profile into a JSON file, and a small helper refreshes the access token on demand - writing back a rotated refresh token when the provider issues one.

Then the phone-specific bug: mbsync worked for a while and aborted on Android for no obvious reason. The culprit was bionic - a `%n` in a format string, which Android's libc treats as an error. That fix lives in my fork: [rodvieirasilva/isync](https://github.com/rodvieirasilva/isync), branch `android`, upstream plus the patch.

## A pipeline that survives its own failures

The sync runs from cron every 15 minutes, under `flock` so two runs never overlap, and sends a WhatsApp alert through waxum when it fails. Getting there meant fixing a series of things:

- **Killed runs poisoned the next one.** Every run is capped (50 minutes), and a killed mbsync leaves a half-written `.mbsyncstate.journal` - after that, mbsync refuses that mailbox forever. The journal only records the in-flight transaction, so the script now detects the error, drops the journal and retries once.
- **The update check always lied.** It compared `v1.5.1` with `1.5.1` and always claimed a newer upstream existed. Strip the `v`, and also check the fork's branch against the submodule.
- **One account starved the others.** `mbsync -a` processes channels in order, so the biggest account consumed the entire window and the rest never got a turn. Now it is one mbsync run per account, each with an equal slice of the budget.
- **INBOX only was not enough.** Every mailbox is mirrored now (`Patterns *` with `Create Near`): Sent, POP, Junk, Notes, Deleted, Gmail's All Mail and every label folder. New folders on the server are picked up automatically and nothing is ever removed.

This is not an afternoon project: the first sync of 150k messages ran for days, chopped into 50-minute windows, and the tuning took a few more evenings.

## The archive had to move into root space

UBack is the root backup app I use for the NAS (I wrote about it [here](posts-uback-backup-android.html)). Its `su` child inherits the app's SELinux categories, and Termux's private storage lives in an MLS category the app does not have - so `tar` fails with *No such file or directory* even as root. `/data/adb` is different: UBack already backs up the other services from there.

So the Maildir, the sync state, the configuration and the OAuth tokens moved to `/data/adb/mailbackup`, and the whole sync now runs as root. Termux keeps only the cron trigger:

```cron
*/15 * * * * su -c /data/adb/mailbackup/run-mail-sync.sh
```

The migration copied 54,833 files (3.8 GB) with tar, compared the file count *and* the total byte count against the source, and only then removed the old tree.

## The 10 GB I got back

Gmail stores a message once per label, plus All Mail - so a literal mirror of every folder stores most messages two or three times. That is the price of keeping the structure, unless the duplicates can share storage.

```mermaid
flowchart LR
  A[IMAP servers<br/>5 accounts] -->|XOAUTH2| B[mbsync<br/>as root]
  B --> C[Maildir<br/>/data/adb/mailbackup]
  C --> D[fclones<br/>daily hardlink pass]
  D --> E[UBack]
  E --> F[SMB NAS]
```

**Symlinks?** No. Two mbsync channels would write their state files into the same directory, and rclone - the other thing that reads the archive - silently skips symlinks by default: a backup that looks complete and isn't.

**Hardlinks?** Yes. One inode, many names. mbsync only creates, renames and deletes names, never rewrites content; every reader sees a normal file; UBack uploads each name; crop mode deletes one name and the others survive.

Hardlinks need a deduplicator. **fclones** has no ARM64 release and no Termux package, so I cross-compiled it on the laptop with cargo, using Zig as the C compiler for blake3's NEON code, and pushed the static musl binary to the phone.

Then the first dry run found *nothing* - because Gmail appends a random `X-TUID` trace header on every fetch. Two copies of the same message differ by exactly that one line:

```text
32c32
< X-TUID: OEFHmfEQKkf8
---
> X-TUID: 4mqg47q/IaAI
```

The dedupe pass now strips it - incrementally, with a marker file - and on the next pass fclones found **94,627 redundant files: 10.2 GB back**. 128,640 of the 145,513 files are now hardlinked. I also switched the linking hash to blake3: a 128-bit non-cryptographic hash deciding which emails get merged is not where I want a collision.

It runs daily from cron, taking the same `flock` as the sync, with a persistent hash cache so only changed files are re-hashed.

## What I learned

- *Identical* is a claim, not a fact. One server-injected header can hide an entire deduplication win - and make a dry run confidently wrong.
- Choose the primitive by what the tools do with it: hardlinks are invisible to every reader, symlinks are a silent data-loss trap in backups.
- Moving into root space is not just a chmod: the supervisor must be able to kill its own children. A root mbsync orphaned by a Termux supervisor cannot be killed by it - which is why the whole pipeline went root, not half of it.
- Migrate by numbers: file count and byte count before deleting anything.

## What's next

The NAS backup of this archive through UBack is the other half - and its own post. After that: retention. When the archive outgrows the phone, `MaxMessages` keeps a window on the device while the NAS keeps everything, and the accounts keep multiplying.
