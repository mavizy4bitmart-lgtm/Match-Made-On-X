# CLAUDE.md: Project Rules for SeriousMatch

## Project Summary

A dating web app for people ready for marriage-oriented relationships, open to all faiths and worldviews. Read `README.md` first for context.

## Tech Stack

- Next.js (App Router) + TypeScript (strict mode)
- PostgreSQL + Prisma ORM
- Auth.js for authentication
- Vitest for unit tests, Playwright for end-to-end tests
- ESLint + Prettier

## How We Work

1. **Plan first.** For any new feature, propose a plan and wait for approval before writing code.
2. **Small slices.** One feature or fix per change. Keep diffs small and reviewable.
3. **Tests required.** Every feature ships with tests. Run them before saying a task is done.
4. **Explain trade-offs.** When there are multiple valid approaches, briefly list them and recommend one with reasons.
5. **Log decisions.** Add meaningful design choices to `docs/decisions.md` (what, why, alternatives).
6. **Ask when unsure.** Don't guess at requirements. Ask.

## Code Style

- TypeScript strict; no `any` unless justified in a comment
- Small, single-purpose functions; clear names over clever ones
- Validate all external input (use Zod or similar) on the server
- Handle errors explicitly; never swallow them silently
- Comments explain *why*, not *what*

## Security & Privacy (Non-Negotiable)

- Never store plain-text passwords; use a vetted hashing library (argon2 or bcrypt via Auth.js)
- Never commit secrets. Use `.env`; keep `.env.example` with placeholders only
- Treat faith, beliefs, location, and relationship intent as sensitive data
- Collect only the data we need; support account and data deletion
- Authorize every request on the server: users may only access their own data and their mutual matches
- Rate-limit login, messaging, and reporting endpoints
- Never log personal data or tokens

## Matching & Fairness Rules

- Faith and worldview are user-chosen matching inputs, never inferred or assumed
- No religion or belief is ranked above another in the matching logic
- Matching logic must be deterministic, documented, and unit tested

## Git Rules

- Commit after each working slice with a clear message (e.g., `feat: add email verification flow`)
- Use feature branches for larger work; keep `main` passing CI
- Never force-push to `main`

## Commands

```bash
npm run dev        # start dev server
npm run test       # run unit tests
npm run lint       # lint code
npm run build      # production build
npx prisma migrate dev   # apply DB migrations
```

## Definition of Done

- [ ] Code works and is type-safe
- [ ] Tests written and passing
- [ ] Lint passes
- [ ] No secrets or personal data committed
- [ ] Decision logged if a notable trade-off was made
- [ ] Committed with a clear message
