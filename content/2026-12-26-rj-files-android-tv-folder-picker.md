---
language: en
stream: posts
title: "Android TV Has No File Picker — How a Failed Update Forced Me to Harden My Own"
slug: rj-files-android-tv-folder-picker
date: 2026-12-26
extra:
  image: static/projects/rj-files.png
  mermaid: true
tags: android-tv, java, saf, mibox4, homelab, testing, tiviate
description: A Christmas-night Tiviate update on my Mi Box 4 broke APK signatures, unmounted my adopted USB drive, and trapped me inside my own folder picker - so I ran a two-pass adversarial code review and turned a 200-line hack into RJ Files.
---

On Christmas night, I hit **Update** in [Tiviate](https://github.com/Amitk2108/tiviate) on my [Mi Box 4](projects-setup-mibox4.html) to grab [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) — the release that had just merged my own local MCP server ([PR #204](https://github.com/Amitk2108/tiviate/pull/204)) — and watched three things break in twenty seconds.

Android rejected the APK over a signature mismatch. My adopted SanDisk USB drive suffered a `BAD_REMOVAL` that wiped `/storage/emulated/0` off the map. And when I tried to back up my config before reinstalling, my own custom folder picker trapped me on a blank screen with no way to confirm a folder using the TV remote.

That night turned a quick hack into [RJ Files](projects-rj-files.html) ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)).

## Where this came from

A week earlier, I had finished tuning our living-room Xiaomi Mi Box 4 in [setup-mibox4](projects-setup-mibox4.html) ([Mi Box 4 debloat and tuning post](posts-mibox4-debloat-tuning-rj-launcher.html)): rootless ADB debloating, performance tweaks, and a custom TV launcher. At the same time, I was contributing upstream to [Tiviate](https://github.com/Amitk2108/tiviate) (listed on [my resume](resume.html)) — first subtitle sync delay controls ([PR #207](https://github.com/Amitk2108/tiviate/pull/207)), then an optional local MCP and Skill/REST server ([PR #204](https://github.com/Amitk2108/tiviate/pull/204)) so my AI agents could inspect channels over Wi-Fi. Because I had tested those PRs directly on the TV, the box was still running my local `0.9.7` debug build.

Android storage discipline was already fresh in my mind from building [UBack](projects-uback.html) ([UBack post](posts-uback-android-backup.html)) and applying the checklists in [ai-utils](projects-ai-utils.html) ([engineering checklists post](posts-ai-utils-engineering-checklists.html)). I just hadn't applied any of it to the tiny picker I had cobbled together for the Mi Box.

## Why the Mi Box 4 has no folder picker

On stock Android TV 9, Xiaomi completely omits AOSP's `com.android.documentsui`. In its place sits `com.android.tv.frameworkpackagestubs/.Stubs$DocumentsStub`, a stub whose entire job is to catch `OPEN_DOCUMENT`, `OPEN_DOCUMENT_TREE`, and `CREATE_DOCUMENT` and refuse them so apps don't crash with `ActivityNotFoundException`.

To work around that stub a week earlier, I wrote a ~200-line `app.rjfiles` helper: one `DocumentsProvider` and one `PickActivity`. It passed one happy-path test over ADB, so I forgot about it — until Christmas night collected interest on every shortcut.

## Unpacking the three failures

### 1. The Tiviate signature clash — and a `run-as` rescue

PackageManager shut down the in-place update immediately:

```text
Package app.tiviate signatures do not match previously installed version
```

My local `0.9.7` build was signed with `Android Debug`, while official [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) used upstream's release key. Switching meant uninstalling `0.9.7` first. Because it was debuggable, `adb shell run-as app.tiviate` saved the day: I extracted the SQLite database (2 playlists and 22 history items) plus all 152 DataStore protobuf settings, built a genuine Tiviate Format 1 JSON backup, verified it, and then installed official signed [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) cleanly.

### 2. The TV remote focus trap (and a missing permission)

Next, I opened my own picker to point Tiviate [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) at a backup folder — and got stuck on the spot:

- **`SELECT THIS FOLDER` had a static background with zero focus ring** and lived *below* the `ListView`, invisible and awkward to reach.
- **`refresh()` unconditionally called `list.requestFocus()`.** Entering an empty folder threw focus into an empty list where the D-pad went nowhere.
- **`WRITE_EXTERNAL_STORAGE` wasn't even declared in `AndroidManifest.xml`.** Even if I had reached the button, SAF sync writes through `FileBroker` would have failed immediately with `EACCES`.

Sitting on the couch with the remote in one hand and my laptop in the other, I had to laugh: I had built a TV picker that couldn't pick a folder with a remote and couldn't write to it either.

### 3. The no-SanDisk dead end

While poking at storage over ADB, the adopted SanDisk USB drive suffered a `BAD_REMOVAL`. On Android TV with adopted storage, dropping that drive leaves `/storage/emulated/0` completely unmounted — instantly bricking any picker that only checks `Environment.getExternalStorageDirectory()`.

The fix had to live in `FileBroker` itself: an **always-available `local:` root** backed by internal `filesDir/Storage` (seeded with `Downloads/` and `Tiviate/` on first run). Because `FileBroker` serves `local:` through the exact same `DocumentsProvider` contract as `primary:` and portable USB sticks, persisted `content://app.rjfiles/tree/local:...` URIs work whether USB/SD is attached or not.

```mermaid
flowchart LR
  APP["Tiviate / TV Apps"] -->|"OPEN_DOCUMENT_TREE"| RJ["RJ Files<br/>PickActivity + FileBroker"]
  RJ --> PRI["primary:<br/>Emulated storage"]
  RJ --> USB["UUID:<br/>Portable USB"]
  RJ --> LOC["local:<br/>Internal fallback"]
```

## Rebuilding for a living-room D-pad

With `local:` in place, I redesigned `PickActivity` around real D-pad navigation:

- **Top action bar above the list:** `✓ SELECT THIS FOLDER` (`✓ SAVE HERE` in create mode), `↑ UP`, `+ NEW FOLDER`, `STORAGE`, `↻ REFRESH`, and `CANCEL` sit at the top with high-contrast focus rings.
- **Smart auto-focus:** Opening an empty or leaf folder moves focus straight to `✓ SELECT THIS FOLDER` for a one-click **OK** confirmation.
- **Instant remote shortcuts:** **RIGHT** / **MENU** jumps from any row directly to the primary button; **LEFT** / **BACK** walks up one folder or back to the drive chooser.

![D-pad folder selection in RJ Files](static/posts/rj-files-android-tv-folder-picker/select-folder.gif)
*D-pad browsing in `OPEN_DOCUMENT_TREE` mode: opening a leaf folder auto-focuses `✓ SELECT THIS FOLDER` for single-press confirmation.*

![Creating a new folder and auto-focusing SELECT THIS FOLDER](static/posts/rj-files-android-tv-folder-picker/new-folder.gif)
*Creating a folder via `+ NEW FOLDER`: pressing **CREATE** opens the directory, dismisses the TV keyboard, and focuses `✓ SELECT THIS FOLDER`.*

![Automatic internal fallback when no USB or SD drive is mounted](static/posts/rj-files-android-tv-folder-picker/no-usb-fallback.gif)
*When USB/SD is unplugged or unmounted, RJ Files automatically exposes `Mi Box Internal (No USB/SD)` (`local:`) with `Downloads/` and `Tiviate/` ready to use.*

Even the GIFs are homelab-friendly: `scripts/generate-gifs.sh` renders each `960×540` frame deterministically using headless Chromium (`scripts/gif-renderer.html`) and encodes the loops with `ffmpeg` (`palettegen` + `paletteuse`), regenerating all three via `mise run gifs` without touching the living-room TV.

## The adversarial two-pass code review

At that point the picker worked, but `app.rjfiles` sits in the critical path as the box's system `DocumentsProvider`. Bringing the [UBack](projects-uback.html) and [ai-utils](projects-ai-utils.html) mindset to it, I ran a **two-pass adversarial code review** — Pass 1 on SAF contracts, security, symlinks, and filesystem semantics (`FileBroker` + `StoragePaths`), and Pass 2 on Activity lifecycle, ANRs, and TV UX (`PickActivity`).

Every single finding was real, nasty, and fixed in [`f2389a0`](https://github.com/rodvieirasilva/rj-files/commit/f2389a0a59777862b82cc93c9d843e0ae73b10aa) ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)):

| Finding | Failure mode | Fix in [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) |
| :--- | :--- | :--- |
| **Symlink deletion trap** | `File.isDirectory()` follows symlinks — recursive delete could wipe directories outside the root, hit `StackOverflowError` on cycles, or fail on dangling symlinks. | `Os.lstat()` + `S_ISLNK` via `isSymlink()` / `existsNoFollow()` so `deleteRecursive()` unlinks symlinks without traversing them. |
| **Android 9 `renameDocument()` grant bug** | Calling `revokeDocumentPermission()` inside `renameDocument()` wiped the caller's grant *before* Android's `DocumentsProvider.call()` migrated it — and a non-null no-op ID revoked every app's grant on the unchanged file. | Return `null` on no-op renames and let the framework migrate URI grants cleanly. |
| **FAT32 / `sdcardfs` case-only rename** | Renaming `foo.txt` → `Foo.txt` made `dst.exists()` return `true` case-insensitively and fail. | `Os.lstat()` (`st_dev` + `st_ino`) same-inode check triggers a two-step `.rjtmp.<uuid>` sibling rename with rollback. |
| **Atomic `createDocument()` & `MUTATION_LOCK`** | Concurrent or colliding creates could silently clobber files or hit file/dir TOCTOU races. | `createUniqueEntry()` uses atomic `createNewFile()` / `mkdir()` under `MUTATION_LOCK` and disambiguates (`base (1).ext`) within the 255-byte UTF-8 limit. |
| **Main-thread I/O & `TimSort` crash** | Scanning slow USB drives on the UI thread caused ANRs, and sorting mutable `File` metadata violates `TimSort`'s contract. | Single-threaded `ExecutorService` + monotonic `AtomicLong` generation token + one-shot `snapshotAndSort()`. |
| **Hot-plug, process death & TV IME** | Unplugging USB left stale lists; process death lost path; create overwrote silently; TV keyboard stayed over buttons. | Live `BroadcastReceiver` for USB `ACTION_MEDIA_*`, `onSaveInstanceState`, overwrite confirmation dialog, and `InputMethodManager` dismissal. |

Android Lint (`lintDebug`) added one more catch: `List.sort()` requires API 24 on a `minSdk 23` app, so switching to `Collections.sort()` prevented a Marshmallow `NoSuchMethodError`.

Here is the core of `StoragePaths.deleteRecursive()` after Pass 1:

```java
static boolean deleteRecursive(File target, SymlinkCheck symlinkCheck) {
    if (target == null) return false;
    boolean exists = symlinkCheck != null ? symlinkCheck.existsNoFollow(target) : target.exists();
    if (!exists) return false;
    if (symlinkCheck != null && symlinkCheck.isSymlink(target)) {
        return target.delete();
    }
    if (target.isDirectory()) {
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                if (!deleteRecursive(child, symlinkCheck)) return false;
            }
        }
    }
    return target.delete();
}
```

Isolating path resolution, traversal guards, symlink-safe delete, case-only rename, and collision disambiguation into pure-Java `StoragePaths` also unlocked **13 fast JUnit 4 unit tests** (`StoragePathsTest`) running against real temp directories and POSIX symlinks on the JVM in under a second.

## Graduating out of a git submodule

The prototype originally lived inside [setup-mibox4](projects-setup-mibox4.html) and briefly as a git submodule. Now [RJ Files](https://github.com/rodvieirasilva/rj-files) is a standalone repo publishing a signed `rj-files.apk` and `SHA256SUMS.txt` on every tag ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)), and in [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8) [setup-mibox4](projects-setup-mibox4.html) replaced the submodule with `scripts/setup/rj-files.sh` (`mise run rj-files`) — downloading, verifying SHA-256, installing via `adb install -r`, and granting storage permissions automatically. Signing with a fixed debug keystore means future upgrades install in place without breaking persisted SAF grants.

## What I learned

- **A "tiny helper" becomes critical infrastructure the moment it registers as a `DocumentsProvider`.** Symlinks, FAT32 case folding, grant migration, and USB hot-plug aren't optional extras.
- **TV UX is a focus-graph problem.** A button below a `ListView` with `refresh()` stealing focus back into an empty list is dead on arrival with a D-pad.
- **Adopted storage can vanish mid-session.** An always-available `local:` fallback guarantees backups never hit a dead end.
- **Two adversarial review passes beat ten happy-path manual clicks.** Pure-Java separation (`StoragePaths`) plus JUnit 4 and Android Lint turned guesswork into proof.

## What's next

Tiviate [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) now runs cleanly on the Mi Box 4, backed up through RJ Files [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) and controllable over Wi-Fi via MCP. Next up is expanding hardware testing as more SAF apps land on the box — and never shipping a 200-line system provider without an adversarial review first.

## Related Pages

- Project page: [RJ Files](projects-rj-files.html) ([GitHub](https://github.com/rodvieirasilva/rj-files) · [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0))
- Mi Box 4 automation: [setup-mibox4](projects-setup-mibox4.html) · [Mi Box 4 debloat & tuning post](posts-mibox4-debloat-tuning-rj-launcher.html)
- Storage reliability & checklists: [UBack](projects-uback.html) ([post](posts-uback-android-backup.html)) · [ai-utils](projects-ai-utils.html) ([post](posts-ai-utils-engineering-checklists.html))
- Tiviate PRs & background: [My resume](resume.html) · [About](about.html)
