# GroupProof development progress

[Contributor instructions](./AGENTS.md) · [Decision history](./DECISIONS.md) · [Setup guide](./README.md)

## Resume here

**19 December 2026 · Review of [main at 56361e4](https://github.com/sharvarid035/Group-Proof/commit/56361e4cbb1fdc4ace93b435fef525d70d9f634e)**

The Next.js prototype exists. Four core tests passed in isolation. End-to-end demo readiness remains unverified. No development task or running job was reported to this reviewer. Check local processes and teammates’ branches before starting anything.

**Next suggested task:** establish a reproducible demo baseline. Check the branch, local changes and dependency state first. If the checkout is ready, run `npm run typecheck` from the repository root and record the result here. If the team has assigned a different task, follow that assignment.

[PR #1](https://github.com/sharvarid035/Group-Proof/pull/1) merged the contributor guide from `dyuthi`. At review, that branch was one merge commit behind `main`. The guide matched on both branches. Recheck before relying on this snapshot.

## What already exists

| Area | Evidence | Verification boundary |
| --- | --- | --- |
| App, student and teacher workspaces | [App Router](./src/app), [package scripts](./package.json) | Source reviewed. Browser flows pending. |
| Demo data and warnings | [Seed](./src/lib/db/seed.ts), [warning rules](./src/lib/domain/redzone.ts) | Tests covered the four students, separate teacher, seeded alerts and 14-day inactivity. |
| Shared credit and peer review | [Repository](./src/lib/db/repository.ts) | Tests covered co-contributor credit and peer confirmation or flagging. |
| Classification and viva | [AI service](./src/lib/ai/gemini.ts) | Deterministic classification and student practice scope tested. Live Gemini and teacher audit flow unverified. |
| Identity | [Session helper](./src/lib/auth/session.ts) | Demo cookie sessions. Production sign-in remains a separate decision. |

## Verification log

**19 December 2026 · branch `sharvari` (base `2a20a36`) · Node v24.12.0** — Updated header/navbar brand links in [Navbar.tsx](./src/components/Navbar.tsx) and [LoginClient.tsx](./src/components/LoginClient.tsx) to wrap the GroupProof logo/brand block in `<Link href="/">` with `cursor-pointer` and hover opacity feedback without clearing the active session. Ran `npm run typecheck`, `npm test` (**4 passed, 0 failed, 0 skipped**), and `npm run build` (**exit code 0**, 8/8 static pages and all dynamic/API routes built). Browser visual click-through remains unverified in a live browser UI.

**19 December 2026 · 56361e4 · Node 24.24.0** — Ran `npm test` in a temporary workspace containing the repository’s package manifest, test loader, [core suite](./tests/groupproof.test.ts) and its source dependencies. Used in-memory SQLite and no Gemini key. **4 passed, 0 failed, 0 skipped.** This covered the fetched suite only. It did not exercise a full application installation, a persistent database, the browser or live AI.

Reuse that result when reviewing unchanged core logic. Rerun affected tests after relevant code, dependency or runtime changes, or when validating a complete checkout. No typecheck, production build or browser result is recorded here.

## Demo readiness checklist

- [ ] Record the checked-out revision, Node version and dependency status. Reuse a working install. Use `npm ci` only for a clean install with a matching lockfile.
- [ ] Record `npm run typecheck` and `npm run build` separately. Avoid concurrent builds sharing the dev server’s `.next` directory.
- [ ] Use disposable data for the browser walkthrough. The health route can seed the database. Do not reset an existing team database.
- [ ] In Smart Campus Energy Monitor, submit an example of non-coding work, have another student confirm it, then check the linked teacher’s view.
- [ ] Check that students can practise only on their own work and cannot access teacher audit questions. Test the keyless fallback first.
- [ ] Restart with the same disposable database and confirm that the review persists.

**Scope to confirm before building:** interactive evidence graph, PDF reports and live GitHub synchronisation appeared in earlier proposals. Check the current branch and team priorities before treating any of these as missing or assigned.

## Active work

No active entry at the review checkpoint. Add one entry per task. Preserve other contributors’ entries. Update before a long operation, after a meaningful milestone and when handing off. Link significant choices to [DECISIONS.md](./DECISIONS.md).

### Task template

- Task, owner, branch, base commit and timestamp with time zone
- Status and acceptance check
- Changed paths, completed steps and evidence
- Commands, working directory, results and skipped checks
- Running operation, host, job ID, log and safe status check
- Blocker, retry condition and steps to avoid repeating
- Next exact action and expected result
- Local-only changes, shared commit or PR, relevant decision ID

Move finished work to the verification log with its date, revision and evidence. Keep credentials and private student information out of this file.
