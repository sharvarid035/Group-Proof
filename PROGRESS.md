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

**22 December 2026 (Pass 13) · branch `sharvari` (ahead 4) · Node v24.12.0** — Enhanced inline proof previews on Project Evidence Feed cards:
- [src/components/ActivityFeed.tsx](./src/components/ActivityFeed.tsx): Rendered **View Proof** on every evidence card plus direct **Download** (`download` attribute on `.docx`) / **Open** (`target="_blank" rel="noopener noreferrer"`) links for all `/proof/*`, `/proofs/*`, and `http(s)://` targets; added a clickable inline `<img src="/proof/iot-hardware-prototype.jpeg" />` thumbnail card for `hardware_observation` entries and an inline `.DOCX` file pill + **Citation Excerpt** block for `doc_citation` entries.
- Verified in both [src/lib/db/seed.ts](./src/lib/db/seed.ts) and persisted `data/groupproof.db` (`prj_demo_campus_showcase`) that `Breadboard LED & Sensor Circuit Bench Test` has `evidence_url = '/proof/iot-hardware-prototype.jpeg'` and `Energy Management in India — BEE, PAT/CCTS & Grid Notes` has `evidence_url = '/proof/energy-management-in-india.docx'`.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **16/16 passed**; `npm run build` → **exit 0** (11/11 pages); live `next start` probe verified `/projects/prj_demo_campus_showcase?tab=feed` renders the inline `<img src="/proof/iot-hardware-prototype.jpeg">`, `Hardware / IoT Preview`, `.DOCX` file pill (`energy-management-in-india.docx`), `Citation Excerpt`, `download="energy-management-in-india.docx"`, and **View Proof** actions.

**22 December 2026 (Pass 12) · branch `sharvari` (ahead 4) · Node v24.12.0** — Reseeded `prj_demo_campus_showcase` ONLY with the 4 requested real proof artifacts:
- [src/lib/db/seed.ts](./src/lib/db/seed.ts) & [scripts/seed-demo.mjs](./scripts/seed-demo.mjs): Added `reseedDemoShowcaseEvidence()` to clear all prior `contributions` rows for `prj_demo_campus_showcase` only (without creating a second project or altering any other project) and insert only the 4 target items (`https://github.com/sharvarid035/DataScience_cybercrime`, `/proof/energy-management-in-india.docx`, `/proof/iot-hardware-prototype.jpeg`, and `https://canva.link/4jz4v8qbu7xjbdm`). Invoked inside both `ensureDemoAccountsProvisioned()` and `scripts/seed-demo.mjs`.
- Executed `npm run seed:demo` against persisted `data/groupproof.db` and verified via SQLite query: `prj_demo_campus_showcase` has `4` contributions (`prj_semester_mini_demo` unchanged at `17`, no extra projects created).
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **16/16 passed**; `npm run build` → **exit 0** (11/11 pages); live `next start` probe verified `/proof/energy-management-in-india.docx` (`200`), `/proof/iot-hardware-prototype.jpeg` (`200`), `GET /api/projects/prj_demo_campus_showcase` (`count: 4` with exact 4 URLs), and `/projects/prj_demo_campus_showcase?tab=feed` (`Project Evidence Feed (4)`).

**22 December 2026 (Pass 11) · branch `sharvari` (ahead 4) · Node v24.12.0** — Upgraded evidence artifacts, Proof Inspector drawer, and AI Viva alignment:
- [src/types/contributions.ts](./src/types/contributions.ts) & [src/lib/security/validation.ts](./src/lib/security/validation.ts): Extended `EvidenceType` / `EVIDENCE_TYPE_META` with `github_commit`, `doc_citation`, `design_link`, and `hardware_observation` (all 13 deliverable + invisible-work categories validated via `isValidEvidenceType`), and added `isSafeLocalProofPath` / `isSafeEvidenceReference` / `sanitizeEvidenceUrl` support for `/proofs/*` and `/proof/*` paths alongside `http(s)://`. Updated [src/app/api/projects/[id]/contributions/route.ts](./src/app/api/projects/[id]/contributions/route.ts), [ContributionForm.tsx](./src/components/ContributionForm.tsx), [ContributionBreakdownChart.tsx](./src/components/contributions/ContributionBreakdownChart.tsx), and [VivaPanel.tsx](./src/components/VivaPanel.tsx).
- `public/proofs/` & [src/lib/db/seed.ts](./src/lib/db/seed.ts): Exposed `/proofs/energy-management-in-india.docx` and `/proofs/iot-hardware-prototype.jpg` from `public/proofs/` and seeded all 4 real demo proof artifacts (`DataScience_cybercrime Repository & Analysis Pipeline`, `Energy Management in India — BEE, PAT/CCTS & Grid Notes`, `Project Visual Deck & Wireframes (Canva)`, and `Breadboard LED & Sensor Circuit Bench Test`) in both `prj_semester_mini_demo` and `prj_demo_campus_showcase`.
- [src/lib/domain/proofMetadata.ts](./src/lib/domain/proofMetadata.ts) & [ActivityFeed.tsx](./src/components/ActivityFeed.tsx): Added crisp type pills (`GitHub`, `.DOCX`, `Canva`, `Hardware / IoT`, etc.), `"Sample Verified Demo Evidence"` badges on seeded artifacts, `Open` / `Download` actions, and a slide-over **Proof Inspector** drawer displaying inline breadboard photo previews + circuit bench notes, `.DOCX` BEE/PAT/CCTS excerpt citations, and GitHub/Canva metadata.
- [src/lib/ai/gemini.ts](./src/lib/ai/gemini.ts) & [tests/groupproof.test.ts](./tests/groupproof.test.ts): Aligned classifier rules plus Student Practice & Teacher Audit Viva prompts/fallbacks to reference the seeded artifact types and titles.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **16/16 passed**; `npm run build` → **exit 0** (11/11 pages); live `next start` smoke check verified `/proofs/energy-management-in-india.docx` (`200`, `18293 B`), `/proofs/iot-hardware-prototype.jpg` (`200`, `141094 B`), `/projects/prj_semester_mini_demo?tab=feed` (all 4 titles, `Sample Verified Demo Evidence`, `View Proof`), and `POST /api/projects/prj_semester_mini_demo/viva/audit` referencing the seeded `.docx` and breadboard bench test artifacts.

**21 December 2026 (Pass 10) · branch `sharvari` (ahead 4) · Node v24.12.0** — Added an optional, viewport-clamped 4-step **First-Visit Product Tour**:
- [FirstVisitTour.tsx](file:///C:/Users/SHARVARI/OneDrive/Documents/WCE/src/components/FirstVisitTour.tsx) (new): Non-blocking spotlight cutout + floating Teal & Slate popover with 4 concise steps (**Group-Proof Logo & Home**, **Sign In & Quick Demo**, **Dashboard Role Chooser**, **5-Tab Project Workspace**), step dots, `Back` / `Next` / `Done` controls, clear `Skip tour` button, `Esc` dismissal, smooth scroll for off-screen targets, and resize/scroll-aware viewport clamping.
- [Landing.tsx](file:///C:/Users/SHARVARI/OneDrive/Documents/WCE/src/app/Landing.tsx): Auto-triggers the tour only when `localStorage` key `groupproof_tour_seen_v1` is unset, attaches `data-tour-id` attributes (`tour-logo`, `tour-signin`, `tour-dashboard`, `tour-workspace`), and exposes a footer **Take Quick Tour** replay button.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **15/15 passed**; `npm run build` → **exit 0** (11/11 pages); live `next start` probe verified `/` renders `Take Quick Tour` and all 4 `data-tour-id` targets.

**21 December 2026 (Pass 9) · branch `sharvari` (ahead 4) · Node v24.12.0** — Refined the Contribution Distribution chart and Quick Demo student selector:
- [ContributionBreakdownChart.tsx](./src/components/contributions/ContributionBreakdownChart.tsx): Replaced native `<select>` filters with custom `FilterDropdown` listbox triggers (`aria-haspopup="listbox"`), softened bars into `rounded-full` gradient-sheen segments with shadow depth and hover elevation, stripped all numeric counts/credits/percentages from legend dots, bar segments, and member headers, replaced empty states with `"No contributions logged yet"`, and removed the bottom `Unit formula (D008)` note while keeping hover tooltips and Click-to-Verify Evidence Provenance.
- [LoginClient.tsx](./src/components/LoginClient.tsx): Removed the bottom `Teammates:` row from Quick Demo Access and turned **Try as Student** into an expandable 4-card picker (`Aarav Mehta`, `Riya Nair`, `Kabir Sharma`, `Rohan Kulkarni`) that logs directly into each student's `/student` session via `/api/auth/demo`, while keeping **Try as Teacher** one-click alongside it.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **15/15 passed**; `npm run build` → **exit 0** (11/11 pages); live `next start` smoke check against temporary seeded SQLite verified `/login` (`TryStudent=true`, `TryTeacher=true`, `HasTeammatesRow=false`), `POST /api/auth/demo` (`200 OK` for `rohan@demo.groupproof.local`), and `/projects/prj_semester_mini_demo` (`chartTitle=true`, `hasUnitFormula=false`, `hasCreditsText=false`, `hasListbox=true`, `hasNativeSelect=false`).

**21 December 2026 (Pass 8) · branch `sharvari` (ahead 4) · Node v24.12.0** — Fixed the split-screen left image height gap in [LoginClient.tsx](./src/components/LoginClient.tsx) and [RegisterClient.tsx](./src/components/RegisterClient.tsx) by adding `items-stretch` on the outer flex container, `lg:h-auto lg:min-h-screen self-stretch` on the left panel (overriding `h-48 sm:h-56` on desktop), and `object-cover object-center` on `public/signup.jpg`.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **15/15 passed**; `npm run build` → **exit 0** (11/11 pages).

**21 December 2026 (Pass 7) · branch `sharvari` (ahead 4) · Node v24.12.0** — Removed Sign Up entry points, placed **Sign In** alongside **Dashboard** in top-right headers, and built `/dashboard` role chooser with strict session replacement:
- Removed floating bottom-right Sign In/Sign Up cluster and all Sign Up links from [Landing.tsx](./src/app/Landing.tsx), [Navbar.tsx](./src/components/Navbar.tsx), and [LoginClient.tsx](./src/components/LoginClient.tsx). Redirected [register/page.tsx](./src/app/register/page.tsx) and [signup/page.tsx](./src/app/signup/page.tsx) cleanly to `/login` so prior sessions never auto-enter dashboards.
- Placed **Sign In** (`/login`) directly alongside **Dashboard** (`/dashboard`) in both [Landing.tsx](./src/app/Landing.tsx) and [Navbar.tsx](./src/components/Navbar.tsx) next to `ThemeToggle`.
- Created `/dashboard` ([dashboard/page.tsx](./src/app/dashboard/page.tsx) + [DashboardChooserClient.tsx](./src/components/DashboardChooserClient.tsx)) offering **Log in as Teacher** (`Prof. Ananya Deshmukh` demo or faculty credentials) and **Log in as Student** (reveals **Aarav Mehta**, **Riya Nair**, **Kabir Sharma**, or student credentials).
- Updated [demo/route.ts](./src/app/api/auth/demo/route.ts) (`demoEmail` support + `revokeCurrentSession()`) and [session/route.ts](./src/app/api/auth/session/route.ts) (`revokeCurrentSession()`) so switching between Teacher and Student revokes prior DB sessions before issuing a new cookie.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **15/15 passed**; `npm run build` → **exit 0** (11/11 pages).
- Live HTTP smoke test (`next start -p 3191`, disposable temp SQLite DB) → verified `/` has no Sign Up / floating bar and has `Sign In` + `Dashboard` in header, `/login` has no Sign Up, `/register` redirects `307 -> /login` even when authenticated, selecting Riya opens `/student` as Riya Nair, switching to Teacher revokes Riya's old token (`401`) and opens `/teacher` as Prof. Ananya Deshmukh, and navigating to `/` keeps the active session intact. Live Light/Dark browser visual click-through remains unverified in an interactive browser.

**21 December 2026 (Pass 6) · branch `sharvari` (ahead 4) · Node v24.12.0** — Hardened the Sign Up validation and dataset-lookup flow across `/register`, `/signup`, `/login`, and `/api/auth/register`:
- Preserved selected role query parameter across [LoginClient.tsx](./src/components/LoginClient.tsx) → [register/page.tsx](./src/app/register/page.tsx) and [signup/page.tsx](./src/app/signup/page.tsx), plus email/role carry-over back to [login/page.tsx](./src/app/login/page.tsx).
- Updated [register/route.ts](./src/app/api/auth/register/route.ts) to normalize name whitespace and lowercase email, validate password strength (`8–128` chars), query existing users before consuming faculty invites, run constant-time `scrypt` verification on existing records without overwriting or leaking data, and return `409 Conflict` (`"An account with this email already exists. Sign in instead."`, `code: "EMAIL_EXISTS"`, `field: "email"`).
- Updated [RegisterClient.tsx](./src/components/RegisterClient.tsx) with client + server field-level validation (`aria-live="polite"`, rose focus rings, inline password helper text), loading spinner + double-submit guard, and one-click `Go to Sign In →` link carrying the normalized email on `409` conflict.
- Added regression test in [groupproof.test.ts](./tests/groupproof.test.ts).
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **15/15 passed**; `npm run build` → **exit 0** (12/12 pages).
- Live HTTP smoke test (`next start -p 3193`, disposable temp SQLite DB) → verified `/signup?role=teacher` preselecting Teacher, `400` field error on short password, `201` normalized creation, `409` duplicate email conflict without credential overwrite, and `/login?email=...` prefill.

**21 December 2026 (Pass 5) · branch `sharvari` (ahead 4) · Node v24.12.0** — Added fixed low-opacity desk/laptop background with teal gradient wash across internal pages only (`/student`, `/teacher`, `/projects/[id]`):
- Created [InternalBackdrop.tsx](./src/components/InternalBackdrop.tsx) rendering `public/banner.png` (`fixed inset-0 -z-10 pointer-events-none bg-cover bg-center bg-no-repeat opacity-[0.12] dark:opacity-[0.10]`) beneath the Light/Dark teal gradient wash (`from-teal-50/85 via-teal-100/75 to-white/90` / `dark:from-slate-950/90 dark:via-teal-950/80 dark:to-slate-950/92`).
- Wired `InternalBackdrop` into [StudentHubClient.tsx](./src/components/StudentHubClient.tsx), [TeacherDashboardClient.tsx](./src/components/TeacherDashboardClient.tsx), and [ProjectWorkspaceClient.tsx](./src/components/workspace/ProjectWorkspaceClient.tsx) inside `relative isolate` wrappers, and updated foreground cards to `bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm` across internal components. Left `/`, `/login`, and `/register` untouched.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **14/14 passed**; `npm run build` → **exit 0** (12/12 pages).
- Live HTTP smoke test (`next start -p 3194`) → verified `PUBLIC_PAGES_NO_BACKDROP: True`, `STUDENT_BACKDROP: True`, `WORKSPACE_BACKDROP: True`, and `TEACHER_BACKDROP: True`.

**21 December 2026 (Pass 4) · branch `sharvari` (ahead 4) · Node v24.12.0** — Overhauled all internal GroupProof pages (`/student`, `/teacher`, `/projects/[id]`, and inner cards/modals/forms) to match the Teal & Slate aesthetic, streamlined Project Workspace tabs to 5 tabs, and tightened contribution-specific AI Viva generation:
- Applied soft slate-teal backgrounds (`from-teal-50/50 via-slate-50 to-white` / `dark:from-slate-950 dark:via-teal-950/20 dark:to-slate-950`), deep teal-to-emerald gradient header banners (`from-teal-700 via-teal-600 to-emerald-600`) with translucent badges, and `rounded-2xl` elevated cards across [StudentHubClient.tsx](./src/components/StudentHubClient.tsx), [TeacherDashboardClient.tsx](./src/components/TeacherDashboardClient.tsx), [ProjectWorkspaceClient.tsx](./src/components/workspace/ProjectWorkspaceClient.tsx), [ContributionForm.tsx](./src/components/ContributionForm.tsx), [ActivityFeed.tsx](./src/components/ActivityFeed.tsx), [ContributionBreakdownChart.tsx](./src/components/contributions/ContributionBreakdownChart.tsx), [ConsistencyTimeline.tsx](./src/components/ConsistencyTimeline.tsx), [RedZoneBanner.tsx](./src/components/RedZoneBanner.tsx), [CreateProjectWizard.tsx](./src/components/CreateProjectWizard.tsx), [Navbar.tsx](./src/components/Navbar.tsx), and [ThemeToggle.tsx](./src/components/ThemeToggle.tsx).
- Decluttered [ProjectWorkspaceClient.tsx](./src/components/workspace/ProjectWorkspaceClient.tsx) to strictly 5 tabs (`Overview`, `Log Evidence`, `Project Evidence Feed`, `AI Viva`, `Team & Settings`), removing `Tasks & Milestones`, `Project DNA`, and `Team Health`. Added search filtering to [ActivityFeed.tsx](./src/components/ActivityFeed.tsx).
- Updated [gemini.ts](./src/lib/ai/gemini.ts) and [VivaPanel.tsx](./src/components/VivaPanel.tsx) so Viva prompts strictly cite logged contribution titles, descriptions, domains, and URLs with numbered cards, `Triggered by:` teal badges, and no generic fallback questions when 0 contributions exist.
- `npm run lint` → **exit 0**; `npm run typecheck` → **exit 0**; `npm test` → **14/14 passed**; `npm run build` → **exit 0** (12/12 pages).
- Live HTTP smoke test (`next start -p 3195`, disposable temp SQLite DB) → verified `/student` and `/teacher` gradient banners, exact 5-tab workspace navigation (old 3 tabs absent), and `4/4` contribution-grounded student viva prompts.

**21 December 2026 (Pass 3) · branch `sharvari` (ahead 4) · Node v24.12.0** — Redesigned the Group-Proof homepage ([Landing.tsx](./src/app/Landing.tsx)) into a two-section editorial flow matching the Teal & Slate Light/Dark theme:
- Top banner hero using [banner.png](./public/banner.png) (note: workspace asset is `.png` rather than `.jpg`) with deep teal-slate gradient overlay, `Group-Proof` display heading, `Every role counts. Every effort shows.` tagline, concise description, 3 pillar pills (`Code & Docs`, `Peer Proof`, `Fair Viva`), and a curved SVG wavy divider matching `#f6f7f5` / `#0b100f`.
- Second section with [team-illustration.png](./public/team-illustration.png) + soft teal circular backdrop glow on the left, and `"See all the work, not just the commits."` + story + 2×2 feature grid (`Multi-Domain Evidence`, `Invisible Work`, `Red Zone Alerts`, `Role-Separated Viva`) on the right.
- Preserved minimal navbar (`public/logo.png` + theme toggle + Sign In/Sign Up, zero center tabs), FAQ accordion, footer with `pb-28` clearance, and floating bottom-right Sign In / Sign Up cluster with hover tooltips.
- `npm run lint` → **exit 0** (0 errors, 0 warnings); `npm run typecheck` → **exit 0**; `npm test` → **14/14 passed**; `npm run build` → **exit 0** (12/12 pages).
- Live HTTP verification (`next start -p 3196`) → confirmed `/banner.png` (`200`), `/team-illustration.png` (`200`), `/logo.png`, hero copy, 3 pillar pills, pull quote, 2×2 grid, and hover tooltips in rendered HTML.

**21 December 2026 (Pass 2) · branch `main` (base `ca33a74`) · Node v24.12.0** — Fixed demo account provisioning on upgraded v1 SQLite databases, redesigned Sign In / Sign Up right panel in Teal & Slate, and resolved landing page logo/tagline/footer-overlap issues:
- Added `ensureDemoAccountsProvisioned()` in [seed.ts](./src/lib/db/seed.ts) and invoked it in [demo/route.ts](./src/app/api/auth/demo/route.ts) so `/api/auth/demo` provisions `is_demo = 1` Student & Teacher accounts plus a concise 4-member/5-log showcase project (`prj_demo_campus_showcase`, 1 Overload Red Zone) even when `demo_seed_v1_applied` was previously marked `skipped_existing_data`. Added regression test in [groupproof.test.ts](./tests/groupproof.test.ts).
- Updated [LoginClient.tsx](./src/components/LoginClient.tsx) and [RegisterClient.tsx](./src/components/RegisterClient.tsx) right panels with a subtle radial teal/slate mesh background, elevated rounded card, inline field icons (`User`, `Mail`, `Lock`, `KeyRound`), segmented Student/Teacher selector, teal-gradient primary button, and pill-style Quick Demo Access controls.
- Updated [BrandLogo.tsx](./src/components/BrandLogo.tsx) to render `public/logo.png` cleanly across all headers (`/` included), removed the duplicate hero tagline sentence in [Landing.tsx](./src/app/Landing.tsx), and increased footer bottom padding (`116px`) in [landing.module.css](./src/app/landing.module.css) so the floating bottom-right Sign In / Sign Up buttons clear `Enter GroupProof ->`.
- `npm run lint` (`eslint .`) → **exit 0** (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`) → **exit 0**
- `npm test` → **14/14 passed, 0 failed, 0 skipped**
- `npm run build` (`next build`) → **exit 0** (12/12 pages + all API routes built)
- Live HTTP smoke test (`next start -p 3197`, disposable copy of `data/groupproof.db`) → verified `src="/logo.png"` on `/`, single hero tagline, `POST /api/auth/demo` for `student` (`Aarav Mehta`, `prj_demo_campus_showcase`, `redZones=1`, `student_practice` `q=4`) and `teacher` (`Prof. Ananya Deshmukh`, `teacher_audit` `assessments=4`).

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
