# GroupProof contributor guide

Read this before starting or resuming development. It applies to people and coding assistants across the repo. Read any nearer AGENTS.md for the files you touch. If your tool does not discover these instructions, include this file in its prompt.

## Current handoff

**2026-12-19 · Documentation baseline · main at 98a7fda before this guide**

- Reviewed the README, npm scripts, database and seed code, sessions, warning logic, Gemini integration and test definitions. The existing app is a Next.js project. Do not repeat initial scaffolding or create a separate Flask/Vite app from an older planning prompt.
- At inspection, dyuthi matched main and no open pull request appeared in the GitHub search. Check again before coordinating new work. This guide is initially published on main.
- This handoff covers documentation only. No install, app launch, database reset, test, typecheck or build was performed for it. No background job was started. Other contributors' local processes and unpushed changes are unknown.
- Next action for development: check the current branch and working tree, then follow the assigned task. If asked to establish demo readiness, use the checks below and record actual outcomes. No feature work is assigned by this entry.

Replace stale status as work progresses. Keep one entry per active task here, including the owner and branch. Move finished tasks to the short history at the end.

## How to resume without repeating work

1. Read this handoff, [README.md](README.md), the task and any linked PR or issue. Check the current checkout from the repo root.

   ```sh
   git status --short --branch
   git log -5 --oneline
   git diff --stat
   git diff --cached --stat
   ```

2. Compare the recorded branch, revision and local edits with the files you will change. Inspect relevant untracked files too. If another branch has newer work, establish what has merged before reimplementing it. Preserve teammates' edits. Do not reset, stash, switch branches or force-push to clear a conflict.
3. Identify what is verified, what is still running and the next unfinished action. If a task overlaps someone else's work, coordinate before editing the same area. A local checkpoint is invisible to other clones until shared.
4. Checkpoint after meaningful milestones, before long commands, when blocked and before handing off. For read-only requests, report findings in chat without editing files. Follow the user's instructions for commits, pushes and PRs.

## Implementation map

GroupProof connects coding and non-coding contributions to evidence for faculty review. A warning is a reason to ask questions. Keep grading and misconduct decisions with faculty.

| Area | Where to start |
| --- | --- |
| App and UI | Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4 and Lucide. See src/app, src/components and src/types/domain.ts. |
| User flows | src/app/page.tsx, src/app/student, src/app/teacher and src/app/projects/[id]. Check route handlers under src/app/api as well as the UI. |
| Access | src/lib/auth/session.ts provides demo cookie sessions. Check roles and project access server-side. Keep student practice scoped to that student and teacher audit restricted to authorised teachers. |
| Storage | src/lib/db/sqlite.ts uses node:sqlite. Keep data access in src/lib/db/repository.ts. See src/lib/db/seed.ts before changing demo data. |
| Analytics | src/lib/domain/analytics.ts handles shared credit and activity. See redzone.ts for warnings and codes.ts for student and teacher codes. |
| AI | src/lib/ai/gemini.ts handles classification and viva questions. Preserve deterministic operation without GEMINI_API_KEY. Keep keys in local configuration and out of Git, logs and handoffs. |
| Tests | tests/groupproof.test.ts uses node:test and an in-memory database. Inspect tests/register-loader.mjs when diagnosing test loading. |

The seeded demo is **Smart Campus Energy Monitor**, with Aarav, Riya, Kabir and Rohan. See the README for demo codes. Keep teacher links separate from student membership. Treat presentation concepts as proposals until confirmed in code.

## Commands and repeat checks

Run npm commands from the repository root. Check [package.json](package.json) if scripts change. These are project commands, not a record of passing results.

| Operation | Check first and resume safely |
| --- | --- |
| Runtime | Check node --version and npm --version. Use a Node runtime that supports the project's built-in SQLite import. Probe with the command below if unsure. |
| Dependencies | Check package-lock.json, installed modules and npm ls --depth=0. Reuse a working install. For a fresh checkout with a matching lockfile, use npm ci. It replaces node_modules, so avoid rerunning it by default. |
| Development | Check the existing terminal, port and working directory. Reuse the correct server or run npm run dev, normally at http://localhost:3000. Never stop another project's server. |
| Data | Confirm DATABASE_PATH or the default data/groupproof.db before opening the app. Even GET /api/health calls ensureDemoSeeded(). Do not use it as a read-only probe of an uninitialised database. Never delete or reset existing data just to rerun the demo. |
| Validation | Use npm run typecheck, npm test and npm run build as appropriate. Coordinate builds with active development servers sharing .next. Record each result separately. |
| Long operations | Check the host, process, logs and outputs before restarting. If the command failed, record the cause and what changed before retrying. A process ID alone is insufficient across machines. |

```sh
node -e "require('node:sqlite')"
```

Reuse prior results only if the relevant inputs, environment and local edits still match. Rerun affected checks after changes. Distinguish attempted, running, passed, failed and skipped. Never assume a recorded command succeeded.

For a demo check, use disposable data. Confirm that a student can log invisible work and share credit, a different student can confirm or flag it, and a linked teacher can review the evidence. Check the practice and audit role boundaries, fallback viva flow and persistence after refresh. Record gaps without claiming untested behaviour works.

## Handoff format

Copy this under Current handoff for each active task. Keep it brief and omit irrelevant fields. Use real paths, dates with time zones and commit references. Never include credentials, student records or private feedback.

```markdown
### Task · owner · branch · date and time
- Status and base commit:
- Goal and acceptance check:
- Completed steps, changed paths and evidence:
- Commands already run, working directory and outcomes:
- Running job, host, start time, log and safe status check:
- Skipped checks or blocker:
- Decisions and reasons:
- Uncommitted work and where it exists:
- Do not repeat unless:
- Next exact action and expected result:
- Related PR or issue:
```

Before ending, verify the diff, update your own entry and preserve others' entries. State which changes are local, pushed or merged. For work spanning branches, use the team's shared issue or PR to point to the latest checkpoint. Merge the guide with the related changes through the normal review process. If you cannot share a checkpoint, include it in the closing response.

## Completed work

- 2026-12-19 · Repository review at 98a7fda. Established the implementation map and handoff procedure from source inspection. Runtime validation remains unverified.


## Mandatory Project Context Management

Before starting any development task:

1. Read AGENTS.md.
2. Read [PROGRESS.md](./PROGRESS.md).
3. Read [DECISIONS.md](./DECISIONS.md).
4. Inspect the current repository and Git status.
5. Identify completed, ongoing and pending tasks.
6. Resume from the latest verified checkpoint.

Do not repeat completed operations unless necessary.
Do not reverse previous technical decisions without
understanding their reasoning.

## Mandatory Documentation Updates

After every meaningful development milestone:

- Update PROGRESS.md with completed work, modified files,
  commands executed, test results and remaining tasks.

- Update DECISIONS.md whenever a significant technical
  or architectural decision is made.

- Update AGENTS.md only when architecture, development
  conventions or permanent instructions change.

- Preserve previous contributors' work and decisions.

- Before ending a development session, document the
  exact next actionable step.

- Never mark unverified functionality as completed.