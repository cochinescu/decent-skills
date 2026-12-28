---
name: init-repo-docs
description: Backfill STATUS.md + TODO.md + WASTED-TIME.md + MISTAKES.md (and DECISIONS.md if warranted) for an existing repo from git history, plans, and the wiki.
disable-model-invocation: true
---

User-invoked. Run only when the user asked for this skill.
Target: $ARGUMENTS (optional scope hint, e.g. "last 6 months" or
"only STATUS"; empty = full backfill of this repo). On a host that
does not fill in that line, the target is whatever the user wrote
next to the skill name.

Run from the repo root. Goal: bootstrap STATUS.md, TODO.md,
WASTED-TIME.md, MISTAKES.md, and optionally DECISIONS.md for a repo
that predates that convention. Read-only toward everything except
those five files (or the existing file that already plays one of
their roles, Step 3) and the short pointer in Step 3; never commit.

Step 1 — Mine sources (delegate bulk reading if a cheaper worker is
available; the main session adjudicates and writes):
- git log: dates, merges, release tags, bursts of activity →
  milestone candidates. Use commit dates as the source of truth for
  entry dates.
- Repo CLAUDE.md + README: current capabilities, stated conventions.
- Planning docs (planning-docs/ or the repo's detected plan dir):
  dated plans → compare plan vs what actually landed; unimplemented
  plan items are TODO candidates.
- If README or CLAUDE.md points at a project wiki or history page, read
  it. If a local wiki page exists for this repo, read that too.
  READ-ONLY — never edit wiki content from here.
- In-code markers: TODO/FIXME/HACK comments → TODO candidates
  (with file:line).
- gh: open PRs/issues and non-default branches → TODO candidates
  (skip, and say so, when `gh` is missing or the remote is not GitHub).
  `gh` is the only network use of this skill: PRs, issues, releases
  and the repo's visibility. No fetch, no pull.
- History is mined from the checked-out branch as it is. If it is
  behind its upstream, say so in the summary.
- A secret met while mining (a key, a token, a password) is named by
  kind and place. Its value is never copied into a file, a command
  or the summary.
- Records the repo already keeps under other names: CHANGELOG*,
  HISTORY*, RELEASES*, release notes (`gh release list`), ROADMAP*,
  BACKLOG*, a worklog or progress file. Read them all; Step 3 says
  which of them are written to.
- Time sinks → WASTED-TIME candidates: reverts; fix-on-fix chains
  (several fixes to the same file or feature within a day or two);
  commit messages that name a root cause ("turned out", "actually",
  "silently", "was not"); plan docs or wiki pages with a lessons,
  post-mortem or "what went wrong" section; lesson files already in
  the tree (LESSONS*, *POSTMORTEM*, TIME-WASTED*, WASTED-TIME*).
- Mistakes → MISTAKES candidates: a revert or hotfix of something
  that had already shipped or gone out; commit messages that admit
  an error ("by mistake", "accidentally", "wrong", "should not
  have", "regression"); incident or post-mortem notes; a rule in
  CLAUDE.md or AGENTS.md that names the event it came from.

Step 2 — Categorize. Every entry must trace to evidence (a commit,
file, plan doc, or wiki line); never invent history or rationale.
- STATUS.md: things that HAPPENED — shipped features, milestones,
  migrations, fixes worth remembering. Dated yyyy-mm-dd, newest
  first, one short block each (what changed, where, outcome). For a
  long history, summarize older periods into coarse per-month/quarter
  blocks instead of per-commit noise; recent work gets finer grain.
- TODO.md: things still OPEN — unimplemented plan items, wiki open
  threads, code markers, open PRs/branches, known gaps. Prioritized
  checklist; each item notes its source. Drop items that evidence
  shows already landed (that's what the cross-check is for).
- WASTED-TIME.md: things that COST TIME, and the fix that ended
  each one. Always create it, even with zero backfilled entries: it
  is where lessons land from now on. An entry needs a symptom and a
  fix traceable to evidence; if the cause is not recoverable, write
  "(cause not recorded)" — never infer one. A candidate with no
  symptom or no fix in the evidence is not written. A lesson file that
  already lives deeper in the tree gets a link, not a copy. The file
  holds failures and their fixes only: conventions belong in
  CLAUDE.md, progress in STATUS.md, open work in TODO.md.
- MISTAKES.md: things DONE WRONG that had a consequence, and the
  rule that now prevents each one: a wrong file or number sent
  out, data deleted or overwritten, a claim made without checking,
  a release that had to be pulled. Always create it, even with
  zero backfilled entries. It is not WASTED-TIME.md: that file is
  for something that would not work and what fixed it; this one is
  for something that worked and should not have been done. One
  event may earn an entry in each. An entry needs what happened
  and a rule, both traceable to evidence; if the reason is not
  recoverable, write "(reason not recorded)" — never infer one.
  A rule the evidence does not state is yours: label it
  "**Rule (proposed):**". No consequence in the evidence, no entry:
  a draft, a near-miss or a judgment call is not a mistake.
  Describe the action, not the person.
- DECISIONS.md: ONLY if the mining surfaces real architectural
  choices with a recoverable "why" (from plan docs, wiki, commit
  messages). One line each: date, decision, why. If the why is not
  recoverable, write "(rationale not recorded)" — never fabricate.
  Fewer than ~3 solid entries → skip the file entirely.

Check before writing. Open the evidence of every new entry once
more (the commit, the file and line, the plan) and compare the date,
the sha and what the entry says happened. Correct what differs; drop
what the evidence does not carry, and count both for the summary. On
a host with subagents, give this check to an agent that did not
write the entries.

In a public repo (the user says so, or `gh repo view --json
visibility`): nothing from an ignored file, a private wiki or any
other source a public reader cannot open goes into these files.

WASTED-TIME.md layout — write it in this shape, including the
closing "Adding an entry" section, which is what keeps it growing.
Where a layout says CLAUDE.md, write the name of the repo's own
instructions file; in a repo that has none, leave those words out:

    # WASTED-TIME.md — what did not work, and what fixed it

    <Two to four lines: what this logs, its scope, and "read this
    before debugging anything here that should work". Conventions
    live in CLAUDE.md, progress in STATUS.md.>

    ## The short version
    <Numbered standing rules, one line each, each backed by two or
    more entries below. Omit the section until a lesson repeats.>

    ## 1. <Area: build, deploy, data, browser automation, ...>

    ### 1.1 <Symptom as the user would see it> [<tag>]
    - **Symptom:** what appeared on screen or in the log.
    - **Cause:** what was really happening.
    - **Fix:** the concrete change: command, snippet, file, setting.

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
      it becomes a rule for working in this repo, add it to
      CLAUDE.md too and keep the entry.
    - Tags: `[verified yyyy-mm-dd]` = seen live that day;
      `[backfilled <sha or file>, yyyy-mm-dd]` = reconstructed from
      that evidence, dated by the event.

MISTAKES.md layout — same idea, newest first:

    # MISTAKES.md — what was done wrong, and the rule that prevents it

    <Two to four lines: what this logs, and "read this before
    anything here that sends, deletes, publishes or reports".>

    ## The rules
    <One line per rule, each pointing at the entry it came from.
    Omit the section until there is an entry.>

    ## yyyy-mm-dd — <what went wrong, in plain words> [<tag>]
    - **What happened:** the action, and what it caused.
    - **Why:** what was assumed, skipped or not checked.
    - **Rule:** what is done differently now, concrete enough to
      follow without asking.

    ## Adding an entry
    - Write it the day it happens, while the details are exact.
    - The heading says what went wrong, never who did it.
    - Every entry ends in a rule. A mistake with no rule will
      happen again; a rule that keeps being broken belongs in
      CLAUDE.md too.
    - Tags as in WASTED-TIME.md: `[verified yyyy-mm-dd]` or
      `[backfilled <sha or file>, yyyy-mm-dd]`.

Step 3 — Write. If any of the files already exist, merge into them
(preserve existing entries, keep date ordering) — never clobber. An
existing line is never reworded, ticked or removed: one that looks
stale or already done goes into the summary instead.

A repo that already keeps one of these records under another name
keeps it. Never start a second file for the same job, and an
adopted file keeps its own layout: it only gains entries, it is
not rewritten into the layouts above:
- Lessons: an existing root-level TIME-WASTED.md or LESSONS.md is
  the WASTED-TIME file. Merge into it.
- Mistakes: an existing root-level MISTAKES*, INCIDENTS* or
  POSTMORTEM* file is the MISTAKES file. Merge into it.
- Status: an existing root-level hand-written log of the work
  (PROGRESS.md, WORKLOG.md, DEVLOG.md, JOURNAL.md) is the STATUS
  file. Merge into it.
- Open work: an existing root-level checklist of what is left
  (BACKLOG.md, TASKS.md, NEXT.md) is the TODO file. Merge into it.
- A changelog is NOT the status file, and a roadmap is NOT the
  todo file. CHANGELOG*, HISTORY* and RELEASES* list releases for
  users, in their own format, and are often generated; ROADMAP*
  states direction. Never write into them and never copy their
  entries. STATUS.md then opens with one line pointing at the
  changelog and holds only what it does not: work between
  releases, migrations, infrastructure, fixes worth remembering.
  TODO.md opens with one line pointing at the roadmap and holds
  only open work the roadmap does not list.
- The same record kept in another folder (a `planning-docs/` or
  `docs/` STATUS.md and TODO.md) is the record when the README or
  the instructions file names it as the tracker: merge into it and
  start no second pair at the root. Named nowhere: do not write
  that record, and ask in the summary which one sessions update.
- Not clear whether an existing file plays one of these roles:
  do not write that record at all, and put the question in the
  summary.

A target that names files ("only STATUS") limits the run to them:
"always create" does not apply to a file the target left out. A
target that names a period ("last 6 months") limits what Step 1
mines, not which files are written.

Then, so lessons get read and added along the way rather than once:
if the repo has a CLAUDE.md or AGENTS.md (in any letter case), add
this section to each of them that exists, since an agent reads only
one of the two; once, when one is a link to the other. Never create
an instructions file just for this. A section on the same subject
that is already there is extended with the sentences it lacks, not
doubled; an equivalent pointer is left as it is. Write the names of the files
actually used: where the lessons live in LESSONS.md, the section
says LESSONS.md, not WASTED-TIME.md. Leave out the sentences about
a file that does not exist after this run.

    ## Wasted time and mistakes
    Before debugging anything that should work, grep WASTED-TIME.md
    for the symptom. When something costs real time, add a Symptom →
    Cause → Fix entry there the same day. Before anything that
    sends, deletes, publishes or reports, read the rules at the top
    of MISTAKES.md. When something done wrong has a consequence, add
    a What happened → Why → Rule entry there the same day.

Then report a compact summary: entry counts per file, how many
entries the check corrected or dropped, which existing files were
merged into and which were only read, where the pointer was added,
the top open TODOs, and anything ambiguous that needs my judgment
(e.g. "branch X looks abandoned — TODO or drop?"). In a public repo,
add that the new files are untracked and that committing them,
MISTAKES.md above all, is the owner's decision; a repo served as a
website would publish them. Stop there; do not commit.
