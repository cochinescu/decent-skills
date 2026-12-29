# Decisions

- 2026-09-20: `review` renamed `council-review`, to avoid a slash-command collision with Codex `/review` and other `/code-review` commands (`fdd6196`).
- 2026-09-20: The Claude reviewer is off by default, because the host usually built the packet and wrote the code, so it is the least independent seat (`3ea439f`).
- 2026-09-20: The Claude reviewer is added automatically when fewer than two external reviewers are reachable, so a run without the CLIs returns a real review instead of nothing (`4182d9b`, STATUS).
- 2026-09-20: Other published skills are linked from the README, not copied in: copies go stale, and the licences are not this repo's to flatten (README).
- 2026-09-20: Examples are drawn from public repos only (STATUS; rationale not recorded).
- 2026-12-28: `/audit` splits a large range into chunks and reviews all of them rather than cutting it for size (`002a40f`; rationale not recorded).
- 2026-12-30: `/finish` never deploys on its own, and where a push to the default branch deploys by itself it asks before the push, because there the push is the deployment (0.6.0).
