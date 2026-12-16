# CLAUDE.md: Project Rules for MatchMadeOnX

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

```text
.github/workflows/ci.yml   # checks run on every pull request and push to main
docs/                      # decisions.md (why we chose things), privacy.md, roadmap-issues.md
  screenshots/             # pictures for the README; made by npm run screenshots
e2e/                       # Playwright tests; support/ holds their helpers; screenshots.ts is not a test
messages/                  # UI text, one JSON file per language (en.json is the source)
prisma/                    # schema.prisma, migrations, and demo data (seed.ts)
src/
  app/[locale]/            # pages and layouts; every page lives under [locale]
    (auth)/                # sign-up, login, verification, reset, and account deletion; actions.ts
    app/                   # today's suggestions; actions.ts
      matches/             # your matches; [id]/ is a conversation, with unmatch/ and actions.ts
    profile/               # view and edit your own profile; actions.ts
    readiness/             # your result and answers; questions/ is the form; actions.ts
    globals.css            # all shared styles
  app/api/                 # JSON for open pages to poll: new messages, unread count
  components/              # shared UI, including the main navigation and live unread counts
  generated/               # Prisma client; created by npm install, never edit
  i18n/                    # language list, text direction, message loading, links and redirects
  lib/                     # shared server code: env.ts, db.ts, rate-limit.ts, text.ts
    auth/                  # Better Auth setup, session checks, age and input rules
    email/                 # EmailSender and the emails we send
    matching/              # filters, score, reasons, daily suggestions, matches
    messaging/             # who may use a conversation, messages, unread counts, unmatching
    profile/               # profile options, validation, consent, completeness, loading and saving
    readiness/             # questionnaire options, the gate, waiting periods, loading and saving
  global.ts                # type checking for translation keys
  instrumentation.ts       # checks environment variables at startup
  proxy.ts                 # language routing
docker-compose.yml         # local PostgreSQL
playwright.config.ts       # browser tests; playwright.screenshots.config.ts is for screenshots
prisma7.config.ts          # Prisma settings
```

- Unit tests sit next to the code they test: `src/lib/env.ts` and `src/lib/env.test.ts`
- `@/` in imports means `src/`
- Call `requireVerifiedUser()` from `src/lib/auth/session.ts` wherever protected data is loaded
- Call `requireCompleteProfile()` from `src/lib/profile/profile.ts` instead for anything that needs only a finished profile
- Call `requireReadiness()` from `src/lib/readiness/readiness.ts` for anything to do with matching; it also checks the profile
- Keep who may enter matching in `src/lib/readiness/gate.ts`, apart from any matching score
- Keep matching filters in `src/lib/matching/filters.ts` and the score in `score.ts`; never mix the two
- Include `activeMatchOf()` from `src/lib/messaging/access.ts` in every query for a match or its messages
- Route handlers can't redirect: call `findMessagingUser()` there instead of `requireReadiness()`
- Show people's details to others only through `toCard()` in `src/lib/matching/card.ts`
- Save faith and "who I want to meet" only through `src/lib/profile/consent.ts`, which checks consent
- Import `Link` and `redirect` from `@/i18n/navigation`, not from Next.js
- To add an environment variable, update `src/lib/env.ts`, `.env.example`, and `.github/workflows/ci.yml`
- Demo people must be clearly fake: names start with "Demo" and emails end in `@example.test`
- Only `demo@example.test` can log in; its password is `SEED_DEMO_PASSWORD` in `.env`
- To add a language, follow the steps at the top of `src/i18n/routing.ts`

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

```bash
cp .env.example .env     # first time only: create local settings
docker compose up -d     # start the local database
npm run dev              # start dev server
npm run test             # unit tests
npm run test:e2e         # end-to-end tests: builds, then uses port 3100 and a separate database
npm run lint             # lint
npm run format           # format code with Prettier
npm run format:check     # check formatting (CI runs this)
npm run typecheck        # type check
npm run build            # production build
npm run start            # run the production build
npx prisma migrate dev   # create/apply DB migrations
npm run demo:reset       # delete everything in the local database, then add the demo data
npm run seed             # add or refresh only the demo people and their conversations
npm run screenshots      # retake docs/screenshots: uses port 3200 and a separate database
npx prisma generate      # regenerate the Prisma client after a schema change
```

## Definition of Done

- [ ] Works as described, and I've been told how to try it
- [ ] Type check, lint, and all tests pass
- [ ] Server-side authorization checked for any new data access
- [ ] No hardcoded UI text; no secrets or personal data committed
- [ ] Decision logged if a notable trade-off was made
