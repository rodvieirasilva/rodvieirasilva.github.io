---
language: en
stream: posts
title: "How I Got ai-memory Running on My Phone Homelab — and Shipped Both Fixes in v3.8.0"
slug: ai-memory-android-temperature-prs
date: 2026-12-26
extra:
  image: static/posts/covers/posts-ai-memory-android-temperature-prs.png
  mermaid: true
tags: rust, android, termux, homelab, mcp, ai, github-actions, open-source
description: From a glibc binary that refused to start on Android to a provider that rejected every sampling temperature except 1.0 — how two merged PRs landed in ai-memory v3.8.0 and let me delete 58 MB of hand-built artifacts.
---

The binary was sitting right there in the directory, executable bit set, 56 MB of compiled `aarch64` Rust — and Android insisted it did not exist: `bash: ./ai-memory-linux-aarch64: No such file or directory`. Five days later, both fixes I wrote for my rooted Moto G8 Power shipped upstream in [ai-memory `v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0), and I got to delete nearly 58 MB of hand-built artifacts from my homelab repository.

This is the story of [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) and [PR #3116](https://github.com/akitaonrails/ai-memory/pull/3116), the reviews that made them better, and the funny twist where the memory server itself ended up documenting the bugs I hit while contributing to it.

## Where this came from

My [homelab phone](projects-homelab-motog8power.html) — the rooted Moto G8 Power I moved to in [From DragonBoard to Moto G8 Power](posts-homelab-from-dragonboard-to-motog8power.html) — already hosts AdGuard Home, Caddy, [telegram-mcp](posts-telegram-mcp-private-webhook-callbacks.html), [waxum](posts-bots-talking-to-bots.html), [phone-status](projects-phone-status.html) ([update checker](posts-phone-status-update-checker.html)), and [process-compose-webui](projects-process-compose-webui.html) ([post](posts-process-compose-webui.html)).

Once I started running coding agents across multiple repositories and harnesses — OpenCode, Antigravity (`agy`), and PicoClaw — every new session still woke up with amnesia. [ai-memory](https://aimemory.sh/) ([akitaonrails/ai-memory](https://github.com/akitaonrails/ai-memory)), built by Fabio Akita in Rust, solves that cleanly: it captures session observations, consolidates them into a searchable Markdown wiki backed by SQLite FTS5 and local vector embeddings (`all-MiniLM-L6-v2` running in pure Rust via Candle — no GPU, no ONNX runtime), and serves everything over HTTP MCP and a read-only `/web` browser.

Putting it on the phone meant one always-on memory server (`http://memory.home.arpa/mcp`, loopback `127.0.0.1:49374` behind Caddy, supervised by `process-compose`) shared by my laptop and the phone's own agents, wired up from [ai-utils](projects-ai-utils.html) ([checklists post](posts-ai-utils-engineering-checklists.html)). All I had to do was drop the `linux-aarch64` release binary onto the phone and start it.

Or so I thought.

## Act I: The ABI wall and PR #3009

On paper, the CPU matched: `arm64-v8a`, `aarch64`, Linux kernel `4.14`. On the device, running the official `linux-aarch64` binary produced one of Linux's most misleading error messages:

```bash
$ ./ai-memory-linux-aarch64 --version
bash: ./ai-memory-linux-aarch64: No such file or directory
exit code: 1
$ ./ai-memory-android-aarch64 --version
ai-memory 3.7.5
exit code: 0
```

The file was obviously there. What did not exist was the ELF dynamic interpreter written into its header: `/lib/ld-linux-aarch64.so.1` (glibc). Android runs bionic (`/system/bin/linker64`), so the kernel refuses to exec the binary before `main()` ever gets a chance to run.

The fix on my laptop was straightforward: point Cargo at the Android NDK's `aarch64-linux-android30-clang` linker and cross-compile `-p ai-memory-cli --target aarch64-linux-android`. It built cleanly, booted on the Moto G8 Power, and settled at around 143 MB RSS with the local 384-dimensional MiniLM embedder loaded.

For a couple of days I tracked a git submodule, a 57-line cross-compilation script, and the 57.8 MB compiled binary in [setup-motog8power](projects-homelab-motog8power.html) ([`59af7e1`](https://github.com/rodvieirasilva/setup-motog8power/commit/59af7e1aad2d775e78cb964499e2dda2fe11951b)). That works once, and turns into a chore on every release. Since GitHub's `ubuntu-latest` runners already ship the Android NDK, I tested a release workflow in my fork first and opened [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) against `release/3.8`.

### The review that caught a 22-minute race

Fabio merged [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) in [`723c928`](https://github.com/akitaonrails/ai-memory/commit/723c928f02a495adf6f61126140e5df2805f557b) with a maintainer commit on top that taught me something genuinely useful about multi-platform release pipelines.

I had put the Android build in a separate `.github/workflows/release-android.yml` file that waited briefly and retried attaching its tarball to the GitHub Release created by `release.yml`. His review laid out why that would have failed in production:

> The separate workflow had a race. It finished in about 10-13 minutes and retried the upload for 2 more, but `release.yml` creates the GitHub release only after the macOS and Windows jobs finish, about 22 minutes after the tag for v3.7.5. On a real tag, the upload would have failed. It also built on tags that fail version validation, ran on every PR that touched it, gave a build job `contents: write`, and was missing from `.github/workflows/actions.lock`, so `packaging::github_actions_are_pinned_to_full_commits` would fail.

Moving the exact same NDK build steps into an `android` job inside `release.yml` (after `validate-version`, with no write permission, uploading an `ai-memory-android-aarch64` artifact that the final `github-release` job automatically gathers) eliminated all four problems at once.

### The bonus TLS test on real hardware

At the end of that merge comment, Fabio asked if I could test two HTTPS paths on the real phone: an LLM provider call and `ai-memory mcp-bridge` talking to an `https://` server, suspecting that `rustls-platform-verifier` would expect JNI initialization that a Termux process does not have.

I ran both on the Moto G8 Power and reported back on [#3009](https://github.com/akitaonrails/ai-memory/pull/3009):

- **LLM provider call over HTTPS:** worked (`llm-test --server` returned `ok: true` in `2609 ms`). That path uses `reqwest` + `rustls` with native roots, reading Android's CA store as plain files — no JVM required.
- **`ai-memory mcp-bridge` over `https://`:** panicked right where he predicted: `rustls-platform-verifier-0.7.1/src/android.rs:90: Expect rustls-platform-verifier to be initialized`. DNS resolved and Termux `curl` verified the exact same certificate (`verify=0`); the bridge simply crashed looking for a `JavaVM` + Android `Context`.

Nothing beats testing on real hardware — that single two-minute check turned a hunch into an exact file, line number, and root cause.

## Act II: Backfilling 3,394 observations and hitting the temperature wall

With `ai-memory` alive on the phone, I ran `ai-memory backfill` across my existing OpenCode, Antigravity, and Orca session stores — pulling history from [Many Equations](projects-manyequations.html), [mymessages](projects-mymessages.html), [phonecam](projects-phonecam.html), [phone-status](projects-phone-status.html), [SoundThis](projects-soundthis.html), [UBack](projects-uback.html), [process-compose-webui](projects-process-compose-webui.html), and this blog. Watching the phone's SQLite store grow was immediately gratifying:

| Checkpoint | Wiki Pages | Sessions | Observations | Storage |
| --- | --- | --- | --- | --- |
| Before backfill | 6 (8 versions) | 7 | 308 | 1.8 MiB |
| After first sweep | 41 (44 versions) | 41 | 2,950 | 6.8 MiB |
| After consolidation | 43 (49 versions) | 41 | 2,950 | 7.0 MiB |
| After repo bootstraps | 71 (82 versions) | 48 | 3,394 | 8.1 MiB |

Then I wired the optional LLM consolidator and bootstrapper to SubQ, an OpenAI-compatible provider, restarted the server, and hit wall number two:

```
Unsupported value: 'temperature' must be 1.
```

`ai-memory`'s workloads intentionally choose low sampling temperatures — `0.2` for consolidation and bootstrap, `0.1` for the auto-improvement loop — because deterministic structured output is usually what you want. The problem is that a growing set of OpenAI-compatible endpoints and reasoning models reject any temperature other than their default (`1.0`), the same family of failure tracked in [#851](https://github.com/akitaonrails/ai-memory/issues/851).

### One decorator instead of scattered flags (PR #3116)

Rather than sprinkling special cases through every workload, I added a single operator-level setting in [PR #3116](https://github.com/akitaonrails/ai-memory/pull/3116) ([`dabfa5d`](https://github.com/akitaonrails/ai-memory/commit/dabfa5daab83ab75cbd0ad28a27d54a635dc03fc)): `llm_temperature` in `config.toml` (or `AI_MEMORY_LLM_TEMPERATURE` in the environment). When unset, every workload keeps its default (`0.2` / `0.1`). When set, the server validates the range `0.0..=2.0` at startup (failing closed on bad values) and wraps the built `Arc<dyn LlmProvider>` in a `TemperatureOverride` decorator (`crates/ai-memory-llm/src/temperature.rs`):

```rust
pub struct TemperatureOverride {
    inner: Arc<dyn LlmProvider>,
    temperature: f32,
}

impl TemperatureOverride {
    fn apply(&self, mut request: ChatRequest) -> ChatRequest {
        request.temperature = Some(self.temperature);
        request
    }
}
```

Wrapping at the provider boundary had a subtle architectural bonus that Fabio called out when approving and merging [#3116](https://github.com/akitaonrails/ai-memory/pull/3116) ([`170733e`](https://github.com/akitaonrails/ai-memory/commit/170733e1018e0fbcbea47fab52834107a5743dc3), with docs follow-up [`c90f289`](https://github.com/akitaonrails/ai-memory/commit/c90f2896e34b644f3c3ed24bedf75a38a9038977)):

> The decorator covers every `LlmProvider` method, the range check fails closed, and the Anthropic, Bedrock and Copilot rules that drop `temperature` for models that reject it run after the override, so those models keep getting no temperature.

Because `TemperatureOverride` sits outside the provider implementation, models like Claude 4.7+ that must receive *no* temperature field still have it stripped downstream before the request hits the wire.

## The meta twist: ai-memory remembered its own PR's CI failures

Getting PR #3116 green in my fork before opening it upstream tripped three repo-level guardrails — and honestly, every single one made me respect the codebase more:

| CI failure | What triggered it | Fix |
| --- | --- | --- |
| `error[E0063]` in `evals/src/ab.rs` & `qa.rs` | Adding `temperature: Option<f32>` to `ProviderConfig` broke struct literals in the `evals/` crate (and on my first rushed fix I dropped the field outside the closing brace!) | Updated every `ProviderConfig` literal across the full workspace |
| `every_cli_diagnostic_has_a_catalog_entry` | The new startup range error in `config.rs` was not translated yet | Added the diagnostic entry to `en`, `pt-BR`, and `es-AR` `diagnostics.ftl` catalogs |
| `github_actions_are_pinned_to_full_commits` | Workflow action pins drifted from `.github/workflows/actions.lock` | Kept pins as full 40-char SHAs synced with `actions.lock` |

Here is the part that made me laugh out loud while writing this post. Because my coding agent was already connected to the Moto G8 Power's `ai-memory` server during those sessions, `ai-memory`'s own auto-improvement loop watched those three CI failures happen and automatically synthesized durable wiki pages for them (`gotchas/ai-memory-provider-config-literal.md`, `gotchas/ai-memory-locale-catalog.md`, `gotchas/ai-memory-actions-pin-lock.md`), plus a project rule (`_rules/agy-ai-memory-mcp.md`) noting why Antigravity should always talk to `ai-memory` over remote HTTP MCP rather than shelling out to a missing local binary.

When I sat down to write this post and queried the phone's memory server, the exact commits, error messages, and session numbers were waiting right there.

## How the whole setup looks after v3.8.0

```mermaid
flowchart LR
    Agents["OpenCode / agy / PicoClaw"] -->|"HTTP MCP"| Caddy["Caddy :80"]
    Caddy --> AM["ai-memory :49374"]
    AM --> DB["SQLite + MiniLM"]
    AM -->|"llm_temperature=1.0"| LLM["LLM API"]
    GH["GitHub v3.8.0"] -.->|"ua + SHA-256"| AM
```

On December 22, 2026, **[ai-memory `v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0)** went out — 51 additions, 4 changes, and 58 fixes, summarized on the official [ai-memory `v3.8.0` changelog](https://aimemory.sh/download/#changelog). Seeing the Android arm64 build for Termux right there on the release page card alongside `llm_temperature` in the full changelog was a great feeling.

And the best commit of the whole week was a deletion commit. In [setup-motog8power](projects-homelab-motog8power.html) [`396f326`](https://github.com/rodvieirasilva/setup-motog8power/commit/396f326fe166e3a6756a07d2dd7eec42a0a6499a), I removed `submodules/ai-memory`, deleted the 57.8 MB committed binary under `artifacts/ai-memory/`, and deleted the 57-line `build-ai-memory.sh` cross-compile script. Now the phone's `ua` updater pulls `ai-memory-android-aarch64.tar.gz` and its `.sha256` directly from GitHub Releases, verifies the checksum, swaps the binary, and restarts `ai-memory` under `process-compose`. On the workstation and PicoClaw side, [ai-utils](projects-ai-utils.html) [`8d80ae7`](https://github.com/rodvieirasilva/ai-utils/commit/8d80ae721e1f9d175f40a91727a6ada8eada9004) wires the remote MCP endpoint, hooks, and skills in one command.

## What I learned

- **Matching CPU architecture is only half the ABI.** An `aarch64` glibc binary and an `aarch64` bionic binary look identical in `file` until the kernel hunts for `/lib/ld-linux-aarch64.so.1` and fails with `No such file or directory`.
- **Separate release workflows hide timing races.** Testing in a fork passes when you dispatch against an existing release; folding the Android job into `release.yml` eliminated a 10-minute vs. 22-minute race and dropped unnecessary `contents: write` permissions.
- **Decorators beat scattered flags.** One `TemperatureOverride` wrapper covered every `LlmProvider` method without touching a single workload, while letting downstream provider-specific drop rules keep working.
- **Strict repo tests are a gift to outside contributors.** Automated checks for `diagnostics.ftl` locales and `actions.lock` commit pins turn tribal knowledge into fast, actionable CI errors.
- **The best payoff of upstreaming is deleting your own build scripts.** Replacing a submodule and a 58 MB binary with a checksum-verified official release download pays back on every future `ua` run.

## What's next

Two clean follow-ups came directly out of [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009): teaching `install.sh` and `ai-memory upgrade` to recognize Termux/Android automatically, and making `ai-memory mcp-bridge` use Android-safe native roots over HTTPS instead of panicking in `rustls-platform-verifier` without a JVM. On the phone itself, I also want to try the new `v3.8.0` features from the [changelog](https://aimemory.sh/download/#changelog) — especially `[recall] extra_scopes` for cross-repo shared knowledge and server-side Mermaid diagrams in `/web`.

Both merged PRs are now listed under Open-Source Contributions on my [resume](resume.html). The homelab server lives in [HomeLab: Moto G8 Power](projects-homelab-motog8power.html), the agent setup in [ai-utils](projects-ai-utils.html), and the earlier chapters of this phone's journey are [telegram-mcp private webhook callbacks](posts-telegram-mcp-private-webhook-callbacks.html), [Compile, Connect, Converse: waxum on My Phone Homelab](posts-bots-talking-to-bots.html), and [process-compose-webui](posts-process-compose-webui.html).
