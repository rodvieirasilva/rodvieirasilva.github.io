---
language: en
stream: posts
title: "Five Power Cycles, 375 AES Keys, and Zero Root: Trying to Hack My 2013 Philips TV"
slug: trying-to-root-philips-47pfl8008g-tv
date: 2026-12-26
extra:
  image: static/posts/trying-to-root-philips-47pfl8008g-tv/uart-wiring.png
  mermaid: true
tags: philips-tv, smart-tv, reverse-engineering, dhcp, busybox, uart, adguard-home, homelab
description: A full day of trying to get a root shell on a 2013 Philips 47PFL8008G/78 NetTV — encrypted OPLF firmware, a rogue DHCP server on my homelab phone, 520 BusyBox shell tests, SAM EEPROM dumps, and the pragmatic DNS quarantine that actually worked.
---

Five times I walked into the living room, yanked a 47-inch TV out of the wall, counted to ten, and plugged it back in. On the other side of the room, my phone was masquerading as the LAN's DHCP server, handing the TV a specially crafted lease every sixty seconds while my workstation waited for a single HTTP hit or a dead `udhcpc` process. The TV accepted every single poisoned ACK politely — and executed **nothing**.

That was how I spent an entire day trying to get a shell on my 2013 **Philips 47PFL8008G/78** (`L12M3.1L LA` chassis). I walked away with zero root, a much deeper respect for 2014 embedded firmware engineering, a complete UART wiring blueprint, a DNS quarantine that silenced the TV's ad SDKs, and a clean repository in [setup-philipstv](projects-setup-philipstv.html).

## Where this came from

Earlier that week I had tamed the rest of the living room. The always-on homelab brain ran on a rooted phone in [setup-motog8power](projects-homelab-motog8power.html) ([From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html)), living-room music ran on [rj-home-skill](projects-rj-home-skill.html) ([Alexa YouTube music post](posts-alexa-youtube-music-homelab-rust.html)), and the Android TV box next to the television had just been stripped down and given a custom Java home screen in [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 debloat & RJ Launcher post](posts-mibox4-debloat-tuning-rj-launcher.html)).

Only the TV itself remained a black box.

Initial probing from my [setup-asus](projects-setup-asus.html) workstation ([`2b48ef2`](https://github.com/rodvieirasilva/setup-philipstv/commit/2b48ef2727e781f8f180f1de05dea0f187dd6a2e)) confirmed why: this is not an Android TV. It runs Philips' proprietary MediaTek `MT5396` Linux NetTV stack on firmware `L12M31L_003.010.005.001`. Port `1925` exposes the old JointSpace **v1** REST API (`/1/system`, `/1/audio/volume`, `/1/sources`), while every v6 endpoint answers `403 Forbidden`. Port `2323` speaks an undocumented binary protocol. The NIC answers pings in standby, yet Wake-on-LAN magic packets refuse to wake the panel.

Naturally, curiosity won: *it runs Linux, right? How hard could it be to read `/etc` and see what is inside?*

## Act 1: The firmware container that tried to fill my disk

My first bet was static analysis: download the official firmware, unpack the root filesystem, and read the init scripts.

Philips' old `download.p4c.philips.com` CDN now dies with a Cloudflare `530` error, and the TV's `003.010.005.001` build was OTA-only and never published anywhere. After digging through repair forums and an old truncated `47pfl8008g_78_fus_brp_rom.zip` download, I tracked down the latest public archive for the chassis: `L12M3.1L LA_V003.010_2014-10-01` (`Autorun.upg`, build `003.010.000.001`). Since the full UPG was missing from EletrônicaBR's repair library, I uploaded a copy there too so the next technician hunting for it wouldn't hit the same dead CDN.

Then I added [`MajorTomSec/UPG_Tools`](https://github.com/MajorTomSec/UPG_Tools) as a submodule, built `UPG_extract`, and pointed it at `Autorun.upg`.

Bad idea. `UPG_Tools` expects Philips' newer **`NFWB`** container. My 2014 TV uses the older **`OPLF`** format (`"2K12 OPLF Engament 6000"` — complete with Philips' own typo in *Engagement*). Misreading the header, `UPG_extract` announced **`544,501,349 files found`** and began writing garbage across `.build/` until I killed it.

Switching to [`johncarmack1984/unixtract`](https://github.com/johncarmack1984/unixtract) finally decoded the outer `0x90` MediaTek PKG header cleanly and listed all **19 partitions**: `ixml`, `kern` (`2.4 MB`), `root` (`46.1 MB`), `3rdp` (`85.6 MB`), `load`, `nvrm`, `edid`, `uenv`, and friends. Every single non-empty partition reported `[ENCRYPTED]`.

A quick structural check confirmed the catch: all 13 non-empty partitions shared the exact same first ciphertext block (the encrypted `reserved mtk inc` sub-header), proving a single AES-128 key for the whole model. I tested all **375 key/IV candidates** in `unixtract`'s `keys.ukf` database — including `Philips 2012/2013` and `TPV_MTK2K14PLF_EU1` — plus hashed derivations of model strings and chassis IDs. Zero matches.

Hunting through XDA's classic thread *"Rooting MediaTek Based Linux Smart TV"* (`t/3150281`), OpenLGTV Discord, and Telegram hardware groups made the reason painfully clear: the AES key (`*_UPG_AES_Prod.key`) only lives **inside the TV**. To decrypt the firmware, you first need a shell on the TV.

## Act 2: Turning my homelab phone into a rogue DHCP server

That XDA thread dropped a tempting breadcrumb. Researchers on 2014 MediaTek Philips sets (`QN141E`) had gotten their initial root shell over the LAN using **CVE-2011-2716** — a classic BusyBox `udhcpc` bug where raw DHCP option strings (`domain`, `hostname`, `nisdomain`, `tftp`) are exported straight into the client's event script without sanitization.

I already controlled the LAN's DHCP server on [setup-motog8power](projects-homelab-motog8power.html). Instead of risking the whole house's network, I wrote a tiny MAC-filtered Python DHCP server (`scripts/exploit-dhcp/dhcp_inject.py`), an HTTP/TCP callback listener (`listener.py`), and an orchestration script (`tv-dhcp-test.sh`) that backed up `AdGuardHome.yaml`, paused AdGuard's DHCP, answered **only** the TV's MAC, and restored everything on `stop`.

```mermaid
flowchart LR
  TV["Philips TV<br/>udhcp 1.15.3"] <-->|"DISCOVER / OFFER<br/>REQUEST / ACK (:67)"| PH["Moto G8 Power<br/>dhcp_inject.py"]
  TV -. "no callback fired" .-> WS["Workstation<br/>listener.py (:8088/:2325)"]
  WS -->|"SSH orchestration"| PH
```

When the first real `DISCOVER` packet rolled into the phone's log, my heart jumped:

```text
client options from 02:00:00:00:00:01: vendor=udhcp 1.15.3; maxsize=576; prl=0103060c0f1c2a
DISCOVER from TV -> OFFER 192.0.2.10, vectors [15, 12], 484B (client max 576)
REQUEST  from TV -> ACK   192.0.2.10, vectors [15, 12], 484B (client max 576)
```

*`udhcp 1.15.3`!* BusyBox `1.15.3` is from 2010 — **five minor versions older** than BusyBox `1.20.0`, where `good_hostname()` finally patched CVE-2011-2716.

I was convinced we had it. And then... silence.

Over the next two hours, I ran round after round:

- First with the classic XDA payload `() { ignored;}; ...` starting `telnetd` and `busybox wget`. Nothing.
- Then shrinking the lease to `120` seconds so the TV renewed automatically every `60` seconds without me sprinting back to the wall outlet.
- Then switching to `$(...)` command substitution, raw newlines, `sleep 30` delays (in case the script ran before `eth0` finished coming up), and three independent callbacks (`wget` HTTP, `nc` TCP, and DNS lookup).
- Finally, a pure shell-builtin death oracle: `kill -9 $PPID`. If *any* command executed at all — even with no `wget`, no `nc`, and no network route — killing `udhcpc` would make the 60-second renewals stop dead.

The renewals never stopped. Every sixty seconds, like clockwork, the TV asked for a lease, accepted our payload in options `15`, `12`, `40`, and `66`, and went right back to showing television.

## Act 3: Five-layer forensic post-mortem

At that point I was half convinced my Python DHCP server had a subtle byte-packing bug. Rather than throwing another random payload at the wall, I opened a second session and audited every single layer from RFC 2132 up to the shell ([`e8e546a`](https://github.com/rodvieirasilva/setup-philipstv/commit/e8e546a607df234d5af489f3157c58d322a1a063)):

```mermaid
flowchart TD
  A["Layer A: RFC 2132 packet encoding<br/>PROVEN OK (6/6 valid, <=576B)"] --> B["Layer B: udhcp 1.15.3 client<br/>Stock PRL & option-57 match"]
  B --> C["Layer C: Vendor event script<br/>BLOCKED (encrypted OPLF rootfs)"]
  C --> D["Layer D: BusyBox 1.15.3 ash matrix<br/>PROVEN: $(...) runs in 12/12 eval idioms"]
  D --> E["Layer E: Historical CVE comparison<br/>XDA vector was Shellshock + 003.007 security fix"]
```

1. **Layer A (Protocol):** I wrote `decode_dhcp.py` to parse and validate every TLV offset, length, and `END` marker against RFC 2132. Every generated `OFFER` and `ACK` validated cleanly under the client's 576-byte limit. (I did catch one funny quirk: a 192-byte payload only fits option `15` at 576 bytes, whereas 69-byte payloads fit all four options `15/12/40/66` — and our 69-byte runs had definitely been delivered.)
2. **Layer B (DHCP Client):** Pulling the real BusyBox `1.15.3`, `1.17.1`, and `1.20.0` source tarballs showed an exact fingerprint match: `udhcp 1.15.3` banner, stock `OPTION_REQ` list `1,3,6,12,15,28,42`, and option `57 = 576` sent in `DISCOVER` only. Stock `1.15.3` copies `OPTION_STRING` verbatim with `memcpy`.
3. **Layer D (Real BusyBox `1.15.3` `ash`):** I patched two old Makefile rules, compiled actual **BusyBox `1.15.3` `ash`** from source, and ran `shell_harness.sh` across **520 combinations** (2 shells × 4 option names × 13 eval/`sh -c` idioms × 5 payload shapes):

| Payload shape | Where it executed (Bash 5.x & BusyBox `1.15.3` `ash`) |
| :--- | :--- |
| `$(cmd)` | **Every** eval / `sh -c` idiom tested (12/12, quoted or unquoted) |
| `` `cmd` `` | 12/12 eval idioms |
| Newline + `cmd` | 10/12 idioms |
| `; cmd` | 8/12 idioms |
| `() { ignored;}; cmd` | Only `eval "<word> $var"` (2/12 idioms) |

4. **Layer E (The plot twist):** Re-reading page 11 of the XDA thread snapped everything into focus. The original `() { ignored;};` payload was actually the **Shellshock (`CVE-2014-6271`)** bash function-import payload! The XDA researcher noted that later firmware stopped being exploitable *"although the udhcpc binary and its calling script are identical"* — which fits a patched `bash` (or `ash`, which never imports functions from env vars). On top of that, Philips' own chassis software history PDF (`32pfl3508g_78_fhi_aen.pdf`) quietly recorded a **`"Security issue"`** fix in `L12M31L_003.007.000.001` (April 2014) — well before my TV's `003.010.005.001`.

**Verdict:** packet delivery was 100% real, and the client binary *looked* like 2010 BusyBox, but the TV's DHCP event script simply does not `eval` option values (or Philips backported `good_hostname()` into `003.007`). More payload gymnastics would have been a complete waste of time.

## Act 4: The SAM service menu and the "encrypted" dump twist

One non-invasive software chance remained. The L12M3.1L LA service manual (part `3122 785 19511`) documented a Service Alignment Mode (**SAM**) that copies the TV's NVM EEPROM, EDID, and channel list straight to a FAT32 USB stick. What if the UPG AES key sat inside that 8 KB NVM?

Even getting into SAM took a comic detour: the code is **`062596` + `INFO`**, which works great until the TV tuner tries to interpret `062` as a 3-digit channel number! Switching to an HDMI input first (where digits don't zap channels) solved it immediately. I formatted a FAT32 stick with MBR/LBA, plugged it in while inside SAM, and pulled four files from `/Repair`: `L12M31L_NVM_T2U.BIN` (`8 KB`), `L12M31L_EDID_T2U.BIN` (`2.5 KB`), `L12M31L_CHTB_T2U.BIN` (`256 KB`), and a companion `Readable.txt`.

At first glance the channel list looked like high-entropy gibberish — I genuinely thought Philips had encrypted the service dumps too. Opening a third inspection session proved the opposite:

- **NVM (`8,192 B`)** is a plain, unencrypted EEPROM image: header `LT2K13`, the entire chassis model table, 12NC board part numbers, `por`/`BRA` locale, old factory network settings, and even my own `MIBOX4` HDMI input label sitting right at `0x1fc0`.
- **EDID (`2,560 B`)** is 10 standard VESA EDID+CTA slots (`edid-decode` parses it with zero errors).
- **Channel list (`262,144 B`)** has plaintext tags (`cl_Zip`) followed by **raw `DEFLATE` streams** (`zlib.decompressobj(-15)`), unpacking cleanly into 71 Brazilian over-the-air TV channels (`TV Globo`, `TV Record`, `TV SBT`, `Jovem Pan News`...).

Great news for backups — terrible news for decryption. Scanning all 8 KB of NVM (checking 367 public key blobs, entropy windows, and trying every single 32-byte sliding window as AES key+IV against `Autorun.upg`) came up completely empty. The firmware key lives in NAND/bootloader, not EEPROM.

## Act 5: What actually worked — DNS quarantine and an external UART blueprint

By evening I accepted the honest truth: getting a shell on this TV without an unpatched LAN bug means plugging a **3.3 V USB-UART adapter** into **Connector 9**.

The pleasant surprise from the service manual was that **you don't even have to open the TV**. Connector 9 (Pin 1 `GND`, Pin 2 `UART_TX`, Pin 3 `UART_RX`) sits right on the rear jack field next to the Ethernet port:

![Philips 47PFL8008G/78 rear view with Connector 9 highlighted next to RJ45](/static/posts/trying-to-root-philips-47pfl8008g-tv/uart-tv-rear-annotated.png)

![UART wiring diagram and multimeter pin-identification steps for Philips 47PFL8008G/78](/static/posts/trying-to-root-philips-47pfl8008g-tv/uart-wiring.png)

Since the TV sits across the room from my desk, running bare TTL wires wasn't an option — either an active USB extension with the adapter at the TV, or a small Linux board (like my old DragonBoard 410c with a USB-UART dongle, **not** its 1.8 V expansion header!) running `ser2net` over the LAN. Everything — parts list, multimeter checks, and read-only boot capture commands — is ready in `docs/uart-access.md` whenever I decide to buy the cable.

Meanwhile, I still wanted the TV to stop phoning home. So I checked what it was actually talking to in 200 MB of [AdGuard Home](https://adguard.com/en/adguard-home/overview.html)'s `querylog.json` on [setup-motog8power](projects-homelab-motog8power.html):

| Domain | Queries (2-day window) | Purpose |
| :--- | ---: | :--- |
| `deviceportal.nettvservices.com` | 66 | NetTV device portal |
| `authorize.nettvservices.com` | 44 | NetTV authorization |
| `time-a.timefreq.bldrdoc.gov` | 23 | NIST clock sync (ignores DHCP option 42!) |
| `certs.opera.com` | 23 | Opera browser certificate checks |
| `*.zeasn.tv` (`epg`, `cdnipepg`, `cache`, `adsdk`, `tou`, `nettv`) | 9 | NetTV EPG & ad SDK |
| `imasdk.googleapis.com` / `www.mediatek.com` / `xml.opera.com` | 3 | Google IMA ads & vendor pings |

If I couldn't remove the apps from the TV, I could still put the TV in a box at the DNS layer. I tested AdGuard Home's per-client `$client=` syntax inside a throwaway local instance using an isolated Linux network namespace (`unshare -rn`) with live DNS probes, then encoded it declaratively as code in [setup-motog8power](projects-homelab-motog8power.html) (`dns-client-filters.conf` + `client_filters.py`):

```text
client philips-tv 192.0.2.10
rule philips-tv ||*^
rule philips-tv @@||lan^
rule philips-tv @@||home.arpa^
rule philips-tv @@||local^
```

External ad/NetTV domains return `0.0.0.0`, local homelab zones still resolve, JointSpace `:1925` keeps answering on the LAN, and every other device on the network stays untouched. (True WAN isolation still belongs in a router firewall rule against literal IPs, which I documented right next to it.)

Finally, before publishing [setup-philipstv](projects-setup-philipstv.html), I ran the Bash and disk-hygiene checklists from [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)) across the whole repo ([`fcb6400`](https://github.com/rodvieirasilva/setup-philipstv/commit/fcb640018f97c57e05296480e1368c233c701d81)): purged an accidentally committed 139 MB `.crdownload` partial firmware blob from local git history before the first push, redacted every real LAN IP/MAC/production code, added Bats mock-JointSpace E2E tests and Python DHCP/listener tests, and wired everything into `mise run check` and GitHub Actions CI.

## What I learned

1. **A vulnerable banner is not a vulnerable execution path.** Seeing `udhcp 1.15.3` feels like an instant win, until you prove packet delivery and realize the vendor's event script never calls `eval`.
2. **Test your own assumptions before blaming the target.** Writing `decode_dhcp.py` and compiling BusyBox `1.15.3` `ash` locally took 20 minutes and ruled out hours of blind payload guessing.
3. **"High entropy" isn't always encryption.** Checking for raw `DEFLATE` (`zlib.decompressobj(-15)`) turned a scary-looking `CHTB` binary into 71 readable Brazilian TV channels.
4. **Even a "failed" root attempt leaves useful artifacts.** I didn't get a shell, yet I now have safe NVM/EDID backups, a complete JointSpace script suite, a DNS quarantine for the TV, and a tested UART wiring guide for round two.

## What's next

The TV stays happily muted on the DNS layer while [setup-mibox4](projects-setup-mibox4.html) handles everything we actually watch. If curiosity strikes again, a cheap 3.3 V FTDI/CP2102 adapter on rear Connector 9 is the only step left to finally read that mysterious `udhcpc` script with my own eyes.

Check out the [setup-philipstv project page](projects-setup-philipstv.html) and [GitHub repository](https://github.com/rodvieirasilva/setup-philipstv), or read how its living-room neighbors are set up in [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 post](posts-mibox4-debloat-tuning-rj-launcher.html)) and [setup-motog8power](projects-homelab-motog8power.html).
