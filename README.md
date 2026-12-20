# GroupProof — Fair Contribution Evidence & Viva Review Platform

**GroupProof** is an academic group-project contribution intelligence and fair assessment platform built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, SQLite (`node:sqlite`), and optional Google Gemini AI (with deterministic fallback).

---

## Local Startup (Windows PowerShell)

Requires **Node.js >= 22.15.0** (verified locally on `v24.21.0`).

```powershell
# 1. Install locked dependencies
npm ci

# 2. Create local environment file
Copy-Item .env.example .env.local
# Optional: set GEMINI_API_KEY, GROUPPROOF_DEMO_MODE=true, FACULTY_REGISTRATION_CODE=...

# 3. Optional: seed the fictional Smart Campus Energy Monitor demo project
npm run seed:demo

# 4. Run quality checks
npm run lint
npm run typecheck
npm test
npm run build

# 5. Start development server
npm run dev
# Open http://localhost:3000
```

### Demo Environment Codes (Fictional Data Only)
When `GROUPPROOF_DEMO_MODE=true` (default in local dev; disabled in production unless explicitly enabled):
- **Student Invite Code:** `GP-4829` (Aarav — Team Leader, Riya, Kabir, Rohan)
- **Teacher Share Code:** `TCH-9012` (Prof. Ananya Deshmukh — Authorized Faculty Mentor)

### Authorized Faculty Provisioning
To register a real faculty account on `/register`, either:
1. Set `FACULTY_REGISTRATION_CODE` (min 8 chars) in `.env.local`, **or**
2. Issue a single-use email-bound token:
   ```powershell
   npm run faculty:invite -- professor@college.edu
   ```

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public GroupProof homepage with interactive sample record & FAQ |
| `/login` | Credential sign-in (and fictional demo switcher when demo mode is enabled) |
| `/register` | Student registration & authorized faculty provisioning |
| `/student` | Student dashboard (projects, create wizard, `GP-` join) |
| `/teacher` | Faculty monitoring dashboard (zero auto-displayed viva questions or AI calls) |
| `/projects/[id]` | Modular 7-tab workspace (`Overview`, `Contributions`, `Tasks & Milestones`, `Project DNA`, `AI Viva`, `Team Health`, `Team & Settings`) |

Every GroupProof brand logo links to `/` without logging the user out. Use the **Dashboard** link in the navbar to return to `/student` or `/teacher`.

---

## Architecture & Module Layout

- `src/types/` — Focused contracts: `core.ts`, `contributions.ts`, `dna.ts`, `viva.ts`, `assessment.ts` (barrel-exported by `domain.ts`)
- `src/lib/auth/` — `password.ts` (scrypt), `tokens.ts` (CSPRNG tokens & 8-char invite codes), `session.ts` (DB-backed cookie sessions & role/project guards)
- `src/lib/security/` — `validation.ts` (`http`/`https` URL check, domain allowlist, length caps), `rateLimit.ts`
- `src/lib/db/migrations/` — Transactional versioned SQLite migrations (`001_initial_schema`, `002_auth_roles_invitations`)
- `src/lib/db/repos/` — Modular repos (`authRepo.ts`, `projectsRepo.ts`, `contributionsRepo.ts`) behind `repository.ts`
- `src/lib/ai/gemini.ts` — Gemini REST adapter (`x-goog-api-key` header, prompt delimiters, output validation) + deterministic fallback
- `src/lib/testing/fixtures.ts` — Shared fictional fixtures for isolated module testing
- `src/components/contributions/ContributionBreakdownChart.tsx` — Stacked horizontal domain contribution chart with click-to-verify evidence provenance

See [AGENTS.md](./AGENTS.md), [DECISIONS.md](./DECISIONS.md), and [PROGRESS.md](./PROGRESS.md) for contributor workflows, decision history, and verification logs.
