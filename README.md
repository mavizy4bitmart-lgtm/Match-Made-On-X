# MatchMadeOnX

A dating web app for people who are ready for a committed relationship that leads to marriage. Open to every faith, culture, and worldview.

## The Problem

Most dating apps reward swiping, not commitment. People who are genuinely ready for marriage get buried among people who are casually browsing. Existing "serious" apps often narrow the audience to one religion or culture.

## Who It's For

Adults (18+) who:

- Are actively seeking a long-term relationship that leads to marriage
- Come from any religion, belief system, or none
- Want to be matched on values, life goals, and readiness, not just photos

## What Makes It Different

1. **Commitment filter.** Users complete a readiness questionnaire (marriage intent, timeline, life stage) before they can match.
2. **Values-first matching.** Compatibility is scored on faith or worldview, kids, location, finances, lifestyle, and deal-breakers.
3. **Inclusive by design.** Faith and worldview are matching inputs the user controls, never assumptions the app makes.
4. **Safety by default.** Verification, reporting, blocking, and moderation are core features, not add-ons.

## Planned Features

- [x] Accounts, login, email verification
- [x] Detailed profile (values, worldview, goals, deal-breakers)
- [x] Account deletion
- [x] Readiness onboarding questionnaire
- [x] Compatibility matching: daily suggestions, likes, and matches
- [x] Messaging between mutual matches, and unmatching
- [ ] Safety tools (report, block, photo/ID verification)
- [ ] Admin moderation dashboard

## Tech Stack

The reasons behind these choices are in `docs/decisions.md`.

- Next.js + TypeScript
- PostgreSQL + Prisma
- next-intl for translations
- Better Auth for login
- Vitest / Playwright for tests
- GitHub Actions for CI

## Getting Started

You need:

- [Node.js](https://nodejs.org) 26.15 or a later 26.x version (if you use nvm, run `nvm install`)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), installed and running
- Git

Then:

```bash
git clone https://github.com/mavizy4bitmart-lgtm/Match-Made-On-X.git
cd Match-Made-On-X
cp .env.example .env    # the placeholder values work for local development
docker compose up -d    # start the local database
npm install
npx prisma migrate dev  # create the database tables
npm run dev
```

Open <http://localhost:3000>. You should see the home page.

To try matching, add 60 invented people to your local database. Run it again whenever you like:

```bash
npm run seed
```

No real emails are sent. When you sign up or reset a password, the email and its link appear in the terminal running `npm run dev`.

### Checks

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run test:e2e        # needs the database running; downloads a test browser the first time
npm run build
```

### If something goes wrong

| What you see | What to do |
|---|---|
| `docker: command not found` | Open Docker Desktop once, then restart your terminal or editor |
| `DATABASE_URL is missing` | Run `cp .env.example .env` |
| Another variable `is missing` | It was added after you made your `.env`. Copy its lines from `.env.example` |
| `The table ... does not exist` | Run `npx prisma migrate dev` |
| `port is already allocated` on 5432 | Another PostgreSQL is running on your computer. Stop it, then try again |
| `EBADENGINE` during `npm install` | Your Node.js version is wrong. Install the one in `.nvmrc` |

To stop the database, run `docker compose stop`. Your data is kept.

## Privacy & Safety

This app handles sensitive personal data (beliefs, location, relationship intent). See `docs/privacy.md` for how data is stored, protected, and deleted.

## Project Status

Early development. Follow the commit history for progress.

## License

TBD
