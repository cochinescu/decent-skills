---
name: audit
description: Audit the latest changes, commits and pushes of this repo with three reviewers and a check of every major and medium finding; saved to a file as major / medium / minor.
disable-model-invocation: true
---

User-invoked. Run only when the user asked for this skill.
Scope: $ARGUMENTS

On a host that does not fill in that line, the scope is whatever the user wrote next to
the skill name. Nothing written: the default below.

Audit what recently changed in this repo and save the findings to one file.
Read-only except for that report file. Keep it short and focused: no test suites,
no builds, no review of the whole codebase, no planning documents, no agents beyond what
step 2 says. Nothing in the range is dropped for size: a large range is split and covered.

## 1. Scope (you, a handful of git commands)

Work from the repo root (`git rev-parse --show-toplevel`; not a git repo: say so and stop).

- State: `git status --short`, current branch, its upstream, commits not pushed
  (`git rev-list --count @{u}..HEAD`) and commits behind. No `git fetch`: use the refs as they are.
  No upstream: say so, skip the commands that need `@{u}`, and report the push state as
  unknown (a branch can be pushed without tracking one). In every command, a repo path
  goes in quotes.
- Tip. Take `git rev-parse HEAD` once, now. That full sha is `<tip>` for the whole run:
  every command below and every command handed to a reviewer names it, not the word HEAD,
  and it is what the report records. A commit made while the audit runs waits for the next one.
- Range. Ranges are written as git writes them, `<base>..<tip>`: `<base>` is not part of
  it, `<tip>` is. A range that begins with the repo's first commit is written `root..<tip>`
  in the report. `root` is not a git name: for such a range every `git diff` command
  compares `$(git hash-object -t tree /dev/null)` with `<tip>`, and every `git log`
  command takes `<tip>` alone.
  - Scope empty, or only words of context: the **checkpoint run**. Take the newest report
    in `audits/` whose `Audited up to:` line holds a commit that is an ancestor of `<tip>`
    (newest by the date and time in its first line, not by file name). A report from
    another branch, or from before a rebase, does not qualify and is passed over.
    - Found: go through the range entries under its `## Not audited` heading one by one,
      oldest first. An entry whose end commit is still an ancestor of `<tip>` is audited.
      One that is not (its commits were rewritten away) is copied into the new report as
      a `note`: "range lost in a history rewrite: <the entry as written>". Then audit
      `<that report's commit>..<tip>`. A hole is closed before anything newer counts as
      covered. (A report written by an older version of this skill may name the
      skipped commits on its `Not audited:` or `Left out:` header line instead: that
      is an open range all the same.)
    - None found (the first audit on this history): the last 7 days on the current
      branch, or the last 10 commits if those 7 days are empty. Older history is left
      alone on purpose, and the report says so in a `note` entry: "nothing before <base>
      was ever audited". If reports exist but none qualifies, say that too.
  - Scope given as a number (`20` = the last 20 commits), a range (`abc123..def456`), a
    period (`since monday`) or a path: an **extra look**. Audit exactly that. A path
    alone means the range a checkpoint run would take, limited to that path. An extra
    look does not move the checkpoint (step 3), so the next checkpoint run still covers
    everything this one did not. Words of context go along as notes in both kinds.
- Uncommitted work (staged, unstaged, and untracked files that are not ignored) is in
  scope in a checkpoint run and in an extra look by number or period. A path scope takes
  only what lies under the path. A range that does not end at `<tip>` leaves it out. This
  skill's own reports (`audits/*-audit-*.md`) are never part of the scope, the size or
  the clean-tree test.
- Files to review: every path that any commit of a range touched, merges and both names
  of a rename included (`git log -m --no-renames --name-only --format= <base>..<tip>`
  together with `git diff --no-renames --name-only <base>..<tip>`, sorted, each once),
  plus the staged, unstaged and untracked ones. Not only the files of the net diff: a file
  added by one commit and removed by a later one has no net change and still needs a
  reviewer.
- Size, measured on the net change of each range and not on the sum of its commits
  (`git diff --numstat <base>..<tip>`, plus `git diff --cached --numstat`,
  `git diff --numstat` and the untracked files; a file with no net change counts as
  zero). Leave out of the count and out of the review what nobody reads line by line:
  lockfiles, generated or minified output, snapshots and recorded fixtures, vendored
  code, binaries (numstat prints `-` for those). Name what was left out, by kind, on the
  report's `Left out:` line. Left out of reading is not left out of sight: their names
  stay in the commit list, where the safety reviewer still sees a secrets file or a
  binary that should not be there.
- Chunks. Up to about 3,000 changed lines is one pass. Above that, split the files to
  review by area (top-level folder or package; files that change together stay together)
  into chunks of at most about 3,000 lines. Every file to review is in exactly one chunk,
  the zero-line ones too: before starting, check that no path of the net diff is missing
  from both the chunks and `Left out:`. One file above that size is a chunk by itself: never cut in
  two, never dropped. Every chunk gets the full review of step 2.
  - Up to 4 chunks: go on.
  - More than 4: stop and ask before starting: "<n> chunks, about <a> agents. `go` for
    all of it, `newest` for the newest commits that fit one pass, or give a path or a
    range." (`<a>` is 6 per chunk on path A of step 2, 3 per chunk on path B; on path C
    leave the agents out of the sentence.) With `newest`, keep the end of this run's range where it is and audit its newest part: the
    newest commits whose net change fits one pass, always at least the last commit of
    the range (in chunks if that alone is larger), and the uncommitted work only if it
    was in scope. Everything older in this run's ranges goes under the report's
    `## Not audited` heading; in a checkpoint run the next one starts there. A path or a range given as the answer makes this run an extra look.
- What the reviewers are given, as exact commands in the scope text of step 2. The net
  diff of each range (`git diff <base>..<tip>`, with `-- <paths>` when the range is
  limited to paths). Staged and unstaged work as two commands (`git diff --cached`,
  `git diff`): one combined diff hides what was staged and then changed again. The
  untracked file paths. And the commit list, because a net diff cannot show what one
  commit added and a later one removed, or a commit that is broken on its own: the safety
  and completeness reviewers read single commits where it matters
  (`git log --stat <base>..<tip>`, then `git show <sha>`). Also the kinds of files
  left out of the count, so nobody spends the pass on a lockfile. With chunks, each
  reviewer limits these commands to its own paths (`-- <paths>`; where a command already
  names paths, only those that are also its own). Size decides the chunks; it never
  limits what may be read.
- Pushes: which commits of the range are on the upstream and which are not;
  `git reflog show @{u} --date=iso -10` for when they went out. If the remote is GitHub
  and `gh` works: `gh run list --branch <branch> --limit 5`, once, without waiting for a run.
- Nothing in the range, no open entry to audit and a clean tree (those reports aside): say "nothing to audit since <commit>" and stop. No file.

## 2. Review (three reviewers, then a check)

Three reviewers, one lens each, then every major and medium finding is checked by someone
who did not report it. Use the first of A, B, C that your host has, and only that one.

### A. Claude Code with the Workflow tool

Call the Workflow tool once with `scriptPath` = the absolute path of `audit.js` in this
skill's folder, next to this file (if the tool refuses the path, read that file and pass
it unchanged as `script`) and these `args`:

- `repo`: the absolute repo root.
- `scope`: plain text with the branch, the pushed / unpushed / uncommitted state, the commit
  list (sha, date, subject) of every range and the exact commands from step 1, each with
  `git -C <repo>` in front.
- `notes`: optional, the words of context from Scope.
- `chunks`: leave out for one pass. With chunks from step 1: one entry
  `{name, paths: [...]}` per chunk.

The script runs the three reviewers and, for each, one checker that tries to refute its
major and medium findings: 6 agents per chunk. Wait for its notification. Do not poll, do
not review the diff yourself meanwhile, do not start other agents. Its result also has
`unread` (files or commits a reviewer says it did not read), `could_not_judge` (what a
reviewer could not decide, in its words) and `failed_reviewers` (lens and chunk of every
reviewer that did not finish): all three go into the report under `## Not audited`, as
step 3 says. Do not run it a second time for them.

### B. Any other host with subagents (Codex `spawn_agent`, Claude Code's Agent tool)

Spawn three agents, all at once, on your own model. Use the same three for both rounds and
never spawn a fourth (the one exception is named under round 2). With chunks from step 1: one chunk after another, three new agents
per chunk (an agent that has read one chunk is too full for the next), both rounds per
chunk, never more than three at work. Each gets the brief below with one lens:

- **correctness**: logic bugs and regressions: wrong conditions, broken callers of something
  that changed, errors not handled on a realistic path, races, data loss, cases the change
  newly gets wrong. Read the callers and callees of what changed, not only the diff.
- **safety**: security and data safety: secrets or credentials in the changes, auth or
  permission gaps, injection, unsafe deletes or overwrites, personal data exposed, risky
  dependency or config changes. Also hygiene: debug leftovers, accidental files (build
  output, local config, large binaries), anything committed or pushed that should not be.
  Also what the net diff cannot show: something one commit of the range added and a later
  one removed (a secret, a key, a private file) is still in history, and public once
  pushed. Go through the commit list (`git log --stat`) and open the commits that call
  for it (`git show <sha>`).
- **completeness**: does each commit do what its message says, all of it? Half-finished
  changes, a changed interface whose users were not updated, a missing migration or config,
  docs or STATUS/TODO/README the change made wrong, tests that now assert the wrong thing,
  TODOs the change introduced. Also the state of the work: uncommitted or unpushed changes
  at risk, a commit pushed in a broken intermediate state (read single commits with
  `git show <sha>`: the net diff does not show them).

Brief (fill in the angle brackets, send it whole):

```
You are one of three reviewers auditing the latest changes in the git repository at <repo root>.
Your lens: <lens name and its text>.

What to audit:
<branch; pushed / unpushed / uncommitted state; the commit list (sha, date, subject) of every
range; the exact commands from step 1: git diff <base>..<tip> per range, git diff --cached,
git diff, the untracked file paths>
<with chunks: "Your share is only these paths (other reviewers have the rest). Limit the diff
commands above to them (-- <paths>; where a command already names paths, only those that are also
yours); in the commit list, look only at commits that touch them:" and the paths>
<notes from the user, if any>

Rules:
- Read-only. Change nothing: no edits, no new files, no commit, no fetch, pull or push, no installs.
- Do not run test suites, builds or linters. Run one quick non-mutating command only when it is
  the cheapest way to settle one specific finding.
- Audit the changes, not the codebase: read surrounding code only as far as needed to judge a
  change. A problem older than the audited range is out of scope unless the change makes it worse.
- Report only what you can point to: file and line (and the commit when it matters), with the
  evidence. Paths relative to the repo root. Two or three sentences per field. No style
  preferences, no "might be a problem", no praise.
- Severity. major: breaks something people or production depend on, loses data, opens a security
  hole, leaks a secret, or a pushed commit that does not do what it says in a way that matters.
  medium: a real defect or risk with limited reach, or one that will bite later. minor: a small
  cleanup or inconsistency worth one line.
- At most 5 minor findings. Separately, up to 2 improvements: not defects, changes that would
  make this code clearly better for little effort.
- An empty list is a valid answer. Do not invent findings to fill it.
- A secret, key or password you find is named by kind, file, line and commit. Never copy its
  value into your answer.

Answer with a numbered list, one entry per finding:
severity | title | where (file:line, commit) | problem with the evidence | impact | fix
then "Improvements:" (title | where | suggestion), "Not read:" (the files or commits of your share
that you did not read; "nothing" if you read all of it) and "Could not judge:" (one or two
sentences on what you could not decide without running something; "nothing" if there is none).
Neither is a summary of what you did read.
Stay available afterwards: a second task follows.
```

**Round 1, find.** Wait for all three (Codex: `wait_agent`); no polling loop.

**Round 2, cross-check.** Send each agent one follow-up (Codex: `followup_task`, or
`send_input` where that is the tool; Claude Code: `SendMessage`) with the major and medium
findings of another agent: correctness checks safety's, safety checks completeness's,
completeness checks correctness's. An agent with nothing to check gets no follow-up. A host
that cannot follow up with a finished agent: three new agents instead, same pairing. The
follow-up:

```
Second task. Another reviewer reported the findings below on the same changes. Check each one
against the code and try to refute it: is the cited code really there, does the failure really
happen given the callers and guards around it, was it caused or made worse by the audited
changes, is the severity right? If the code does not show what the finding says, it is
refuted. If you could not open or run what you need to decide, say unclear. Same rules as
before. One line per finding:
number | confirmed, refuted or unclear | the severity you would give it | what you opened or ran, and what it showed
<the findings>
```

Wait, collect. No third round. An agent that returned nothing in round 1 is a reviewer
that did not finish: its lens and chunk go under `## Not audited` (step 3), and so does
every "Not read:" and "Could not judge:" answer other than "nothing".

### C. No subagents

Say so on the line after `Report:` in your reply (step 4), do the three lenses yourself one after another
(chunk by chunk when step 1 made chunks), and write "single agent" on the report's
`Left out:` line. Nothing was cross-checked, so
every major and medium finding is marked `Check: NOT CHECKED`. What you did not read
yourself goes under `## Not audited` like any reviewer's.

## 3. Report file

Write `audits/<yyyy-mm-dd>-audit-<host>.md` at the repo root (`date +%F`; `<host>` is
`claude`, `codex`, or your host's short name; if the name exists use `-2`, `-3`; never
overwrite an earlier audit). Rules for filling it:

- Confirmed major and medium findings go in with the checker's severity and
  `Check: checked: <its evidence>`. Refuted ones go to "Dropped after checking" with the reason.
  One with no verdict, or one the checker called unclear, stays in, marked `Check: NOT CHECKED`. Minor findings are not checked.
  (Path A returns this already done: keep each entry's `check` text as returned.)
- Merge duplicates (same place, same problem: one entry, the higher severity).
- A secret is named by kind, file, line and commit; its value is never written into the
  report.
- Add what step 1 itself showed (a failed CI run on a pushed commit, work that exists only
  on this machine). Add no other findings of your own. An empty section says "None."
- `Audited up to:` is the checkpoint the next checkpoint run starts after. Only a
  checkpoint run writes a commit there, and it is `<tip>`, the commit taken at the start of
  step 1, not whatever HEAD is when the file is written. An extra look writes
  `not moved (extra look)`, and a report without a commit on that line is never used as
  a starting point.
- The checkpoint is honest only together with `## Not audited`: whatever lies before the
  checkpoint and was not fully reviewed is listed there, one entry each, and the next
  checkpoint run audits those entries first. It gets:
  - the older part skipped on `newest`, as a range;
  - every chunk where a reviewer did not finish: its ranges and paths, and the lens that
    is missing;
  - the files or commits a reviewer says it did not read, as a range with those paths.
    Uncommitted files have no range: they are written `uncommitted · <paths> · <why>`
    and are not carried over, because every checkpoint run reads whatever is uncommitted
    then, and what was committed meanwhile lies after the checkpoint.
    Anything else a reviewer could not judge is quoted in its own words as a `note`
    entry: shown to the reader, not audited again;
  - in a checkpoint run, every range entry of the previous checkpoint report that this
    run did not close, copied unchanged. `note` entries are not carried over.
  - on a first audit or after a history rewrite, the `note` entries step 1 asks for.
  Nothing a reviewer reported as unread or unfinished is left out of the file.

```
# Audit: <repo>, <yyyy-mm-dd hh:mm>, <host>

Branch: <branch> · Range: <base>..<tip> (<n> commits, <first date> to <last date>; one per range)
Run: <checkpoint run | extra look: <the scope given>>
Audited up to: <the full sha of <tip>> | not moved (extra look)
Uncommitted: <n files | none> · Unpushed: <n commits | none> · CI: <latest result | none | not checked>
Chunks: <n, by area | one pass>
Left out: <kinds of files not read (lockfiles, generated, binaries); "single agent" on path C | nothing>
Not audited: <n entries, listed under "Not audited" below | nothing>

**MAJOR <n> · MEDIUM <n> · MINOR <n>**

<Two or three sentences: the verdict, and what to do first.>

## MAJOR

### 1. <title>
- Where: `file:line` (commit `sha`)
- Problem: <what is wrong, with the evidence>
- Impact: <what goes wrong, for whom, when>
- Fix: <the concrete recommended fix>
- Check: <checked: ... | NOT CHECKED: ...>

## MEDIUM

(same form, numbering continues)

## MINOR

- `file:line`: <problem>. Fix: <fix>.

## Improvements

- <title> (`where`): <suggestion>

## Commits and pushes

| Commit | Date | Subject | Pushed | Findings |

(Above 50 commits: one row per day instead: date, number of commits, pushed, findings.)

## Dropped after checking

- <title> (`where`): <why it did not hold>

## Not audited

- uncommitted · <the paths> · <why>
- `<base>..<tip>` · <all paths | the paths> · <skipped on `newest` | reviewer did not finish: <lens> | not read: <the reviewer's words> | open since <date of the report it came from>>
- note (<lens>): <what a reviewer could not judge, in its words>

("Nothing." when there is no entry.)

## TL;DR

- <the verdict, one plain sentence>
- <what to fix first, and where>
- <what can wait, or "nothing else">
```

The file always ends with the TL;DR: three to five short lines a person can read without
the rest of the report. No new facts there, only what the sections above say.

## 4. Finish

In chat, in this order, then stop:

1. First line: `Report: <absolute path of the file>`, the full path as plain text. Not a
   link label, not a bare file name, not "the audit report".
2. The three counts, each major finding in one line, and how much is under
   "Not audited", if anything is.
3. Last: the same TL;DR the file ends with.

- Fix nothing until I say `fix` (major and medium) or `fix all`. Then apply the fixes, run
  only the checks that cover what was touched, and do not commit.
- Do not commit the report and do not edit STATUS.md or TODO.md: an audit changes nothing.
