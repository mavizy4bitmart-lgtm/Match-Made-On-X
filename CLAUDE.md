# CLAUDE.md: Project Rules for SeriousMatch

## Project Summary

A dating web app for adults ready for marriage-oriented relationships, open to every faith, culture, and worldview, worldwide. Read `README.md` first for context.

## Tech Stack

- Next.js (App Router) + TypeScript (strict mode)
- PostgreSQL + Prisma ORM (local database via `docker compose`)
- Better Auth for authentication
- Zod for input validation
- Vitest for unit tests, Playwright for end-to-end tests
- ESLint + Prettier

## Project Structure

<!-- Fill in after the project is set up, e.g. where routes, components, server logic, and tests live. -->

## How We Work

1. **Plan first.** For any new feature, propose a plan and wait for my approval before writing code.
2. **Small slices.** One feature or fix per change. Keep diffs small and reviewable.
3. **Tests required.** Every feature ships with tests. Run them before saying a task is done.
4. **Explain trade-offs.** When there are multiple valid approaches, list them briefly and recommend one with reasons.
5. **Log decisions.** Add meaningful design choices to `docs/decisions.md` (what, why, alternatives considered).
6. **Ask when unsure.** Don't guess at requirements.
7. **No new dependencies without asking.** Name the package and why it's needed.
8. **Don't cheat to go green.** Never delete or weaken tests, or disable lint or type rules, to make something pass.
9. **Stop when stuck.** If the same problem fails twice, stop and explain what's happening instead of trying more fixes.
10. **Keep this file current.** Update the Commands and Project Structure sections when they change.

## Code Style

- TypeScript strict; no `any` unless justified in a comment
- Small, single-purpose functions; clear names over clever ones
- Validate all external input with Zod on the server
- Handle errors explicitly; never swallow them silently
- Comments explain *why*, not *what*

## Built for a Global Audience

- No hardcoded user-facing text; all UI strings go through the i18n setup so the app can be translated
- Support any script in names and profiles (UTF-8), including right-to-left languages
- Store times in UTC; display in the user's time zone
- Don't hardcode assumptions about gender, culture, or who seeks whom; these are user-set profile fields and preferences
- Basic accessibility: labels on form fields, keyboard navigation, readable contrast

## Security & Privacy (Non-Negotiable)

- Adults only: enforce 18+ on the server, not just in the form
- Use Better Auth's built-in password hashing; never write custom crypto
- Never commit secrets. Use `.env`; keep `.env.example` with placeholders only
- Faith, beliefs, and other sensitive profile data need explicit user consent before they're stored or used for matching (required under GDPR for EU users)
- Collect only the data we need; support data export and full account deletion
- Authorize every request on the server: users may only access their own data and their mutual matches
- Messaging is allowed only between mutual matches
- A block is total: blocked users never see each other anywhere in the app
- Never expose exact location; store a coarse area and show approximate distance only
- Strip metadata (including GPS) from uploaded photos
- Rate-limit sign-up, login, password reset, messaging, and reporting
- Never log personal data, message content, or tokens

## Matching & Fairness Rules

- Faith and worldview are user-chosen inputs, never inferred or assumed
- Users may filter by faith or worldview themselves; the app never ranks one belief above another
- Deal-breakers are hard filters; everything else is a weighted score. Keep the two separate in code
- Matching logic must be deterministic, documented, and unit tested

## Database Rules

- Change the schema only through Prisma migrations; never edit a migration that has already been applied
- Never reset, drop, or bulk-delete data without asking me first

## Git Rules

- Never commit or push unless I ask; I review every change first
- Commit messages use the format `type: description` (e.g., `feat: add email verification flow`)
- Use feature branches for larger work; keep `main` passing CI
- Never force-push to `main`

## Commands

<!-- Update these once the project is set up so they match package.json exactly. -->

```bash
docker compose up -d     # start the local database
npm run dev              # start dev server
npm run test             # unit tests
npm run test:e2e         # end-to-end tests
npm run lint             # lint
npm run typecheck        # type check
npm run build            # production build
npx prisma migrate dev   # create/apply DB migrations
```

## Definition of Done

- [ ] Works as described, and I've been told how to try it
- [ ] Type check, lint, and all tests pass
- [ ] Server-side authorization checked for any new data access
- [ ] No hardcoded UI text; no secrets or personal data committed
- [ ] Decision logged if a notable trade-off was made
