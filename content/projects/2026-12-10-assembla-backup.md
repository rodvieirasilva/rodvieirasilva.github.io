---
language: en
title: Assembla Backup
slug: assembla-backup
date: 2026-12-01
tags: bash, svn, git, backup, assembla
description: Shell scripts to archive an entire Assembla account - space metadata via the API, full Subversion dumps, and conversion of every dump into a ready-to-use Git repository.
extra:
  language: Bash
  repo_url: https://github.com/rodvieirasilva/assembla-backup
  technologies: ["Bash", "Subversion", "git-svn", "Assembla API", "Gitleaks", "mise"]
  featured: false
---

**Assembla Backup** is a small set of shell scripts that rescues an entire [Assembla](https://www.assembla.com/) account before it disappears: it archives the space metadata through the API, dumps every Subversion repository, and converts each dump into a ready-to-use Git repository.

## What It Does

- **`backup-assembla.sh`:** lists every Space via the Assembla v1 API, saves space metadata, repository URLs, tickets and file metadata as JSON, then dumps each Subversion repository with `svnrdump` (also handling old Trac spaces) and falling back to a Git-over-SSH clone if an SVN dump fails.
- **`convert-to-git.sh`:** loads each dump into a temporary SVN repository, detects the layout (`trunk`/`branches`/`tags` or flat), runs `git svn clone` with full history, and turns SVN tag branches into real Git tags.

Everything accumulates in a single `backups/assembla/` folder: `spaces/` for the API data, `svn/` for the original dumps and `git/` for the converted repositories. Re-running the backup only fetches what is missing.

## Engineering Notes

- Assembla's API keys do not authenticate the SVN server - the repository dumps need the account's own login credentials.
- SSH keys only work for Git repositories, not for SVN over SSH.
- Missing optional tools (tickets, files) make the API return 404; the script treats those as empty instead of failing.
- The conversion builds on local disk because Git cannot initialize on network shares without file locking/chmod support (such as SMB).

## Security

The repository ships `.env.example` only. The real `.env` and the entire `backups/` archive are git-ignored, and `mise run verify` runs Gitleaks over the working tree.

## Related Post

- [Rescuing My Old Assembla Projects: SVN Dumps, Git Conversion and a Decade of Side Projects](posts-rescuing-old-assembla-projects.html)
