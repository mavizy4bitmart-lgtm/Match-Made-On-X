# SeriousMatch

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

- [ ] Accounts, login, email verification
- [ ] Detailed profile (values, worldview, goals, deal-breakers)
- [ ] Readiness onboarding questionnaire
- [ ] Compatibility matching engine
- [ ] Messaging between mutual matches
- [ ] Safety tools (report, block, photo/ID verification)
- [ ] Admin moderation dashboard

## Tech Stack

To be finalized in `docs/decisions.md`. Current plan:

- Next.js + TypeScript
- PostgreSQL + Prisma
- Auth.js
- Vitest / Playwright for tests
- GitHub Actions for CI

## Getting Started

```bash
git clone <your-repo-url>
cd serious-match
cp .env.example .env   # fill in your own values
npm install
npm run dev
```

## Privacy & Safety

This app handles sensitive personal data (beliefs, location, relationship intent). See `docs/privacy.md` for how data is stored, protected, and deleted.

## Project Status

Early development. Follow the commit history for progress.

## License

TBD
