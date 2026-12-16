# MatchMadeOnX

[![CI](https://github.com/mavizy4bitmart-lgtm/Match-Made-On-X/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mavizy4bitmart-lgtm/Match-Made-On-X/actions/workflows/ci.yml?query=branch%3Amain)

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

## What Works Today

- **Accounts:** sign-up for adults only, email verification, login, password reset, and account deletion
- **Profile:** values, family plans, preferences, and deal-breakers. Faith, and who someone wants to meet, are saved only with explicit consent
- **Readiness questionnaire:** decides who can enter matching, and tells people why if they can't yet
- **Daily suggestions:** up to five people a day who fit both sides' deal-breakers, with the reasons they were suggested
- **Matches:** made when two people like each other
- **Messaging:** only between matches, with unread counts. Either person can unmatch

The app is in English only, but all its text is ready to be translated, and names and messages work in any script. It runs only on your own computer for now, because it has no real email service yet.

## Screenshots

Everyone shown is invented.

| Sign-up | Profile | Readiness questionnaire |
|---|---|---|
| <img src="docs/screenshots/sign-up.png" width="250" alt="Sign-up form asking for an email, password, and date of birth"> | <img src="docs/screenshots/profile.png" width="250" alt="Profile page with all 15 required answers done"> | <img src="docs/screenshots/readiness.png" width="250" alt="Readiness questionnaire asking about current status and what the person is looking for"> |

| Daily suggestions | Matches | Conversation |
|---|---|---|
| <img src="docs/screenshots/suggestions.png" width="250" alt="A suggested person, three reasons for the suggestion, and Like and Pass buttons"> | <img src="docs/screenshots/matches.png" width="250" alt="List of matches, one with two unread messages"> | <img src="docs/screenshots/conversation.png" width="250" alt="Conversation between two matched people, with a box to write a message"> |

On a computer:

<img src="docs/screenshots/suggestions-desktop.png" width="780" alt="Daily suggestions on a wide screen">

## Tech Stack

- Next.js (App Router), React, and TypeScript
- PostgreSQL with Prisma
- Better Auth for login
- Zod to check input
- next-intl for translations
- Vitest for unit tests and Playwright for browser tests
- GitHub Actions for CI

The reasons behind many of these choices are in [`docs/decisions.md`](docs/decisions.md).

## Getting Started

You need:

- [Node.js](https://nodejs.org) 26.15 or a later 26.x version (if you use nvm, run `nvm install` inside the project folder)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), installed and running
- Git

Then:

```bash
git clone https://github.com/mavizy4bitmart-lgtm/Match-Made-On-X.git
cd Match-Made-On-X
cp .env.example .env          # the placeholder values work for local development
docker compose up -d --wait   # start the local database
npm install
npm run demo:reset            # create the tables and add demo people
npm run dev
```

Open <http://localhost:3000/login> and log in:

- **Email:** `demo@example.test`
- **Password:** the value of `SEED_DEMO_PASSWORD` in your `.env`

This person has suggestions waiting, four matches, and unread messages.

You can also sign up as someone new. No real emails are sent: the email and its link appear in the terminal running `npm run dev`.

### Demo data

| Command | What it does |
|---|---|
| `npm run demo:reset` | **Deletes everything in your local database**, then adds the demo data |
| `npm run seed` | Puts the demo people and their conversations back, and leaves other accounts alone |

Both work only on your own computer. All 66 people are invented. A few of them are kept out of matching, for example because they didn't pass the readiness questionnaire, so they never appear in suggestions. To see what they would see, change the demo login's readiness answers, then run `npm run demo:reset` to start again.

### Checks

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run build
npm run test:e2e        # browser tests: needs the database running; downloads a browser the first time
```

CI runs all of these on every pull request and every push to `main`. The browser tests use their own database, so your local data is safe.

`npm run screenshots` takes the pictures above again, also with its own database.

### If something goes wrong

| What you see | What to do |
|---|---|
| `docker: command not found` | Open Docker Desktop once, then restart your terminal or editor |
| `DATABASE_URL is missing` | Run `cp .env.example .env` |
| Another variable `is missing` | It was added after you made your `.env`. Copy its lines from `.env.example` |
| `The table ... does not exist` | Run `npx prisma migrate dev`, or `npm run demo:reset` to start again with demo data |
| `port is already allocated` on 5432 | Another PostgreSQL is running on your computer. Stop it, then try again |
| `EBADENGINE` during `npm install` | Your Node.js version is wrong. Install the one in `.nvmrc` |

To stop the database, run `docker compose stop`. Your data is kept.

## Privacy & Safety

This app handles sensitive personal data (beliefs, location, relationship intent). See [`docs/privacy.md`](docs/privacy.md) for how data is stored, protected, and deleted.

## Roadmap

- [ ] Photo upload, with location data removed
- [ ] Blocking and reporting
- [ ] ID and photo verification
- [ ] Moderation dashboard for admins
- [ ] Data export, and limits on how long data is kept
- [ ] More languages
- [ ] Email notifications, with a real email service

Drafts with goals and acceptance criteria are in [`docs/roadmap-issues.md`](docs/roadmap-issues.md).

## License

TBD
