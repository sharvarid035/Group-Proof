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

## Recording a new decision

Add an entry when a change affects architecture, data ownership, assessment rules, role boundaries or a durable team convention. Routine commands, bug fixes and test runs belong in [PROGRESS.md](./PROGRESS.md). Preserve earlier decisions and mark superseded entries with the replacement ID.

### D007 · Replace with the next decision title

- Date, owner and status (proposed, accepted, implemented or superseded)
- Problem and constraints
- Options considered and reasons for the choice
- Decision and consequences
- Relevant files, PR or tests
- Conditions for revisiting and any superseded decision ID
