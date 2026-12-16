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

## 2026-12-16: Better Auth for login (not installed yet)

**What:** Use Better Auth when login is built. Nothing is installed until then.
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

## 2026-12-16: Browser tests run in CI, without a database

**What:** CI runs the Playwright test in Chromium against the production build.
**Why:** It adds only two steps, and it catches problems that unit tests can't. Nothing the tests load uses the database yet.
**Revisit when:** The first table exists. Add a PostgreSQL service to the workflow then.

## 2026-12-16: No AGENTS.md from Next.js

**What:** `agentRules` and `experimental.agentUpgrade` are off in `next.config.ts`.
**Why:** Otherwise `next dev` writes an `AGENTS.md` file into the project on every start. `CLAUDE.md` is our single source of project rules.
**Trade-off:** This also turns off Next.js's security upgrade reminders in the terminal, so check `npm audit` regularly.

## 2026-12-16: Accepted `npm audit` warning in Prisma's command-line tool

**What:** `npm audit` reports 3 high-severity findings. All three are one issue: a slow regular expression in `effect` 3.20.0, which Prisma 7.10.1 pins ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)).
**Why accepted:** The package is used by Prisma's command-line tool to read our own config file, not by the running app to handle user input. npm's suggested fix downgrades Prisma to version 6.
**Alternatives:** Forcing a newer `effect` with npm `overrides`, a combination Prisma hasn't released or tested.
**Revisit when:** A new Prisma 7 release updates `effect`, and at the latest before the first deployment.
