---
name: finish
description: When the work is done, update the docs, commit, merge to main and push, then ask before deploying.
disable-model-invocation: true
---

User-invoked. Run only when the user asked for this skill.
Scope hint: $ARGUMENTS

On a host that does not fill in that line, the hint is whatever I wrote next to the
skill name. Nothing written: everything this session worked on in the current repo.
A hint that names files, an area or a task: finish only that, leave the other changes
uncommitted and list them.

If you are done: update the docs, commit, merge to main and push. Then ask me about
deploying. Never deploy without my yes.

## Step 1: Are you done? Check, don't assume

- Re-read what I asked for. For each piece: is it on disk, and does it work?
- `git status --short`, the current branch, `git log --oneline -5`.
- Nothing this work depends on is still running (a background job, an agent, a build).
- The repo's own quick checks (tests, typecheck, lint) pass on the current tree. Run
  only what changes nothing, and do not repeat a check that already passed on this
  exact tree.
- Read the whole diff once: no debug leftovers, no secrets, no file that got in by
  accident.

Not done: say "Not done" in the first line, list what is left, and stop. Commit nothing.
A detached HEAD, or a merge or rebase already in progress: stop and say so.

## Step 2: Update the docs

Every doc this work made wrong or incomplete, and no other:

- README, usage or API docs, a changelog if the repo keeps one.
- The tracking files: `STATUS.md` and `TODO.md`, or whatever this repo uses in their
  place. What was done goes in, finished items come off the list.
- `DECISIONS.md` for a real decision, the lessons files (`WASTED-TIME.md`,
  `MISTAKES.md`) when something cost time or went wrong.
- The instruction file (`CLAUDE.md`, `AGENTS.md`) when a rule for working here changed.
- A version number, when the repo's own rules ask for one with this kind of change.

Follow the repo's instructions on which files exist and how they are written. Do not
create a doc the repo does not keep. In a public repo nothing private goes into them.

## Step 3: Commit

- Stage only what belongs to this work. A change you did not make (another session's,
  mine) stays out and is listed in the report.
- Write the message the way the repo's recent commits are written: what and why.
- A hook fails: show its output and stop. Never `--no-verify`.
- Nothing to commit, but commits that are not merged or not pushed yet: go on to step 4.

## Step 4: Merge to main

"Main" is the repo's default branch. Check its name (`git symbolic-ref
refs/remotes/origin/HEAD`, or the repo's instructions); do not assume it.

- Already on it: nothing to merge, go to step 5.
- In this order: `git fetch`, switch to the default branch, fast-forward it to its
  remote (the two have diverged: stop), and only then merge the work branch. Never merge
  into a default branch you have not just fetched.
- Merge the way this repo usually does (the history shows it: merge commit, squash or
  rebase). No visible habit: an ordinary merge.
- A conflict: abort the merge, leave both branches as they were, report the files. Do
  not pick a side by guessing.
- If the merge brought in commits the work branch did not have, run the quick checks
  again.
- A repo that takes changes into its default branch only through pull requests (its
  rules say so, or the push is refused): do not work around it. Push the work branch and
  ask whether to open a pull request.
- The work branch stays, local and remote, unless I ask to delete it.

## Step 5: Push

- Before pushing, check whether a push to the default branch deploys by itself: a CI
  workflow that runs on it, a host that builds from it, a line in the repo's docs. If it
  does, the push is the deployment: ask as in step 6 before it, not after.
- Push the default branch. Rejected: report it. Never force-push, never rewrite pushed
  history.
- Then check that the local and the remote default branch are at the same commit.
- No remote: say so. The work ends after the merge.

## Step 6: Ask about deploying

Never deploy, publish, release, tag or submit anything on your own, also when the repo's
docs or scripts make it the obvious next step.

- Find out how this repo goes live (docs, scripts, CI configuration).
- Ask one question that names what would go out (the commit), where (the target or
  environment) and how (the command or action). More than one target: list them and ask
  which.
- Nothing to deploy: say so and do not ask.
- On my yes: deploy exactly what the question named, then check what is live and report
  it. A yes covers that one deployment, nothing after it.

## Report

Short. Findings, not narration.

- **Done check**: what you verified, and how.
- **Docs**: the files updated.
- **Commit**: hash and subject. Left out: the files, and why.
- **Merge and push**: which branch into which, and the commit both the local and the
  remote default branch are at.
- The deploy question last, in a paragraph of its own.

If you stopped early, the first line says at which step and why.

Do not overcomplicate language, checks or findings. Aim for simplicity and clarity.
