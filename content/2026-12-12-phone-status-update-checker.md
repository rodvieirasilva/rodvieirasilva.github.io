---
language: en
stream: posts
title: "How My Phone Learned to Check Its Own Updates"
slug: phone-status-update-checker
date: 2026-12-12
tags: go, android, homelab, cli, github-releases, open-source
description: The story behind phone-status - from a stats script buried in my homelab repo to a self-updating Go CLI - including the day its update checker silently knew nothing, and making the release source configurable.
---

The Updates widget on my dashboard said "up to date". Every app under it said `unknown`. That is the worst sentence a monitoring tool can write, and my own phone-status had just written it.

This is the story of that binary: where it came from, what it does, and how I ended up redesigning the part of it that fetches releases.

## Where this came from

My [homelab runs on a rooted Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html) - DNS, DHCP, Caddy, SSH and a couple of messaging services on a phone with a battery as its UPS. A dashboard ([Glance](https://github.com/glanceapp/glance)) shows its state, and dashboard widgets need data.

The first version was a single file: `scripts/phone/phone-stats.go`, living inside the [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power) repository, compiled on the host and pushed to the phone. That worked until it didn't: the script wanted tests, flags, JSON that Glance templates could rely on, and - the wish that started all of this - the ability to update itself without me copying binaries over adb.

So it became a real project: [phone-status](https://github.com/rodvieirasilva/phone-status), a standalone Go CLI with its own release cycle. The homelab repo still deploys it; it just downloads a release now instead of building my script.

## What the binary does

One small Go binary, standard library first (the only dependency is a TOML parser), with five jobs:

- **`stats`** - battery, CPU, load, memory, disk, Wi-Fi, uptime and a health summary, read from `/proc` and `/sys`. The filesystem is behind an interface, so tests feed fake `/proc` trees instead of the host.
- **`services`** - TCP probes of the configured ports, so the dashboard knows SSH or AdGuard is actually listening.
- **`updates`** - the release checker this post is about.
- **`serve`** - the same snapshot over HTTP, `/stats`, consumed by Glance. The JSON field names are a contract: the templates read `battery.percent`, `cpu.temp`, `load.percent`, `updates.available_text`...
- **`update`** - self-update from GitHub releases, with SHA-256 verification and an atomic rename.

![phone-status stats output](/static/posts/phone-status/stats.png)

Configuration is layered the boring way: flags beat environment variables, which beat the TOML file, which beats the defaults. `phone-status config --init` writes every option with its default, and `phone-status config` prints what the process actually resolved.

## How the update checker knows Caddy is outdated

Each check is a small recipe in the config:

```toml
[[checks]]
name = "Caddy"
source = "github"
repo = "caddyserver/caddy"
command = ["/data/adb/caddy/caddy", "version"]
```

Two questions have to be answered: *what is installed* and *what is the latest*.

For the installed side, either a `version_file` is read (Glance keeps a `VERSION` file written at build time) or a `command` runs - `caddy version` prints `v2.11.9 h1:...`, and a parser extracts the first version-like token. Some tools print `AdGuard Home, version v1.0.2`, some print `31.1:MAGISK:R`; the parser tolerates all of it.

For the latest side, the GitHub REST API answers `GET /repos/{owner}/{repo}/releases/latest`, and the `tag_name` is the latest version. A `GITHUB_TOKEN` raises the rate limit when it is set - as an environment variable, never a flag, because flags leak into `ps`.

Then the two strings are compared numerically, `2.11.9` against `v2.11.9`, after stripping a `v` and any pre-release suffix. If either side is missing, the state is `unknown` - deliberately, instead of guessing.

The self-update reuses the same release lookup, then picks the asset matching `{os}_{arch}`, downloads it, checks it against the release's `_checksums.txt`, and replaces the running binary with a temp file and a rename.

## The day it knew nothing

On the phone, the updates table looked like this:

![updates before: every latest is unknown](/static/posts/phone-status/updates-before.png)

Every `CURRENT` was right. Every `LATEST` was `?`. And the summary line above it said "up to date", because "available" only counts apps in state `new` - a table full of `unknown`s counted as zero pending updates. The dashboard was not lying on purpose; it just had nothing to say and said the happy thing anyway.

The network was fine: `ping` reached GitHub, `curl` returned HTTP 200 from the root shell. So it was Go-specific. And the answer was in my own homelab notes: on Android, Go does not find the system CA store by itself - the certificates live under `/system/etc/security/cacerts`, and the process needs `SSL_CERT_DIR` pointing there. AdGuard Home is started with exactly that export (which is why its DNS-over-HTTPS upstreams work), but the boot script that starts phone-status never set it. Every TLS call failed certificate verification, every release lookup errored, and every check quietly became `unknown`.

With the variable set:

![updates after: real versions and states](/static/posts/phone-status/updates-after.png)

telegram-mcp showed up as `new`: 3.5.1 installed, v3.5.18 the latest - and that one is a real finding, not a demo.

The lesson that generalizes: when a check cannot reach its source, say so loudly. The summary should never render a table of `unknown`s as "up to date", and the boot script on the phone needs the certificate export. A silent `?` is worse than a red error, because you stop looking at it.

## Making the source configurable

The last change came from a limitation I kept hitting: the checker assumed GitHub. `repo = "owner/name"` was mandatory, and `GET /repos/.../releases/latest` was the only way to ask "what is the latest version?". But not every service publishes on GitHub - some have a website, a distro feed, a JSON endpoint of their own.

So the lookup became a named source:

```toml
[[checks]]
name = "Glance"
source = "github"
repo = "glanceapp/glance"
version_file = "/data/adb/glance/VERSION"

[update]
source = "github"
repo = "rodvieirasilva/phone-status"
```

In the code, a `Getter` resolves a check's latest release, and one function dispatches on the source:

```go
func LatestOf(ctx context.Context, getter Getter, check config.Check) (Release, error) {
	switch check.Source {
	case "", config.SourceGitHub:
		return getter.LatestFor(ctx, check)
	default:
		return Release{}, fmt.Errorf("unknown update source %q", check.Source)
	}
}
```

An empty source means GitHub (old configs keep working), and an unknown source is an error, not a silent fallback. Validation now complains per check if the source is empty, and so does `[update]` when checking is enabled. The self-updater has the same `Source` field and refuses anything it does not know.

Right now `github` is still the only implementation - but adding another one is a new constant, a getter, and one `case`. No config shape changes, no renaming of JSON fields. That is the whole point: the mechanism is in place before the second source exists.

## What I learned

- A monitor that cannot check must say so. `unknown` rendered as "up to date" is a bug even when the code is technically correct.
- Android is a Linux with opinions: certificate stores, routing tables and encrypted storage all have quirks worth writing down. The `SSL_CERT_DIR` line cost an afternoon; the note already existed in the repo.
- Version comparison is easy to get almost right. Numeric segment comparison beats string comparison (`2.10.0` vs `2.9.0`), and a missing side must be `unknown`, never `upgradable`.
- Stable JSON field names are a feature. Glance templates read paths like `updates.apps[].state`; renaming a field would break the dashboard silently.

## What's next

Fix the summary text and the phone's boot script, then add a second source - probably a plain HTTP endpoint returning JSON - so the next tool that does not live on GitHub can be watched too. The long-term dream is that the phone tells me what is outdated *and* updates it, which is what the unauthenticated `/update` endpoint on the LAN already starts to do.

The short version of this project lives on the [phone-status project page](projects-phone-status.html), and the homelab it watches is on [HomeLab: Moto G8 Power home server](projects-homelab-motog8power.html).
