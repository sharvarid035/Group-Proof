# GroupProof contributor guide

Read this before starting or resuming development. It applies to people and coding assistants across the repo. Read any nearer AGENTS.md for the files you touch.

## Current handoff

### Foundation Integration · `integration/groupproof-foundation` · 2026-12-19 +05:30
- **Status and base commit:** Branched from `origin/main` (`cecbe85`, which already contains `origin/sharvari` `69d2e95`). Selectively integrated `origin/dyuthi` (`be8b882`) landing page files while excluding `GroupProof.patch` and unintended `package-lock.json` edits.
- **Completed foundation:** Unified design system & `BrandLogo` (always links to `/`), `/login` & `/register` routes, scrypt password hashing + opaque DB-backed revocable sessions, authorized faculty provisioning, managed CSPRNG invite codes (expiry/revocation/max-uses), project-level roles (`leader`/`member`/mentor), confidential peer flag support, versioned SQLite migrations (`001`, `002`, `003` — out-of-order merge safe with duplicate-version guard & legacy backup), faculty academic class management (`academic_classes`, `class_projects`, `/api/classes/**`, Teacher Overview class filter), teacher productivity feature contracts (`src/types/productivity.ts`), modular types & repos, reorganized Teacher Overview (zero auto-displayed viva questions or AI calls), 7-tab Project Workspace, redesigned stacked horizontal `ContributionBreakdownChart`, targeted `postcss@8.5.35` override (**0 npm audit vulnerabilities**), ESLint 9, GitHub Actions CI, PR template, and shared test fixtures.
- **Uncommitted / local-only:** All integration work lives locally on `integration/groupproof-foundation` (not merged to `main`, not pushed).
- **Next exact action:** Team lead reviews `integration/groupproof-foundation`, approves merge to `main`, and assigns Developers 1–4 to their reserved module branches.

## Mandatory Project Context Management

Before starting any development task:
1. Read `AGENTS.md`, [PROGRESS.md](./PROGRESS.md), and [DECISIONS.md](./DECISIONS.md).
2. Check Git status, branch, and recent commits (`git status --short --branch`, `git log -5 --oneline`).
3. Preserve teammates' edits and decisions. Never reset, stash, switch branches, or force-push to clear a conflict.

## Architecture & Module Ownership

| Module | Owner | Owned Paths | Migration Range | Branch Prefix |
| --- | --- | --- | --- | --- |
| Foundation & Shared | Lead / Review Required | `src/types/core.ts`, `src/types/classes.ts`, `src/types/productivity.ts`, `src/types/domain.ts`, `src/lib/auth/`, `src/lib/security/`, `src/lib/db/sqlite.ts`, `src/lib/db/migrations/index.ts`, `src/lib/db/repos/classesRepo.ts`, `src/app/api/classes/**`, `src/components/Navbar.tsx`, `src/components/BrandLogo.tsx`, `src/components/workspace/ProjectWorkspaceClient.tsx`, `.github/` | `001–099` | `chore/foundation-*` |
| Contribution Intelligence | **Developer 1** | `src/types/contributions.ts`, `src/components/contributions/`, `src/app/api/projects/[id]/contributions/**`, `src/app/api/github/**` (planned), `src/lib/db/repos/contributionsRepo.ts` | `100–199` | `feat/contrib-*` |
| Project DNA | **Developer 2** | `src/types/dna.ts`, `src/components/dna/` (planned), `src/app/api/projects/[id]/dna/**` (planned), `src/app/api/projects/[id]/tasks/**` (planned), `src/lib/db/repos/dnaRepo.ts` (planned) | `200–299` | `feat/dna-*` |
| AI Viva | **Developer 3** | `src/types/viva.ts`, `src/components/VivaPanel.tsx`, `src/app/api/projects/[id]/viva/**`, `src/lib/ai/` (+ `ClassVivaPlannerContract` in `src/types/productivity.ts`) | `300–399` | `feat/viva-*` |
| Red Zone & Assessment | **Developer 4** | `src/types/assessment.ts`, `src/components/RedZoneBanner.tsx`, `src/components/ConsistencyTimeline.tsx`, `src/lib/domain/analytics.ts`, `src/lib/domain/redzone.ts` (+ PDF Reports, Smart Evaluation Queue & `FacultyAssessmentServiceContract` in `src/types/productivity.ts`) | `400–499` | `feat/assessment-*` |

**Protected shared files (require PR review):** `src/types/domain.ts`, `src/lib/auth/session.ts`, `src/lib/db/sqlite.ts`, `src/lib/db/migrations/index.ts`, `src/components/Navbar.tsx`, `src/components/BrandLogo.tsx`, `src/components/workspace/ProjectWorkspaceClient.tsx`, `package.json`, `next.config.ts`.

## Core Product Rules

- **Logo rule:** Every GroupProof brand logo always links to `/` (public homepage) without clearing the session. Signed-in users return to their workspace via the separate `Dashboard` link in `Navbar`.
- **Auth rule:** Protected routes redirect unauthenticated users to `/login`. Logout revokes the DB session and redirects to `/login`. Students cannot self-assign `teacher` role.
- **Faculty overview rule:** Never place auto-generated viva questions or trigger automatic LLM requests on `/teacher`.
- **Fairness rule:** Red Zone alerts, contribution counts, and AI viva prompts are faculty review aids only — never automatic grading or conclusive proof of misconduct.
- **No auto-seeding:** Normal requests (`/`, `/api/health`, `getCurrentSessionUser`) must never auto-seed demo data. Use `npm run seed:demo` or the explicit demo button when `GROUPPROOF_DEMO_MODE=true`.

## Commands (Windows PowerShell / Repo Root)

- Install: `npm ci`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Test (in-memory SQLite): `npm test`
- Build: `npm run build`
- Dev server: `npm run dev`
- Seed fictional demo DB: `npm run seed:demo`
- Issue faculty invite token: `npm run faculty:invite -- faculty@college.edu`

Requires Node.js `>=22.15.0` (built-in `node:sqlite` and ESM loader hooks).

## Mandatory Documentation Updates

After every meaningful milestone:
- Update `PROGRESS.md` with completed work, modified files, executed commands, actual results, and next exact step.
- Update `DECISIONS.md` for architecture, schema, auth, weighting, or role-boundary decisions.
- Never commit `.env*`, `data/*.db*`, `.patch` files, or private student data.
