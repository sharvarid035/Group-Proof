## Summary
- What changed and why:
- Related module / developer (`foundation` | `dev1-contrib` | `dev2-dna` | `dev3-viva` | `dev4-assessment`):
- Migration versions added (if any — check allocation in `AGENTS.md`):

## Verification
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Manual browser check (light + dark mode, mobile + desktop)

## Checklist
- [ ] No secrets, `.env*`, or `data/*.db` files committed
- [ ] No unintended `package-lock.json` churn or `.patch` files committed
- [ ] Server-side role & project access checks enforced on new API routes
- [ ] Protected shared files reviewed with team lead if touched
- [ ] `PROGRESS.md` / `DECISIONS.md` updated where appropriate
