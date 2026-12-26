---
language: en
title: setup-philipstv
slug: setup-philipstv
date: 2026-11-22
tags: philips-tv, jointspace, smart-tv, reverse-engineering, dhcp, uart, homelab, bash, python
description: Network tooling, hardware notes, and a five-layer firmware and DHCP investigation for a 2013 Philips 47PFL8008G/78 (L12M3.1L LA) NetTV in the homelab.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-philipstv
  image: static/projects/setup-philipstv.png
  technologies: ["Bash", "Python", "JointSpace API", "BusyBox", "UART", "AdGuard Home", "mise", "Bats"]
  featured: false
---

**setup-philipstv** documents everything verified on a 2013 **Philips 47PFL8008G/78** (`L12M3.1L LA` chassis, MediaTek `MT5396` SoC) running Philips' proprietary NetTV Linux stack next to [`setup-mibox4`](projects-setup-mibox4.html) in the living room. Driven from [`setup-asus`](projects-setup-asus.html) and anchored to [`setup-motog8power`](projects-homelab-motog8power.html), it pairs JointSpace v1 diagnostics with reproducible reverse-engineering notes, a DHCP option-handling test harness, SAM USB service dump documentation, non-invasive UART wiring diagrams, and DNS-level LAN quarantine.

## What it does

- **JointSpace v1 diagnostics (`mise run status` / `mise run probe`)** — queries `/1/system`, `/1/audio/volume`, and `/1/sources` on port `1925`, maps which v1 vs. v6 endpoints answer (`200`, `403`, `404`), and records Wake-on-LAN standby behaviour.
- **UPG firmware container research (`docs/upg-firmware.md`)** — contrasts the newer `NFWB` container (`MajorTomSec/UPG_Tools` submodule) against the older 2014 `OPLF` format (`unixtract`), maps all 19 partitions (`kern`, `root`, `3rdp`, `nvrm`, `edid`, ...), and documents the AES-128 key search across 375 public candidates and the TV's own NVM dump.
- **Five-layer DHCP option investigation (`docs/dhcp-injection-investigation.md` + `scripts/exploit-dhcp/`)** — includes a MAC-filtered Python DHCP diagnostic server (`dhcp_inject.py`), an RFC 2132 packet validator (`decode_dhcp.py`), an HTTP/TCP callback listener (`listener.py`), and an isolated 520-case shell evaluation matrix (`shell_harness.sh`) tested against both Bash and locally compiled BusyBox `1.15.3` `ash`.
- **SAM service menu & USB dump analysis (`docs/usb-service-dump.md`, `docs/tv-dumps-analysis.md`)** — step-by-step FAT32 stick setup and `062596 + INFO` `T2U`/`U2T` backup instructions, plus a structural decode showing that NVM is plain EEPROM, EDID is standard VESA, and the `CHTB` channel list uses raw `DEFLATE` streams rather than encryption.
- **External UART access guide (`docs/uart-access.md`)** — annotated rear-view pinout and wiring diagrams for Connector 9 (accessible without opening the chassis), multimeter pin identification, and active-USB or `ser2net` long-run options.
- **Per-client DNS quarantine (`docs/tv-dns-queries.md`)** — lists every domain the TV resolved in AdGuard Home logs (`nettvservices.com`, `zeasn.tv`, `certs.opera.com`, `imasdk.googleapis.com`) alongside the declarative LAN-only client policy on [`setup-motog8power`](projects-homelab-motog8power.html).

## Under the hood

- **Privacy-first repository hygiene** ([`2b48ef2`](https://github.com/rodvieirasilva/setup-philipstv/commit/2b48ef2727e781f8f180f1de05dea0f187dd6a2e), [`e8e546a`](https://github.com/rodvieirasilva/setup-philipstv/commit/e8e546a607df234d5af489f3157c58d322a1a063)) — unit-specific LAN IPs, MACs, serials, proprietary firmware archives, service manual PDFs, and NVM dumps stay strictly gitignored (`device.local.txt`, `tv-dumps/`), while docs and scripts use RFC 5737 placeholders.
- **Engineering checklists from [ai-utils](projects-ai-utils.html)** ([`fcb6400`](https://github.com/rodvieirasilva/setup-philipstv/commit/fcb640018f97c57e05296480e1368c233c701d81)) — every script uses `set -euo pipefail`, `BASH_SOURCE[0]` path resolution, and `-h`/`--help`; verified locally and on GitHub Actions CI via `mise run check` (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci`, `ruff check`, Bats mock-JointSpace E2E tests, Python DHCP/listener tests, and `gitleaks`).

## Related Post

- [Five Power Cycles, 375 AES Keys, and Zero Root: Trying to Hack My 2013 Philips TV](posts-trying-to-root-philips-47pfl8008g-tv.html) — the full candid story: chasing encrypted `OPLF` firmware, turning the homelab phone into a temporary DHCP server, testing 520 shell combinations against BusyBox `1.15.3`, dumping the EEPROM via SAM, and settling on DNS quarantine plus a clean UART blueprint.
