# STATUS

## 2026-12-30

- v0.6.0: new skill `/finish`. When the work is done it updates the docs the change made
  wrong, commits only what belongs to the work, merges into the default branch and pushes,
  then asks before deploying. It checks first that the work is done (what was asked for is
  on disk, the quick checks pass, nothing is still running); "Not done" stops it with
  nothing committed. It fetches before the merge, stops on a conflict, a failing hook or a
  rejected push, never forces, keeps the work branch, and asks before the push when a push
  to the default branch deploys by itself. One `SKILL.md` for both hosts: `/finish` in
  Claude Code, `$finish` in Codex CLI.
- Checked with three real runs in throwaway repos (a local bare remote, a `deploy.sh` that
  leaves a marker when run): Claude Code 2.1.358 headless twice, codex-cli 0.180.0 once.
  Each run put code and docs in one commit, left an unrelated untracked file out, merged,
  pushed, ended on the deploy question and did not run the deploy script. The first Claude
  run merged before fetching, so the step now states the order; in the second run the
  remote default branch was one commit ahead, and it fetched, fast-forwarded, merged and
  ran the test again.
- First run in a real session, on this repo, in Claude Code: it was already on the default
  branch, so there was nothing to merge; it committed, pushed and asked before the release.
  GitHub release `v0.6.0`.

## 2026-12-28

- v0.5.2: `/init-repo-docs` after a run over 112 repos. Every new entry is checked against
  its evidence before it is written (in that run a second pass corrected about three entries
  in ten). The pointer section goes into both instruction files when a repo has two, and an
  existing section is extended, not doubled. A STATUS and TODO pair kept in another folder is
  merged into, not duplicated at the root. Existing lines are never ticked or reworded. A
  rule the evidence does not state is labelled as proposed. In a public repo nothing from a
  private source goes into the files. `DECISIONS.md` and `WASTED-TIME.md` of this repo are
  now tracked. First GitHub release.
- v0.5.1: fixes from reviewing the four skills with `/council-review` itself, then from two
  real `/audit` runs (one pass, and two chunks) on a private repo.
  - `install.sh` never deletes a skill: it replaces only its own links and reports anything
    else of the same name as skipped.
  - `/audit` takes its tip commit once at the start and records that one. A run with no scope
    is the checkpoint run; a run narrowed to a path, a number, a period or a range is an extra
    look and does not move the checkpoint. What a checkpoint run did not read (the older part
    skipped on `newest`, a reviewer that did not finish, files a reviewer left unread) is
    listed under `## Not audited` and audited first next time. Chunks are built from every
    path any commit touched, not only the net diff. Staged and unstaged work are two diffs.
    The safety and completeness reviewers read single commits. Reviewers answer "not read"
    and "could not judge" separately. A secret is named, never quoted. The skill's own
    reports are not part of the scope.
  - `/council-review`: one definition of who reviews, including the Claude fallback; a clean
    result needs both core reviewers; time limits written per host; the Claude CLI call uses
    `--tools "" --strict-mcp-config --disable-slash-commands`; what Grok and Antigravity read
    is checked after the run.
  - `/init-repo-docs` merges into an existing worklog, backlog, lessons or mistakes file,
    and reads a changelog or roadmap without writing into it.
  - Every skill resolves its arguments on a host that does not fill in `$ARGUMENTS`.
- v0.5.0.
- New skill `/audit`. It looks back at what already landed: uncommitted work, the commits
  since the previous audit (else 7 days, or 10 commits) and whether they were pushed. Three
  reviewers (correctness, safety, completeness), then each major and medium finding goes to a
  second reviewer who tries to refute it. Output: `audits/<date>-audit-<host>.md`, sorted
  MAJOR / MEDIUM / MINOR with a TL;DR at the end, never overwritten; the reply starts with
  the file's full path. No test suites, no builds, no `git fetch`; nothing is fixed until
  `fix`, nothing is committed.
- One `SKILL.md` for every host, three paths: in Claude Code with the Workflow tool, one run
  of the `audit.js` beside it (6 agents per chunk); on any other host with subagents (Codex
  CLI, Claude Code's Agent tool), three agents in two rounds that cross-check each other;
  with no subagents, the host does the three lenses alone and marks every finding NOT CHECKED.
- Nothing is dropped for size. Size is the net change of the range without lockfiles,
  generated files, fixtures and binaries. Above about 3,000 lines the files are split by area
  into chunks and every chunk gets the full review; above four chunks it says how many and
  asks (`go`, `newest`, or a narrower scope); with `newest` the skipped range is written as
  `Not audited:` and the next audit starts there.
- `/council-review`: default pins moved to Codex `gpt-6-astra` at xhigh, Antigravity
  `Gemini Hydrogen (High)` with `(Medium)` as fallback, Grok `grok-4.7`, and Claude `opus`,
  one tier down on purpose. Antigravity is told to read a long prompt file in chunks (a
  single read stops near 100 KB). Grok runs in the background with a 45-minute cap and is
  never stopped for silence. Pins checked against codex-cli 0.180.0, agy 1.6.4 and
  grok 1.0.116.
- `/init-repo-docs` also writes `MISTAKES.md`: what was done wrong, why, and the rule that
  prevents it, next to `WASTED-TIME.md` (what would not work, and the fix). Always created;
  an existing MISTAKES, INCIDENTS or POSTMORTEM file is merged into.
- README: Codex CLI has no custom slash commands, so the skills are typed there as `$name`.
  Plugin icon added.
- Tested: `/audit` in Codex CLI (three agents, two rounds) and its Workflow script in Claude
  Code, both on one-pass ranges. Not yet tested: a range that needs chunks, `MISTAKES.md`,
  and a full council run on the new pins.

## 2026-10-01

- v0.4.0: `/init-repo-docs` now also writes `WASTED-TIME.md`, a Symptom → Cause → Fix log of
  what cost time. It is always created (even with no backfilled entries), mined from reverts,
  fix-on-fix chains, root-cause commit messages and existing lesson files, and closes with an
  "Adding an entry" section. The skill also adds a short pointer to the repo's CLAUDE.md or
  AGENTS.md so sessions grep the log before debugging and add to it the same day. Manifests,
  README and openai.yaml updated. The backfill mining (reverts, fix chains) is untested on a
  repo with history.

## 2026-09-20

- History rewritten and force-pushed: the private-product wording, the exact account/billing
  strings and the personal email are gone from every blob of every commit, and all commits are
  now authored as the GitHub noreply address. Verified from a fresh clone: old SHAs
  unreachable, no sensitive phrase anywhere, content intact. Repo identity set to noreply so
  future commits do not reintroduce it. Backup bundle kept outside the repo.
- The Claude blind reviewer stays off by default but now auto-enables when fewer than two of
  the three external reviewers are reachable, so a fresh install with no CLIs returns a real
  review instead of nothing. The run says when it did this.
- Added a Prerequisites section naming every CLI, its vendor and its role, with a one-liner
  that reports which are installed. Verified against codex-cli 0.153.4, agy 1.2.7,
  grok 1.0.34, claude 2.1.278.

- Corrected a false portability claim: the install path advertised ChatGPT, but `install.sh`
  writes to `~/.claude/skills` and `~/.agents/skills`, and ChatGPT's hosted app reads neither.
  Codex genuinely does (`~/.codex/config.toml` points at `~/.agents/skills`). Heading is now
  "Codex and Grok"; the same claim was removed from the blog post in both languages.
- Stage photo removed from the repo README. It stays on the blog: the blog is Sebastian's
  surface, the README is for someone landing cold who needs the mechanism, not a biography.
- STILL BLOCKING A LAUNCH: `examples/review.md` leads with a one-reviewer run, because Codex
  and Grok were unavailable. A three-reviewer run needs to go above it before this is
  posted anywhere. Nothing else is outstanding.

- Repo prepared for a cold audience (HN). Root README retitled `decent-skills` and opens
  with the mechanism rather than authorship; the Skillathon paragraph and the photo moved
  below the fold. New `skills/council-review/README.md` so that folder does not open with a
  19 KB spec. New `examples/review.md`: the real 0.3.0 run (two bugs found, one finding
  rejected) plus two earlier agentmarkup runs, the medium-vs-xhigh sequencing catch and the
  robots.txt precedence bug.
- Added a "What this sends, and what it cannot see" section: selected code goes to OpenAI,
  Google and xAI under the user's own accounts, and isolation costs reviewers context. The
  rejected finding is used as the worked example of that cost.
- GitHub description and topics updated for discovery: `code-review`, `agent-skills`,
  `claude-code`, `codex`, `gemini`, `grok`, `ai-code-review`.
- Examples are drawn from public repos only. Work on private products is not used here.

- v0.3.1, from a `/council-review` run with Antigravity as the only reachable reviewer.
  It returned three findings; two held.
  - `install.sh` never installed `agents/blind-reviewer.md`, so the clone path still left
    `with claude` broken even after 0.3.0 shipped the file. It now installs it, and skips
    rather than overwrites when a `blind-reviewer.md` already exists. Verified against three
    throwaway HOMEs: clean install, rerun, and a pre-existing file left untouched.
  - The Claude CLI dispatch pinned no working directory, so a run started in the repo would
    inherit project context and stop being blind. It now takes the review tempdir, like the
    `--cd` every other reviewer gets.
  - Rejected: the claim that `claude -p --model fable ... < file` is syntactically broken.
    Ran it twice, it parses and reads stdin. A blind reviewer cannot test a CLI, so flag
    reasoning is exactly where its findings need checking.

- v0.3.0: the blind-reviewer agent definition now ships in `agents/blind-reviewer.md`. It had
  only ever existed in Sebastian's `~/.claude/agents/`, so `with claude` named a subagent that
  did not exist for anyone who installed the plugin.
- The Claude reviewer is pinned to `fable`, not `sonnet`. The personal `/review` demoted it to
  a fast model for cost; in public it sits at the same tier as Codex `gpt-5.6-sol`, Antigravity
  `Gemini 3.1 Pro (High)` and Grok `grok-4.6`. Verified the CLI accepts both `fable` and
  `claude-fable-5-1`; a quota message is now handled as CLAUDE-LIMIT, like Grok's.
- SKILL.md states the orchestrator is whichever host the command was typed in (Claude Code,
  Codex, ChatGPT, Grok), that it alone may read the repo, and that all four reviewer types are
  available on any host. Added a `claude -p --model fable --disallowed-tools ...` dispatch path
  for hosts with no subagent mechanism, verified working before it was written down.
- README realigned to the rewritten blog post: authorship framing, `/council-review` leading,
  the Skillathon result, no Matt Pocock references (that credit lives on X).

- v0.1.0: published `council-review` (renamed from `review` to avoid slash-command collision), `wawa`, `init-repo-docs` as a public MIT plugin (`cochinescu/decent-skills`).
- README: same origin story as the cochinescu.com post. How to Web photo added. Cut the launch-copy slop.
- Submitted to Anthropic Console 2026-09-20; the submission shows **Passed review**. Its stored
  Example 1 still says `/review`, typed before the rename, and the console offers no visible
  edit for a reviewed submission. Examples 2 and 3 are correct.
- v0.2.0: `marketplace.json` metadata still advertised `review`, and the rename had shipped
  under the 0.1.0 version number, so two different skill sets existed as 0.1.0. Both fixed.
- `install.sh` removed `$dest/review` unconditionally, which would have deleted an unrelated
  skill of that name for anyone who had one. It now removes that path only when it is a
  symlink this installer created.
