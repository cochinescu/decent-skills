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
- Range:
  - Scope given: use it. A number (`20` = the last 20 commits), a range (`abc123..HEAD`),
    a period (`since monday`), a path (limit to it), or words of context to pass on as notes.
  - Scope empty: start after the commit on the `Audited up to:` line of the newest
    `audits/*-audit-*.md`, if that commit is an ancestor of HEAD. If that report has a
    `Not audited: <from>..<to>` line, start at `<from>` instead: a hole is audited before
    anything newer counts as covered. No such file: the last 7 days on the current
    branch, or the last 10 commits if those 7 days are empty.
- Size, measured on the net change of the range and not on the sum of its commits
  (`git diff --numstat <base>..HEAD`, plus `git diff --numstat HEAD` and the untracked
  files). Leave out of the count and out of the review what nobody reads line by line:
  lockfiles, generated or minified output, snapshots and recorded fixtures, vendored code,
  binaries (numstat prints `-` for those). Name what was left out, by kind, on the
  report's `Left out:` line.
- Chunks. Up to about 3,000 changed lines is one pass. Above that, split the changed files
  by area (top-level folder or package; files that change together stay together) into
  chunks of at most about 3,000 lines. Every chunk gets the full review of step 2.
  - Up to 4 chunks: go on.
  - More than 4: stop and ask before starting: "<n> chunks, about <6n> agents. `go` for
    all of it, `newest` for the newest commits that fit one pass, or give a path or a
    range." With `newest`, the skipped part goes on the report's `Not audited:` line as a
    range, so the next audit starts there.
- Uncommitted work is always in scope: staged, unstaged, and untracked files that are not ignored.
- Pushes: which commits of the range are on the upstream and which are not;
  `git reflog show @{u} --date=iso -10` for when they went out. If the remote is GitHub
  and `gh` works: `gh run list --branch <branch> --limit 5`, once, without waiting for a run.
- Nothing in the range and a clean tree: say "nothing to audit since <commit>" and stop. No file.

## 2. Review (three reviewers, then a check)

Three reviewers, one lens each, then every major and medium finding is checked by someone
who did not report it. Use the first of A, B, C that your host has, and only that one.

### A. Claude Code with the Workflow tool

Call the Workflow tool once with `scriptPath` = the absolute path of `audit.js` in this
skill's folder, next to this file (if the tool refuses the path, read that file and pass
it unchanged as `script`) and these `args`:

- `repo`: the absolute repo root.
- `scope`: plain text with the branch, the pushed / unpushed / uncommitted state, the commit
  list (sha, date, subject) and the exact commands that show the changes
  (`git -C <repo> diff <base>..HEAD`, `git -C <repo> diff HEAD` for uncommitted work, the
  untracked file paths).
- `notes`: optional, the words of context from Scope.
- `chunks`: leave out for one pass. With chunks from step 1: one entry
  `{name, paths: [...]}` per chunk.

The script runs the three reviewers and, for each, one checker that tries to refute its
major and medium findings: 6 agents per chunk. Wait for its notification. Do not poll, do
not review the diff yourself meanwhile, do not start other agents.

### B. Any other host with subagents (Codex `spawn_agent`, Claude Code's Agent tool)

Spawn three agents, all at once, on your own model. Use the same three for both rounds and
never spawn a fourth. With chunks from step 1: one chunk after another, three new agents
per chunk (an agent that has read one chunk is too full for the next), both rounds per
chunk, never more than three at work. Each gets the brief below with one lens:

- **correctness**: logic bugs and regressions: wrong conditions, broken callers of something
  that changed, errors not handled on a realistic path, races, data loss, cases the change
  newly gets wrong. Read the callers and callees of what changed, not only the diff.
- **safety**: security and data safety: secrets or credentials in the changes, auth or
  permission gaps, injection, unsafe deletes or overwrites, personal data exposed, risky
  dependency or config changes. Also hygiene: debug leftovers, accidental files (build
  output, local config, large binaries), anything committed or pushed that should not be.
- **completeness**: does each commit do what its message says, all of it? Half-finished
  changes, a changed interface whose users were not updated, a missing migration or config,
  docs or STATUS/TODO/README the change made wrong, tests that now assert the wrong thing,
  TODOs the change introduced. Also the state of the work: uncommitted or unpushed changes
  at risk, a commit pushed in a broken intermediate state.

Brief (fill in the angle brackets, send it whole):

```
You are one of three reviewers auditing the latest changes in the git repository at <repo root>.
Your lens: <lens name and its text>.

What to audit:
<branch; pushed / unpushed / uncommitted state; the commit list (sha, date, subject); the exact
commands that show the changes: git diff <base>..HEAD, git diff HEAD, the untracked file paths>
<with chunks: "Your share is only these paths (other reviewers have the rest):" and the paths>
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

Answer with a numbered list, one entry per finding:
severity | title | where (file:line, commit) | problem with the evidence | impact | fix
then "Improvements:" (title | where | suggestion) and "Not covered:" (one or two sentences, only what you were unable to read or judge; not a summary).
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
changes, is the severity right? If you cannot confirm a finding from the code, it is not
confirmed. Same rules as before. One line per finding:
number | confirmed or refuted | the severity you would give it | what you opened or ran, and what it showed
<the findings>
```

Wait, collect. No third round.

### C. No subagents

Say so in the first line of your reply, do the three lenses yourself one after another
(chunk by chunk when step 1 made chunks), and write "single agent" on the report's
`Left out:` line. Nothing was cross-checked, so
every major and medium finding is marked `Check: NOT CHECKED`.

## 3. Report file

Write `audits/<yyyy-mm-dd>-audit-<host>.md` at the repo root (`date +%F`; `<host>` is
`claude`, `codex`, or your host's short name; if the name exists use `-2`, `-3`; never
overwrite an earlier audit). Rules for filling it:

- Confirmed major and medium findings go in with the checker's severity and
  `Check: checked: <its evidence>`. Refuted ones go to "Dropped after checking" with the reason.
  One with no verdict stays in, marked `Check: NOT CHECKED`. Minor findings are not checked.
  (Path A returns this already done: keep each entry's `check` text as returned.)
- Merge duplicates (same place, same problem: one entry, the higher severity).
- Add what step 1 itself showed (a failed CI run on a pushed commit, work that exists only
  on this machine). Add no other findings of your own. An empty section says "None."

```
# Audit: <repo>, <yyyy-mm-dd hh:mm>, <host>

Branch: <branch> · Range: <base>..<head> (<n> commits, <first date> to <last date>)
Audited up to: <full HEAD sha>
Uncommitted: <n files | none> · Unpushed: <n commits | none> · CI: <latest result | none | not checked>
Chunks: <n, by area | one pass>
Left out: <kinds of files not read (lockfiles, generated, binaries), a failed reviewer | nothing>
Not audited: <from>..<to> (<n> commits, skipped on `newest`) | nothing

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
2. The three counts, and each major finding in one line.
3. Last: the same TL;DR the file ends with.

- Fix nothing until I say `fix` (major and medium) or `fix all`. Then apply the fixes, run
  only the checks that cover what was touched, and do not commit.
- Do not commit the report and do not edit STATUS.md or TODO.md: an audit changes nothing.
