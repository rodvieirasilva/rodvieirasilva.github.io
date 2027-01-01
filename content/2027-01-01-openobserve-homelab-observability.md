---
language: en
stream: posts
title: "My Homelab Finally Tells Me Why It Broke"
slug: openobserve-homelab-observability
date: 2027-01-01
extra:
  image: static/posts/openobserve-homelab-observability/command-center.png
  mermaid: true
tags: homelab, observability, openobserve, victoriametrics, opentelemetry, android, magisk, dashboards
description: How I put logs, metrics and traces from every homelab service into one OpenObserve instance on a rooted Moto G8 Power - and the four bugs that made every dashboard look empty.
---

For months, the most useful thing my homelab could tell me was *that* something was down. A red row in a process list, a WhatsApp message at an awkward hour - and then me, SSHing into a phone, tailing one giant log file to guess which of twenty services had actually broken.

This week that changed. Every service on the phone - and a few machines around the house - now ships its logs, its metrics and its traces into one **OpenObserve** instance running on the Moto G8 Power itself, the same phone that serves my DNS, DHCP and reverse proxy. Six dashboards, one public link each, all embedded in Glance. I can open the homelab command center on any browser and see error rates per process, disk per host and the slowest HTTP endpoint without a single SSH session.

![Homelab Command Center dashboard: targets up/down, LAN traffic and memory per process](/static/posts/openobserve-homelab-observability/command-center.png)

## Where this came from

The homelab has been living on this phone since it moved off the DragonBoard - that story is in [From DragonBoard to Moto G8 Power: A New Home for the Homelab](posts-homelab-from-dragonboard-to-motog8power.html), and the always-current catalog entry is [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power.html). For a while the monitoring story was a small metrics dashboard and a lot of `grep`. It worked, in the sense that if I looked hard enough I could find out what happened.

But "if I look hard enough" is not observability. I wanted the three signals in one place: **logs** I could search, **metrics** I could chart, and **traces** to see a request's path. And I wanted it to answer from the phone, because the phone is the machine that never sleeps.

## The pipeline

Here is the whole thing as it runs today:

```mermaid
flowchart LR
  subgraph Phone["Moto G8 Power (Magisk + process-compose)"]
    Apps["homelab services<br/>caddy, waxum, dagu, webui, ..."]
    VMA["vmagent"]
    OTC["otelcol-host"]
    OO["OpenObserve"]
    GL["Glance"]
    Apps -- "/metrics (Prometheus text)" --> VMA
    Apps -- "host metrics, log file, HTTP probes" --> OTC
    VMA -- "remote write" --> OO
    OTC -- "OTLP logs / metrics / traces" --> OO
    OO -- "dashboards + public links" --> GL
  end
  LAN["Ryzen, Asus, DragonBoard, MiBox"] -- "/metrics" --> VMA
```

Three pieces, each doing what it is best at:

- **vmagent** ([VictoriaMetrics](https://victoriametrics.com)) scrapes every Prometheus endpoint - the phone services and the LAN hosts - and remote-writes them into OpenObserve. It is tiny and buffers on disk when OpenObserve is restarting.
- **otelcol-host** is a minimal [OpenTelemetry](https://opentelemetry.io) Collector I build with `ocb`: only `hostmetrics`, `filelog`, `httpcheck` and `otlp` receivers - a ~35 MB binary instead of the ~280 MB contrib bundle. It reads `process-compose.log`, probes thirteen HTTP endpoints and accepts OTLP traces.
- **OpenObserve** ([v1.3.0](https://openobserve.ai)) stores all of it: the Prometheus write API for metrics, OTLP for logs and traces, plus a VRL pipeline that enriches every log line with request ids, trace ids, HTTP status and duration.

A log line's life: a child process writes JSON to `process-compose.log` → the Collector parses it and drops the observability stack's own lines (no feedback loop) → OTLP to OpenObserve → the `parse_homelab_logs` VRL function flattens the MDC fields → the `homelab_logs` stream → dashboards and alerts. Everything on the phone is managed by [process-compose](https://github.com/F1bonacc1/process-compose), and the whole configuration is code in [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power).

## The fights

For a change that ended with everything green, this took an absurd number of small fights. Four of them are worth telling.

### 1. The web UI spoke JSON, not Prometheus

The first scrape config was naive: point vmagent at every `/metrics` and call it a day. Twenty minutes later the log was a wall of red:

```
cannot unmarshal Prometheus line "{\"errors_by_route\":{},...}"
```

The [process-compose-webui](projects-process-compose-webui.html) was serving JSON counters on `/metrics` - a fine API, just not something a Prometheus scraper can eat. The lazy fix would have been to delete the target. Instead I added a real text exposition to the webui (`/metrics/prometheus`): per-route requests and errors, upstream errors, uptime, CPU, heap, goroutines and build info. The JSON stayed for backward compatibility, and vmagent got what it needed. `up{job="process-compose-webui"}` is 1 now.

### 2. otelcol was splitting lines in half

Then `otelcol-host` started logging `Failed to process entry` every few seconds. My first instinct - "the JSON parser is choking on the log" - was wrong: 99,999 of 100,000 complete lines were valid JSON (I checked with Go's own decoder). The culprit was the filelog receiver's 500 ms **force flush**: when process-compose writes a long line in chunks, the receiver flushes the partial line as an entry, and the rest becomes another fragment. process-compose always terminates lines with a newline, so I disabled the flush (`force_flush_period: 0`) and the parser errors and garbage entries stopped.

That fix is also in [`3fed73d`](https://github.com/rodvieirasilva/setup-motog8power/commit/3fed73d).

### 3. The dashboard was empty - three different bugs wearing the same mask

![Logs, Traces & HTTP Uptime dashboard: log lines, error counts, trace spans and log volume by process](/static/posts/openobserve-homelab-observability/logs-traces.png)

An empty dashboard is not a diagnosis. Mine had three separate causes:

- **SQL panels without column metadata.** The public dashboard passes SQL results through unchanged, but the renderer maps columns from each panel's `fields.x/y` config. My custom-SQL panels had them empty, so metric tiles showed `0` and tables rendered rows with no cells. Filling in `{label, column, alias}` items for every query fixed it ([`a7172dc`](https://github.com/rodvieirasilva/setup-motog8power/commit/a7172dc)).
- **Variables frozen to `.*`.** I first concluded public links never substitute variables. Wrong. OpenObserve *does* substitute them - but inside `=~"..."` a value is regex-escaped unless it is a real option value. The sync script froze every variable to `.*`, which became a literal `\.\*` and matched nothing. It now resolves each variable's actual values and merges them into the link ([`539068b`](https://github.com/rodvieirasilva/setup-motog8power/commit/539068b)).
- **A `SELECT` that never filtered.** After adding a Process variable to the logs dashboard, `WHERE process IN ($process)` needed the frozen value list too - same mechanism, one more place to get right ([`1256170`](https://github.com/rodvieirasilva/setup-motog8power/commit/1256170)).

The lesson I keep re-learning: when a UI shows nothing, test the layers separately - data, payload, renderer - before concluding anything.

### 4. Observability should not eat the phone

With everything on, the process-compose log grew at ~14 MB/h - mostly Go stack traces from the parser errors and OpenObserve's own INFO chatter. After the fixes it is ~5 MB/h, the file is rotated daily by a [Dagu](https://github.com/dagu-org/dagu) job, and the duplicated stdout copy is no longer written ([`bb239e4`](https://github.com/rodvieirasilva/setup-motog8power/commit/bb239e4)). The phone still has 12 GB free on `/data`, and OpenObserve keeps 14 days of data within a 20% memory budget.

## What it looks like now

OpenObserve itself, on the phone: disk, memory budget, streams, ingestion rate - all visible from the OpenObserve & Phone Internals dashboard:

![OpenObserve & Phone Internals: disk used, memory budget, streams, ingestion rate](/static/posts/openobserve-homelab-observability/openobserve-phone.png)

And because homelab disks lie to you, every volume of every host in one place:

![Homelab Hosts & Storage: disk usage and free space per volume](/static/posts/openobserve-homelab-observability/hosts-storage.png)

The six dashboards - Command Center, Caddy, Apps, OpenObserve internals, Hosts & Storage and Logs/Traces/Uptime - are JSON files in the repository, synced to the phone by one script. Each has a public link with frozen values, so [Glance](https://github.com/glanceapp/glance) can embed them without a login. The same stack also sends WhatsApp alerts for service scrape failures, HTTP uptime failures, disk space, memory and error spikes.

## What I learned

- **Docs before conclusions.** I was sure public dashboards ignored variables; the docs said otherwise, and the source showed why my test lied. One API call with a concrete value would have saved an hour.
- **"Empty" has many parents.** Three unrelated bugs produced the identical symptom.
- **Logging is a product, not a byproduct.** Force flush, rotation, duplication and level noise all needed decisions of their own.
- **One phone can hold the whole observability stack** if you choose light pieces: vmagent for scraping, a minimal Collector for host/log/trace work, OpenObserve for everything else.

## What's next

The old lightweight metrics dashboard is on its way out - OpenObserve now covers what it did, and I want one monitoring story, not two. Next: drilldowns from dashboard tables into the log explorer, a few more alert rules, and maybe a trace of my own request through Caddy some day.

Everything lives in [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power), and the phone it runs on is catalogued in [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power.html). If you run a homelab on a phone, steal the idea - it scales down surprisingly well.
