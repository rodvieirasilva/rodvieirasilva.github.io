---
language: en
stream: posts
title: "One More Step for the Server: From Cloudflare Tunnel to Tailscale"
slug: homelab-remote-access-tailscale
date: 2026-12-11
extra:
  image: static/posts/covers/posts-homelab-remote-access-tailscale.png
tags: homelab, tailscale, cloudflare, android, termux, vpn, ssh
description: Choosing how to reach the phone homelab from anywhere - why Cloudflare Tunnel lost to Tailscale, and what it took to run a Tailscale daemon on a rooted Android phone.
---

The [Moto G8 Power homelab](posts-homelab-from-dragonboard-to-motog8power.html) is running: DNS, DHCP, SSH, Caddy, the WhatsApp gateway and a Telegram MCP server. The next step is the obvious one - reaching all of it from anywhere, not just from the couch. Here is the reasoning that led from a Cloudflare Tunnel idea to a Tailscale mesh.

## The first idea: Cloudflare Tunnel

The original plan was a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/): a free outbound-only connection from the phone to Cloudflare, no ports opened on the router, and Cloudflare Access in front for the login page.

Three problems showed up quickly:

1. **Subdomains need a domain.** A named tunnel maps hostnames under a zone you own and manage at Cloudflare. Without a domain, the free "quick tunnel" gives you a single random `trycloudflare.com` hostname that changes on every restart - useless for SSH or a bookmark.
2. **HTTP only.** A tunnel maps hostnames to local ports; arbitrary TCP (like SSH) needs `cloudflared access` on every client anyway.
3. **The login-once idea is session auth.** The plan was a login page that whitelists your IP for three days, so you authenticate once and then everything works. Caddy's core has no sessions - that would need tinyauth or Authelia - and the three-day expiry is a great way to lock yourself out of your own server.

Cloudflare Tunnel stays on the list for the day a domain exists. Without one, it is not the right tool.

## The pivot: Tailscale

[Tailscale](https://tailscale.com) is a mesh VPN built on WireGuard with a free plan, and it needs no domain at all:

- every device gets a stable name in your tailnet (`motog8power`, `ryzen`, ...) via MagicDNS
- every port of the phone is reachable over its tailnet address - SSH, HTTP, DNS, the waxum API
- one login per device, no open ports, no certificate management
- it works through NAT and changes of network

That is exactly the "login once, then everything" model - just implemented properly, per device instead of per IP.

## Running Tailscale on a rooted Android phone

Android is not a supported Tailscale OS, but the Linux arm64 binaries from `pkgs.tailscale.com` are static and run fine in Termux:

- the daemon runs as root from `/data/adb/tailscale`, started at boot by a Magisk script
- login: `tailscale up` either takes an auth key or prints a login URL; the key we had was single-use and had already been consumed, so the URL did the job (lesson: generate a reusable key)
- `--accept-dns=false` keeps AdGuard Home the only DNS authority on the phone

One Android quirk cost some time: the daemon logged `connect: network is unreachable` while a normal shell could reach the internet. Android keeps the default route in a per-network routing table and selects it with a socket mark - sockets from unmarked processes like `tailscaled` never see it. The fix is one rule:

```sh
ip rule add pref 51 from all lookup wlan0
```

The boot script re-adds it on every boot.

## The daemon, the boot script and the ports

The whole install is a static arm64 tarball from `pkgs.tailscale.com` unpacked into `/data/adb/tailscale`, with the state and the control socket next to the binaries. `tailscaled` runs as root with a real TUN interface:

```sh
tailscaled --tun=tailscale0 \
  --state=/data/adb/tailscale/tailscaled.state \
  --socket=/data/adb/tailscale/tailscaled.sock \
  --port=41641
```

The boot script waits eight seconds for Android to bring the network up, starts the daemon and re-adds the routing rule. Eight seconds is not a magic number - it is the amount of patience that made the thing survive a reboot. `tailscale up` then runs with `--accept-dns=false` (so AdGuard Home stays the only DNS authority on the phone) and `--ssh` (so the tailnet can open the phone's SSH without a separate key dance).

Once the phone is on the tailnet, every port is reachable from any other device on it: SSH on 22 and 8022, Caddy on 80/443, AdGuard on 53 and 3000, the waxum API on 3451. No port forwarding, no public IP, no certificate to renew by hand.

## The security model

Tailscale is not a public tunnel: the phone is only reachable by devices logged into the same tailnet, each one authenticated individually. That is the "login once, then everything" idea from the beginning of this post, done per device instead of per IP. MagicDNS gives every machine a stable name, and Tailscale can issue HTTPS certificates for the `*.ts.net` names, which means Caddy and the browser can agree on TLS without me managing a CA on every client.

One honest warning from the setup: SELinux complains about Tailscale SSH. The regular `sshd` over the tailnet address works fine, so the warning is noise - but it is there, and the docs say so.


## What's next

Tailscale on the other machines, HTTPS certificates for the `*.ts.net` names through Tailscale, and - if a domain ever shows up - a Cloudflare Tunnel as the public front door. The server keeps getting less local and more useful.

The short version lives on the [HomeLab: Moto G8 Power home server](projects-homelab-motog8power.html) project page.
