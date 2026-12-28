# WASTED-TIME.md — what did not work, and what fixed it

Failures that cost time while building and running these skills: reviewer CLIs, install
and host behaviour. Read this before debugging anything here that should work.
Progress is in STATUS.md.

## The short version

1. An empty or silent reviewer run is not proof of a wedge: check that the process exited,
   the permission mode and the retry log before killing or re-running it (1.1, 1.2).

## 1. Reviewer CLIs

### 1.1 Grok prints nothing for many minutes and looks wedged [backfilled skills/council-review/SKILL.md, 2026-12-28]
- **Symptom:** no output on stdout during a long review.
- **Cause:** plain output prints nothing while the model reasons, and the CLI restarts a
  broken response stream by itself. Earlier "wedges" were runs killed during a silence or
  a retry.
- **Fix:** run it in the background, wait for process exit with a 45-minute wall cap, and
  treat `retry_state` lines in the session's `updates.jsonl` as still working
  (`skills/council-review/SKILL.md`).

### 1.2 Grok exits 0 with empty output [backfilled skills/council-review/SKILL.md, 2026-09-12]
- **Symptom:** the headless run ends successfully and there is no review.
- **Cause:** a tool permission prompt nobody could answer cancelled the whole turn.
- **Fix:** pass `--permission-mode dontAsk`.
- **Why it is dangerous:** exit 0 looks like a finished run.

### 1.3 Grok ends with "max turns reached" on a large prompt [backfilled skills/council-review/SKILL.md, 2026-08-13]
- **Symptom:** every turn is used up and no review comes back.
- **Cause:** the CLI offloads a large `--prompt-file` to a file the model has to read, and
  the read tools were denied.
- **Fix:** keep `read_file` and `list_dir` allowed.

### 1.4 `grok --sandbox strict` refuses to start [backfilled skills/council-review/SKILL.md, 2026-09-04]
- **Symptom:** "could not resolve runtime-socket deny path"; no request is sent.
- **Cause:** `/var/run/docker.sock` had been recreated as a symlink, which the strict
  profile's deny rule cannot resolve.
- **Fix:** use `--sandbox workspace`, with `--cwd` set to the temporary review folder.

### 1.5 Antigravity reviews only part of a long prompt and ends without a VERDICT [backfilled 002a40f and skills/council-review/SKILL.md, 2026-12-28]
- **Symptom:** a 169 KB prompt was only partly reviewed, with no VERDICT line.
- **Cause:** a single file read stops near 100 KB.
- **Fix:** tell it the size and line count and to read the file in consecutive chunks up to
  the end marker.

## 2. Install and hosts

### 2.1 `with claude` names a reviewer that does not exist after installing [backfilled 4f2e3d6 and cbd7c27, 2026-09-20]
- **Symptom:** the Claude reviewer is unavailable on any machine but the author's.
- **Cause:** the agent definition was not in the repo (`4f2e3d6`); after it was added,
  `install.sh` still did not install it, so the clone path stayed broken.
- **Fix:** ship `agents/blind-reviewer.md` and have `install.sh` link it (`cbd7c27`). Test
  an install in a throwaway HOME.

### 2.2 `/audit` is refused in Codex CLI [backfilled 002a40f, 2026-12-28]
- **Symptom:** the slash command is not accepted.
- **Cause:** Codex CLI has no custom slash commands.
- **Fix:** type `$audit` (likewise `$wawa`, `$council-review`, `$init-repo-docs`).

## Adding an entry
- Only add what actually cost time, and write it the same day,
  while the symptom is still exact.
- The heading is the symptom, never the cause: the next reader
  knows only what they see.
- The fix is concrete enough to paste. A silent failure that
  looks like success gets a **Why it is dangerous:** line.
- File it under its area (open a new area if none fits), not at
  the bottom of the file.
- When a lesson repeats, promote it to "The short version". When
  it becomes a rule for working in this repo, keep the entry.
- Tags: `[verified yyyy-mm-dd]` = seen live that day;
  `[backfilled <sha or file>, yyyy-mm-dd]` = reconstructed from
  that evidence, dated by the event.
