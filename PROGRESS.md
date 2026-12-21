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

**21 December 2026 · branch `main` (base `ca33a74`) · Node v24.12.0** — Refined frontend polish, auth split-screen UX, hover/micro-interactions, and judge-ready demo access while preserving backend logic and database schemas:
- Cleaned up landing header in [Landing.tsx](./src/app/Landing.tsx) and [landing.module.css](./src/app/landing.module.css) (removed top-center `How it works` / `Sample record` / `FAQ` tabs and mobile drawer, kept `<BrandLogo />` left and `<ThemeToggle />` + `Sign In` / `Sign Up` right).
- Updated [BrandLogo.tsx](./src/components/BrandLogo.tsx) to render `public/logo.png` + wordmark linking to `/` without clearing sessions.
- Added bottom-right floating `Sign In` (`/login`) and `Sign Up` (`/register`) buttons with hover/focus tooltips (`"Sign in if you already have an account"` and `"Sign up if you want to create a new account"`), and updated tagline to `"Every role counts. Every effort shows."`.
- Redesigned [LoginClient.tsx](./src/components/LoginClient.tsx) and [RegisterClient.tsx](./src/components/RegisterClient.tsx) (plus `/signup` redirect in [signup/page.tsx](./src/app/signup/page.tsx)) with 50/50 split-screen layout displaying `public/signup.jpg`, role toggle, password visibility toggle, and one-click `Try as Student` / `Try as Teacher` demo buttons backed by [demo/route.ts](./src/app/api/auth/demo/route.ts) and [validation.ts](./src/lib/security/validation.ts) (enabled unless `GROUPPROOF_DEMO_MODE=false`).
- Upgraded hover states, focus rings, and tactile press micro-interactions (`active:scale-[0.98]`, `transition-all duration-200`) across [Landing.tsx](./src/app/Landing.tsx), [Navbar.tsx](./src/components/Navbar.tsx), [ThemeToggle.tsx](./src/components/ThemeToggle.tsx), [StudentHubClient.tsx](./src/components/StudentHubClient.tsx), [TeacherDashboardClient.tsx](./src/components/TeacherDashboardClient.tsx), [ActivityFeed.tsx](./src/components/ActivityFeed.tsx), and [ProjectWorkspaceClient.tsx](./src/components/workspace/ProjectWorkspaceClient.tsx).
- `npm run lint` (`eslint .`) → **exit 0** (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`) → **exit 0**
- `npm test` (in-memory + temp SQLite DB) → **13/13 passed, 0 failed, 0 skipped** (`foundation.test.ts` + `groupproof.test.ts`)
- `npm run build` (`next build`) → **exit 0** (12/12 pages + all API routes built)
- Live HTTP smoke test (`next start -p 3198`, disposable temp SQLite DB) → verified `/`, `/login`, `/register`, `/api/health`, `POST /api/auth/demo` (`{ role: "student" }` & `{ role: "teacher" }`), `/api/projects`, student `/viva/practice` (`200`), student `/viva/audit` (`403`), and teacher `/viva/audit` (`200`). Note: `session.ts` sets `Secure` on cookies when `NODE_ENV=production`, so local `next start` tests should use `http://localhost` (or `npm run dev`). Live interactive browser click-through remains unverified in this environment.

**19 December 2026 · branch `integration/groupproof-foundation` (extension) · Node v24.21.0** — Added faculty academic class management (`003_academic_classes`, `src/types/classes.ts`, `src/lib/db/repos/classesRepo.ts`, `/api/classes/**`, Teacher Dashboard `Classes` tab & class filter without duplicating student registrations), interface-only teacher productivity contracts (`src/types/productivity.ts`), duplicate-version migration guard + out-of-order migration tests, and surgical `"overrides": { "postcss": "8.5.35" }` in `package.json`.
- `npm audit` → **0 vulnerabilities** (`postcss` deduplicated to `8.5.35` under `next@15.5.31`, no major bump)
- `npm run lint` (`eslint .`) → **exit 0** (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`) → **exit 0**
- `npm test` (in-memory + disposable temp upgrade DB) → **13/13 passed, 0 failed, 0 skipped**
- `npm run build` (`next build`) → **exit 0** (11/11 pages + all API routes including `/api/classes` and `/api/classes/[id]/projects`)
- Live HTTP E2E smoke test (`http://localhost:3000`, disposable temp SQLite DB) → **15/15 passed** (`schemaVersion=3`, non-seeding health/homepage, unauth redirects to `/login`, student 403 on `/api/classes`, faculty class creation & project linking without duplication, teacher overview class filter & zero auto viva questions, unlink, unauthorized teacher register 403, student `/viva/audit` 403, `javascript:` URL 400, logout revocation 401).
- **Browser visual verification:** Both `browser` subagent (`DevToolsActivePort` ENOENT) and isolated headless Chrome CLI (`chrome.exe --headless=new --screenshot`, exit 1 with no image output in this non-interactive sandbox) were unable to capture screenshots; exact manual verification steps provided in report. No screenshots fabricated.

**19 December 2026 · branch `integration/groupproof-foundation` (base `cecbe85`) · Node v24.21.0** — Selectively integrated `origin/dyuthi` (`be8b882`) landing page files (excluding `GroupProof.patch` and `package-lock.json` edits), unified design tokens & `BrandLogo` (always linking to `/`), implemented `/login` & `/register` with `scrypt` password hashing, opaque DB-backed revocable sessions, authorized faculty provisioning, managed CSPRNG invite codes, project-level roles (`leader`/`member`/mentor), confidential peer flag filtering, versioned SQLite migrations (`001`, `002`) with backup-on-upgrade, modular `src/types/*` and `src/lib/db/repos/*`, reorganized Teacher Overview (zero auto viva questions/AI calls), 7-tab Project Workspace, redesigned stacked horizontal `ContributionBreakdownChart`, ESLint 9, GitHub Actions CI, PR template, and shared test fixtures.
- `npm ci` → **exit 0**
- `npm run lint` (`eslint .`) → **exit 0** (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`) → **exit 0**
- `npm test` (in-memory SQLite) → **11/11 passed, 0 failed, 0 skipped** (`foundation.test.ts` + `groupproof.test.ts`)
- `npm run build` (`next build`) → **exit 0** (10/10 pages + all API routes)
- Live HTTP E2E smoke test (`http://localhost:3000`, disposable temp SQLite DB, `GROUPPROOF_DEMO_MODE=true`) → **21/21 passed** (health non-seeding, `/` landing render, `/student` & `/teacher` unauth redirects to `/login`, no user enumeration, unauthorized teacher rejection, student registration, demo login, `/viva/audit` 403 for student, `/viva/practice` deterministic output, `javascript:` URL & unlisted domain rejection, `/teacher` free of auto viva questions, 7-tab `/projects/[id]` render, session revocation 401, authorized faculty registration).
- **Interactive Chrome browser verification:** Blocked in this environment (`DevToolsActivePort` not found — Chrome remote debugging not enabled). Visual screenshots remain pending manual/browser verification once Chrome remote debugging is enabled.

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
