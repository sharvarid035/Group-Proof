# GroupProof decision record

[Contributor instructions](./AGENTS.md) · [Current progress](./PROGRESS.md) · [Setup guide](./README.md)

This baseline reflects [main at 56361e4](https://github.com/sharvarid035/Group-Proof/commit/56361e4cbb1fdc4ace93b435fef525d70d9f634e), reviewed on 19 December 2026. The date records the review. Original adoption dates and decision makers are unknown. The trade-offs below explain the current design without attributing undocumented motives to the team.

## D001 · Keep faculty responsible for grading

**Status** — Project principle, documented in [AGENTS.md](./AGENTS.md).

GroupProof gives faculty evidence for a discussion. A warning, low commit count or missing record alone cannot establish misconduct or determine a grade. Keep supporting evidence available for review and allow contributors to explain gaps.

**Why it matters** — A student may have found a critical defect or conducted interviews without committing code. The interface should distinguish recorded activity from the quality of that work.

## D002 · Extend the existing Next.js application

**Status** — Implemented. See [package.json](./package.json) and [src/app](./src/app).

The repository uses Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4 and npm. The app includes its own API routes. Earlier planning material described Vite and Flask. Use the existing structure when continuing work.

**Trade-off** — The UI and API can share types and a local development command. A separate backend would add deployment and integration work. Revisit if a concrete workload requires another service.

## D003 · Keep persistence behind the repository layer

**Status** — Implemented. See [SQLite configuration](./src/lib/db/sqlite.ts), [repository](./src/lib/db/repository.ts) and [demo seed](./src/lib/db/seed.ts).

The app uses Node’s built-in SQLite module. The default local file is `data/groupproof.db`. Tests use an in-memory database. Keep data access behind the repository interface and keep local database files out of Git.

**Trade-off** — SQLite simplifies the local demo. Hosting with ephemeral storage or multiple writers needs a persistence review. A migration to a managed database has not been approved by this record.

## D004 · Keep AI optional

**Status** — Implemented architecture. See [Gemini service](./src/lib/ai/gemini.ts).

Use the existing Gemini adapter for classification and viva generation. Preserve deterministic behaviour without a key. Keep secrets server-side and clearly identify which mode produced a result.

**Trade-off** — The demo can run offline. A successful fallback test does not verify the live model. Record those results separately in [PROGRESS.md](./PROGRESS.md).

## D005 · Separate student practice and teacher audit

**Status** — Implemented design with demo authentication. See [session helper](./src/lib/auth/session.ts), [project API](./src/app/api/projects) and [tests](./tests/groupproof.test.ts).

Students practise on their own evidence. Linked teachers review contributions through the teacher workflow. Keep teacher links separate from student membership and enforce role and project scope on the server.

**Trade-off** — A demo session makes role switching easy. Before using real student data, review authentication, access control and privacy. End-to-end validation is tracked separately.

## D006 · Represent shared and less visible work

**Status** — Implemented in [analytics](./src/lib/domain/analytics.ts), [warning rules](./src/lib/domain/redzone.ts) and the [repository](./src/lib/db/repository.ts).

Preserve co-contributor attribution, peer confirmations, flags and non-coding categories. Explain the evidence behind workload and inactivity warnings. Keep thresholds in domain logic so the UI and reports use consistent rules.

**Trade-off** — Logged work can be incomplete. Review the underlying records before interpreting a warning. Add regression tests when changing credit calculations or thresholds.

## D007 · Public homepage at `/`, dedicated `/login` and `/register`, logo always links to `/`

- **Date / Status:** 2026-12-19 · Integration Foundation · Implemented
- **Problem:** Merging `origin/dyuthi`'s landing page at `/` with `origin/sharvari`'s logo link created a semantic conflict where unauthenticated redirects and sign-out pointed to `/` instead of `/login`.
- **Decision:** Keep `/` as the public GroupProof homepage (`Landing.tsx` + unified teal/neutral tokens + self-hosted `DM Sans` / `Instrument Serif`), move auth to `/login` and `/register`, redirect unauthenticated access and sign-out to `/login`, and enforce that every `<BrandLogo />` links to `/` without logging out. Provide a separate `Dashboard` nav link in `Navbar.tsx` for returning to `/student` or `/teacher`.
- **Files:** `src/components/BrandLogo.tsx`, `src/components/Navbar.tsx`, `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/app/student/page.tsx`, `src/app/teacher/page.tsx`, `src/app/projects/[id]/page.tsx`.

## D008 · Contribution credit units and Red Zone weighting contract

- **Date / Status:** 2026-12-19 · Integration Foundation · Implemented
- **Problem:** Existing `domainScores` applied `0.5` weight to co-contributors while `sharePercentage` and Red Zone overload (>60%) used unweighted authored counts only. Changing the Red Zone formula silently would break expected demo behavior and confuse comparisons.
- **Decision:** Standardize and document credit units in `CONTRIBUTION_WEIGHTS` (`src/types/assessment.ts`): `1.0` credit per primary authored entry, `0.5` credit per co-contributor / mentor shout-out. `ContributionBreakdownChart` renders stacked horizontal bars in weighted credits and displays **both** `weightedSharePercentage` and `authoredSharePercentage`. Existing `evaluateRedZones` keeps evaluating >60% against authored share until Developer 4 introduces configurable `RedZoneConfig.useWeightedShare`.
- **Files:** `src/types/assessment.ts`, `src/lib/domain/analytics.ts`, `src/components/contributions/ContributionBreakdownChart.tsx`.

## D009 · Scrypt password auth, DB-backed opaque sessions, and authorized faculty provisioning

- **Date / Status:** 2026-12-19 · Integration Foundation · Implemented
- **Problem:** Skeleton cookie auth stored raw unsigned `user.id`, allowed passwordless email takeover and arbitrary `teacher` role selection, and enumerated all users publicly.
- **Decision:** Use Node built-in `scryptSync` + per-user random salt + `timingSafeEqual` for password hashing, opaque 32-byte random session tokens stored as SHA-256 hashes in SQLite `sessions` (with expiry and revocation), and block legacy unenrolled accounts from silent login. Students always enroll as `student`. Faculty enrollment requires either `FACULTY_REGISTRATION_CODE` or a single-use email-bound token in `faculty_invites` (`npm run faculty:invite`). Fictional demo accounts (`is_demo = 1`) are accessible solely via `/api/auth/demo` when demo mode is explicitly enabled.
- **Files:** `src/lib/auth/password.ts`, `src/lib/auth/tokens.ts`, `src/lib/auth/session.ts`, `src/lib/db/repos/authRepo.ts`, `src/app/api/auth/*`.

## D010 · Versioned SQLite migrations and modular repository boundaries

- **Date / Status:** 2026-12-19 · Integration Foundation · Implemented
- **Problem:** Single-file DDL (`CREATE TABLE IF NOT EXISTS`) and monolithic `repository.ts` / `domain.ts` / `ProjectWorkspaceClient.tsx` would cause merge conflicts across four parallel developers.
- **Decision:** Retain SQLite (`node:sqlite`) and add a transactional migration runner (`schema_migrations`) with automatic `.bak.<timestamp>` backups before upgrading existing file DBs, version-range ownership (`001–099` foundation, `100–199` Dev 1, `200–299` Dev 2, `300–399` Dev 3, `400–499` Dev 4), split types under `src/types/*` (barrel-exported by `domain.ts`), split repos under `src/lib/db/repos/*`, and convert the project workspace into a 7-tab modular shell. Remove automatic demo reseeding from normal requests.
- **Files:** `src/lib/db/migrations/*`, `src/lib/db/sqlite.ts`, `src/lib/db/repos/*`, `src/types/*`, `src/components/workspace/ProjectWorkspaceClient.tsx`.

## D011 · Faculty academic classes, productivity contracts, and PostCSS override

- **Date / Status:** 2026-12-19 · Integration Foundation Extension · Implemented
- **Problem:** Faculty need to organize monitored projects by department, year, semester, division, batch, and course without asking students to duplicate projects. Four upcoming teacher productivity features (PDF reports, Smart Evaluation Queue, class-wide viva planning, evidence-backed assessment) need contracts before parallel work. `npm audit` reported 2 advisories from `next@15.5.31`'s nested `postcss@8.4.31`.
- **Decision:** Add migration `003_academic_classes` (`academic_classes`, `class_projects`), faculty-only `/api/classes/**` routes enforcing class ownership and project linkage, and class filtering/management inside `/teacher`. Add interface-only contracts in `src/types/productivity.ts` (Dev 3 owns `ClassVivaPlannerContract`; Dev 4 owns PDF Reports, Smart Evaluation Queue, and `FacultyAssessmentServiceContract`). Pin a non-breaking `"overrides": { "postcss": "8.5.35" }` in `package.json` to deduplicate against `@tailwindcss/postcss`'s patched PostCSS 8.5.35 (avoiding a breaking Next 16 upgrade).
- **Files:** `src/types/classes.ts`, `src/types/productivity.ts`, `src/lib/db/migrations/003_academic_classes.ts`, `src/lib/db/repos/classesRepo.ts`, `src/app/api/classes/**`, `src/app/teacher/page.tsx`, `src/components/TeacherDashboardClient.tsx`, `package.json`.

## Recording a new decision

Add an entry when a change affects architecture, data ownership, assessment rules, role boundaries or a durable team convention. Routine commands, bug fixes and test runs belong in [PROGRESS.md](./PROGRESS.md). Preserve earlier decisions and mark superseded entries with the replacement ID.

### D007 · Replace with the next decision title

- Date, owner and status (proposed, accepted, implemented or superseded)
- Problem and constraints
- Options considered and reasons for the choice
- Decision and consequences
- Relevant files, PR or tests
- Conditions for revisiting and any superseded decision ID
