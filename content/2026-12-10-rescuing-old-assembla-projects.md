---
language: en
stream: posts
title: "Rescuing My Old Assembla Projects: SVN Dumps, Git Conversion and a Decade of Side Projects"
slug: rescuing-old-assembla-projects
date: 2026-12-10
extra:
  image: static/posts/covers/posts-rescuing-old-assembla-projects.png
tags: svn, git, backup, assembla, migration
description: How I archived an entire Assembla account - 15 Subversion repositories, 603 revisions and 2.2 GB of dumps - and converted everything into Git without losing a single commit.
---

Assembla hosted a big part of my college-era code: fifteen Subversion repositories created between 2010 and 2014 (with commits going back to 2009). Before a hosted service disappears - or an account quietly lapses - I wanted a local copy of everything, in a format I can still open in twenty years. This is how I did it, and I automated the whole process in [assembla-backup](projects-assembla-backup.html).

## Step 1: The API Only Gets You Partway

The [Assembla v1 API](https://api-docs.assembla.cc/) gives you spaces, tools, tickets and files - but not the source code itself. What it does give is gold: `GET /v1/spaces/<id>/space_tools/repo` returns each repository's URL and type. That is how I discovered that every one of my spaces was Subversion (some hiding behind old Trac tabs).

The actual repositories had to be dumped with `svnrdump`.

## Step 2: Three Kinds of Credentials

- **API key and secret** authenticate the REST API.
- **Account username and password** authenticate the SVN server - the API keys are rejected there.
- **SSH keys** only work for Git repositories on Assembla, not for SVN.

## Step 3: Dump Everything, Once

I wrote `backup-assembla.sh`: it lists every space, saves the API metadata as JSON, then dumps each SVN repository into a single `backups/assembla/` folder. Re-running it skips what already exists, appends to a log and writes checksums. If an SVN dump fails, it falls back to a Git-over-SSH clone.

Two practical details worth mentioning: missing optional tools (tickets, files) make the API answer 404, which the script treats as "empty"; and the two old Trac spaces needed the default SVN path because their tool URL points at Trac.

## Step 4: Convert SVN to Git

For each dump, `convert-to-git.sh` loads it into a temporary SVN repository with `svnadmin load`, detects the layout (`trunk`/`branches`/`tags` or flat), runs `git svn clone` with full history and turns SVN tag branches into real Git tags. The original dumps are kept, so the Git repositories are an extra copy, not a replacement.

One gotcha: Git cannot even `init` on an SMB network share without chmod/locking support, so the conversion runs on local disk and the finished repositories are copied to the NAS afterwards. Another one: an automatic `git gc` running during that copy can delete loose objects mid-flight, so the script disables auto-gc and packs each repo before copying.

## The Numbers (Anonymized)

| | |
| --- | --- |
| Repositories | **15** |
| Total revisions | **603** |
| Oldest commit | **October 2009** |
| Newest commit | **July 2016** |
| Total dump size | **2.2 GB** |
| Largest repository | **1.3 GB** |
| Smallest repository | **under 1 KB** |
| Git repositories after conversion | **15** |

No project names, no file names - just a decade of side projects, safely out of a service I no longer depend on.

## What the Archive Looks Like

Everything lands in one folder, reused across runs:

```
backups/assembla/
├── spaces.json                 # all spaces
├── spaces/<space>/             # per-space metadata, repo URLs, tickets, documents
├── svn/<space>.dump            # full SVN repository dumps
├── git/<space>/                # converted Git repositories
├── backup.log                  # appended run log
└── SHA256SUMS                  # checksums of the dumps
```

Three design decisions are hidden in that tree. The API metadata is saved next to the code, so tickets and repository URLs survive even if a dump fails. The log is appended, never overwritten, so a second run tells you what changed. And the checksums are written at dump time, which means a corrupted download is detectable years later, when re-downloading is no longer an option.

## What the API Could Not Give Me

Two things never made it into the archive through the API: wiki pages and binary files. The Assembla API simply does not expose them, so they had to come from the UI's *Space Settings → Backup and Data Export*. It is the kind of gap you discover only when you try to restore something - which is exactly why the project keeps a note about it in the README.

The same goes for credentials: the SVN server only accepts the account login, not the API keys, and `.env` (with the keys) is gitignored while `backups/` never leaves my own storage. A backup tool that leaks the thing it backs up would be a bad joke.

## What I Learned

- A backup is only real if you have seen it restored. All 15 Git repositories pass `git fsck`.
- API access is not the same as source access: plan for a second protocol.
- Keep the raw dumps. Converting is cheap; re-downloading a repository that no longer exists is impossible.

## Related Pages

- Project: [Assembla Backup](projects-assembla-backup.html) - the scripts are on [GitHub](https://github.com/rodvieirasilva/assembla-backup).
