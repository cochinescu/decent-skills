<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
    <img alt="decent-skills. Check, then trust." src="assets/banner-light.png" width="800">
  </picture>
</p>

# decent-skills

Agent skills I built for my own use, and decided to open source. Enjoy. Public, MIT.

[**`/council-review`**](./skills/council-review/README.md) runs a code review through Codex, Gemini and Grok at once, and Claude as a fourth when you ask for it. The reviewers get the same evidence packet, run outside the repo under a no-tools contract that the host checks afterwards, and never see each other's answers. Only the host model reads the real files, and it checks every finding against them before anything is reported to you. Nothing is changed until you say `fix`.

[A full run is in `examples/review.md`](./examples/review.md): four reviewers, three said FAIL and one said PASS, three findings verified and two rejected, including one that three of them agreed on.

[**`/wawa`**](./skills/wawa/SKILL.md) answers "where are we at, and what's next". It reads the repo first and `STATUS.md` second. When the two disagree, that disagreement is the answer, because notes are hypotheses with a timestamp on them.

[**`/init-repo-docs`**](./skills/init-repo-docs/SKILL.md) writes `STATUS.md`, `TODO.md`, `WASTED-TIME.md` and `MISTAKES.md` from git history, planning docs and your own notes, with the evidence traced, and `DECISIONS.md` when the history holds at least a few decisions with a recoverable reason. `WASTED-TIME.md` logs what cost time as symptom, cause and fix. `MISTAKES.md` logs what was done wrong and the rule that now prevents it. A pointer added to an existing `CLAUDE.md` or `AGENTS.md` keeps both growing as you work. It merges into what the repo already has: a lessons, mistakes, worklog or backlog file under another name is used instead of a second one, and a changelog or roadmap is read and pointed at, never rewritten. It does not commit.

[**`/audit`**](./skills/audit/SKILL.md) looks back at what already landed: uncommitted work, the commits since the last audit, and whether they were pushed. Three reviewers read the changes for correctness, safety and completeness, and each major and medium finding is then handed to a second reviewer who tries to refute it against the code. You get one file in `audits/`, sorted MAJOR, MEDIUM, MINOR, with a fix for each and a TL;DR at the end. A range too large for one pass is split by area and covered in full; above four chunks it tells you the size and asks first. Whatever a run did not read (the older part you chose to skip, a reviewer that did not finish) is listed in the file under "Not audited" and is the first thing the next audit covers; an audit narrowed to a path or a range is an extra look and does not count as coverage of the rest. It runs no test suites and no builds, and fixes nothing until you say `fix`.

[**`/finish`**](./skills/finish/SKILL.md) closes a piece of work. It first checks that the work is really done: what you asked for is on disk, the quick checks pass, nothing is still running. Then it updates the docs the change made wrong, commits only what belongs to the work, merges into the default branch and pushes. It never deploys. It finds out how the repo goes live and asks, naming the commit, the target and the command; when a push to main deploys by itself, it asks before the push. A merge conflict, a failing hook or a rejected push stops it with a report, and it never forces anything.

None of the five start on their own. You type them: `/wawa` in Claude Code, `$wawa` in Codex CLI, which has no custom slash commands.

## Install

**Claude Code**

```bash
claude plugin marketplace add cochinescu/decent-skills
claude plugin install decent-skills@decent-skills
```

**Codex and Grok**

```bash
git clone https://github.com/cochinescu/decent-skills.git
cd decent-skills
./install.sh
```

That links `skills/*` into `~/.claude/skills/` and `~/.agents/skills/`, and the blind reviewer into `~/.claude/agents/`. ChatGPT's hosted app does not read a local skills directory, so the script cannot install there; the skills themselves are plain Markdown with frontmatter and carry an `agents/openai.yaml` manifest, so any host that loads a local skills folder can use them. It symlinks when it can and copies when it cannot, and it never deletes a skill: a skill folder or a `blind-reviewer.md` of the same name that it did not link itself is left alone and reported as skipped. The one thing it removes is its own old `review` link, from before that skill was renamed.

`/council-review` wants `codex`, `agy` and `grok` on PATH for a full run. Default pins: Codex `gpt-6-astra` at xhigh, Antigravity `Gemini Hydrogen (High)`, Grok `grok-4.7`, and Claude `opus` when you add `with claude`. The three external reviewers sit at their vendor's top tier; Claude runs one tier down, because it is the least independent seat. Change the pins if your account differs.

## Prerequisites

`/council-review` dispatches to external CLIs, so it is only as good as what you have installed. Each reviewer is a separate vendor account, billed to you.

| Reviewer | CLI on PATH | Vendor | Role |
|---|---|---|---|
| Codex | `codex` | OpenAI | core |
| Gemini, via Antigravity | `agy` | Google | core |
| Grok | `grok` | xAI | supplemental |
| Claude, blind subagent | `claude` | Anthropic | off by default, see below |

Claude Code itself (`claude`) is the usual host, and is also what runs the blind reviewer when it is enabled.

Check what you have:

```bash
for c in codex agy grok claude; do printf "%-7s " "$c"; command -v $c >/dev/null && $c --version 2>&1 | head -1 || echo "not installed"; done
```

Pins checked against `codex-cli 0.180.0`, `agy 1.6.4` and `grok 1.0.116`; the host was `claude 2.1.358`. Install each from its own vendor; this repo ships no installers for them.

**With none of the three installed**, `/council-review` would have nothing to dispatch to, so it falls back to the Claude blind reviewer and says so in the report. That run can end in findings or in `REVIEW INCOMPLETE`, never in `REVIEW CLEAN`: a clean result needs both Codex and Antigravity. It is a real review, but a weaker one: Claude is the least independent seat, because it is usually also the host that built the packet. Install at least Codex and Antigravity for the review this skill is actually for.

`/wawa`, `/audit`, `/init-repo-docs` and `/finish` have no prerequisites beyond the host. `/audit` uses the host's own subagents (in Claude Code one Workflow run of the `audit.js` beside the skill, when that tool is there), so nothing goes to another vendor.

## What this sends, and what it cannot see

`/council-review` sends the code you selected to **OpenAI, Google and xAI**, through their own CLIs under your own accounts. It builds a packet: the diff, the relevant file excerpts, and the check results. That packet leaves your machine. Read it before you point this at anything you cannot share.

Isolation is the design, and it has a cost. Reviewers know only what is in the packet, so they will sometimes be confidently wrong about the code around it. In [the example run](./examples/review.md) the reviewer declared a shell command syntactically broken; it was not, and it could not find out, because it cannot run anything. That is the trade: you get an opinion uncontaminated by the session that wrote the code, and you pay for it in context. The host model exists to catch exactly this, which is why findings are verified against the real files and not passed through.

The Claude reviewer stays **off by default** for the same reason. This command is normally typed in Claude Code, so Claude built the packet and usually wrote the code under review. That makes it the least independent of the four. Add `with claude` when you want it anyway, and note that it switches itself on when fewer than two of the others are reachable, rather than handing you an empty review.

## Where it came from

The method predates the skill. Codex, Antigravity and Grok went over the plan, three rounds of it, for the skill we took to the [GTM Skillathon](https://gtm-skillathon-2026-results.upb-alexander.chatgpt.site/) in August, Europe's first agent skill hackathon, supported by OpenAI's Codex and Apify. It won first place out of the 34 that shipped that evening.

## Also, not copied here

I also publish [anxiety-reset](https://github.com/Anima-Felix/anima-felix-agent-skills), a calm-reset skill from [Anima Felix](https://animafelix.com), and [agentmarkup](https://github.com/agentmarkup/agentmarkup). I do not copy them into this repo. Copies go stale, and the licences are not mine to flatten.

## License

[MIT](./LICENSE) · [Sebastian Cochinescu](https://cochinescu.com) · building [Anima Felix](https://animafelix.com)
