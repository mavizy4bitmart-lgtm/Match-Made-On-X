# Decisions

Meaningful design choices: what we chose, why, and what else we considered. Newest first.

To add one, copy this shape:

```markdown
## YYYY-MM-DD: Short title

**What:** the choice, in a sentence or two.
**Why:** the reasons.
**Alternatives:** what else we considered, and why not.
**Revisit when:** (optional) what would change our mind.
```

---

## 2026-12-16: Accounts use Server Actions, with no public Better Auth route

**What:** Forms call our own Server Actions, which validate, rate-limit, and then call Better Auth on the server. We don't add its usual `/api/auth` route.
**Why:** That route would let anyone skip our validation and limits. Better Auth's built-in limits count only by IP address and don't apply to calls made on the server.
**Alternatives:** Better Auth's browser client with the `/api/auth` route. Less code of ours, but every rule would have to be repeated in its hooks.
**Revisit when:** We add social login or a mobile app; both need the route.

## 2026-12-16: Sessions last 7 days and are not extended

**What:** People log in again every 7 days. A password reset ends all their sessions.
**Why:** A lost or shared device stays logged in for a limited time, and the app holds sensitive data.
**Alternatives:** 30 days, extended on each visit. More convenient, less safe.

## 2026-12-16: Rate-limit counts are stored in the database

**What:** Attempts are counted per email and per IP address in the `rate_limit` table. Limits are in `src/lib/rate-limit.ts`. Keys are keyed hashes, so the table can't be read back as emails or addresses.
**Why:** Counts survive deploys and are shared between servers.
**Alternatives:** Memory (faster, but resets on every deploy). Redis (another service to run).
**Trade-offs:** Someone can block another person's login for up to 15 minutes by using up their attempts. The IP address is the last `x-forwarded-for` entry, which assumes exactly one trusted proxy.
**Revisit when:** We choose a host (check the IP rule), or traffic makes the queries a burden.

## 2026-12-16: No magic-link login for now

**What:** Login is by email and password only.
**Why:** Magic links make every login depend on email delivery, and we have no email service yet.
**Revisit when:** A real email service is running reliably.

## 2026-12-16: Strict 18+ check

**What:** "Today" is the date in the last time zone to reach it (UTC-12), and people born on Feb 29 turn 18 on Mar 1. The sign-up action checks this, and so does a hook on every new account.
**Why:** We don't know a person's time zone, and nobody under 18 may join.
**Trade-off:** Some people must wait up to about a day after their birthday starts.
**Alternatives:** The server's own date (lets some people in hours early). Storing only "is over 18" (less data, but no evidence of the check, and profiles will need age).

## 2026-12-16: Our own record of verification links

**What:** Each verification link is recorded, hashed, and deleted on use. The link opens a page with a button instead of confirming immediately.
**Why:** Better Auth's links are signed but not recorded, so a second use still reports success. The button is there because email security scanners open links, which would use them up.
**Watch out:** This relies on Better Auth's `internalAdapter`. The browser tests for used and expired links will catch a change in it.

## 2026-12-16: Emails go to the console or a file, on localhost only

**What:** `EMAIL_TRANSPORT` is `console` for development and `file` for browser tests. The server won't start with either unless `BETTER_AUTH_URL` is a localhost address.
**Why:** Both leave working links in plain text. The check uses the address, not `NODE_ENV`, because the browser tests run a production build. Tests read files from disk, so there is no test page or endpoint to expose.
**Consequence:** The app can't be deployed until a real email service is added.
**Alternatives:** A test-only API route (dangerous if ever exposed). A local mail server (another service to run).

## 2026-12-16: Prisma client generated as CommonJS

**What:** `moduleFormat = "cjs"` in `prisma/schema.prisma`.
**Why:** Playwright loads TypeScript as CommonJS and can't read the default format, and the tests use the client to check the database.

## 2026-12-16: Better Auth for login

**What:** Use Better Auth, pinned to 1.7.30, with its built-in Prisma adapter.
**Why:** It is the library named in `CLAUDE.md`. It stores accounts in our own PostgreSQL database through Prisma.
**Alternatives:** Auth.js, which an earlier README listed.

## 2026-12-16: Prisma 7, not Prisma 8

**What:** Pin `prisma`, `@prisma/client`, and `@prisma/adapter-pg` to 7.10.1. Always upgrade the three together.
**Why:** Prisma 8 is still a release candidate, and Better Auth doesn't support it yet. It also replaces `prisma migrate dev` with a different workflow.
**Watch out:** npm's `latest` tag for `prisma` points to the version 8 release candidate. Running `npm install prisma@latest`, as Prisma's own update message suggests, would break the setup.
**Revisit when:** Prisma 8 is stable and Better Auth supports it.

## 2026-12-16: TypeScript 6, not TypeScript 7

**What:** Pin TypeScript to 6.0.3.
**Why:** `typescript-eslint`, which our lint rules depend on, supports only versions below 6.1.
**Revisit when:** `typescript-eslint` supports TypeScript 7.

## 2026-12-16: PostgreSQL 18, not PostgreSQL 19

**What:** Use the `postgres:18.7` image for local development.
**Why:** PostgreSQL 19 was released in November 2026, and Prisma 7's list of supported versions stops at 18.
**Alternatives:** The smaller `alpine` image. We chose the standard one because it sorts text using the same system library as most hosted databases, which matters for names in many languages.

## 2026-12-16: Language in the URL, with English unprefixed

**What:** English lives at `/about`; other languages get a prefix, such as `/fr/about`. Pages live in `src/app/[locale]/`, using `next-intl`.
**Why:** Each language has its own link that people can share and search engines can index. `next-intl` also handles plurals, dates, and language detection.
**Alternatives:** Prefixing every language (longer English links). Keeping the language in a cookie only (links can't point to a language). A hand-built dictionary (no extra package, but we'd have to write plurals, dates, and routing ourselves).

## 2026-12-16: Environment variables are checked when the server starts

**What:** `src/instrumentation.ts` validates variables with Zod at startup. If one is missing or wrong, the app prints its name, never its value, and exits.
**Why:** Problems surface immediately instead of on a user's first request. Builds don't need real secrets.
**Alternatives:** Checking in `next.config.ts`, which would also run during builds and so require secrets there.

## 2026-12-16: Browser tests run against a production build and their own database

**What:** Locally and in CI, Playwright tests a production build on port 3100, using a database named like the main one plus `_e2e`.
**Why:** Tests never touch development data, can run while `npm run dev` is open, and behave the same in both places.
**Trade-off:** Local runs build first, so they start more slowly.
**Alternatives:** Testing the development server, as we did before there was a database.

## 2026-12-16: No AGENTS.md from Next.js

**What:** `agentRules` and `experimental.agentUpgrade` are off in `next.config.ts`.
**Why:** Otherwise `next dev` writes an `AGENTS.md` file into the project on every start. `CLAUDE.md` is our single source of project rules.
**Trade-off:** This also turns off Next.js's security upgrade reminders in the terminal, so check `npm audit` regularly.

## 2026-12-16: Accepted `npm audit` warning in Prisma's command-line tool

**What:** `npm audit` reports 3 high-severity findings. All three are one issue: a slow regular expression in `effect` 3.20.0, which Prisma 7.10.1 pins ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)).
**Why accepted:** The package is used by Prisma's command-line tool to read our own config file, not by the running app to handle user input. npm's suggested fix downgrades Prisma to version 6.
**Alternatives:** Forcing a newer `effect` with npm `overrides`, a combination Prisma hasn't released or tested.
**Revisit when:** A new Prisma 7 release updates `effect`, and at the latest before the first deployment.
