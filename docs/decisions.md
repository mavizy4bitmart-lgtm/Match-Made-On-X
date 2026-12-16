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

## 2026-12-16: New messages arrive by polling

**What:** An open conversation asks the server for newer messages every 4 seconds, and the navigation checks the unread count every 30 seconds. Both stop while the tab is hidden and slow down after errors.
**Why:** It works on any host, needs no new dependency, and every check repeats the permission rule, so unmatching takes effect at once.
**Alternatives:** Server-sent events: near instant, but many hosts cut long connections, and servers need a way to signal each other. WebSockets: Next.js can't serve them, so they need a separate server or an outside company that would handle private messages.
**Trade-off:** Up to 4 seconds of delay, and about 15 small requests a minute for each open conversation.
**Why route handlers:** Next.js runs Server Actions one at a time, so polling with them would hold up sending.
**Revisit when:** We have chosen a host, or polling is a noticeable share of the server's load. "Newer than message 41" works the same way with server-sent events.

## 2026-12-16: A match is stored, and is also the conversation

**What:** The second of two likes creates one `match` row, which holds the conversation. This replaces "A match is two likes, not a stored record" below.
**One per pair:** The row keeps the two user IDs in order, under a unique index and a database check. `decide` locks both profiles before saving a like, so two likes at the same moment make one match.
**Message numbers:** Messages are numbered 1, 2, 3 within each conversation. Order, paging, "what's new", and unread counts all use the number, so clocks don't matter. Taking the next number also checks the permission and locks the match, so no message can arrive after an unmatch.
**Permission:** `activeMatchOf` in `src/lib/messaging/access.ts` is the only rule, and every query includes it. A closed conversation, someone else's, and one that never existed all get the same answer.
**Alternatives:** A separate conversation table beside matches worked out from likes. Two places could then disagree about who is matched.

## 2026-12-16: Unmatching closes a conversation for good

**What:** Either person can unmatch. From then on neither can read or send, and the other person is told only that the conversation isn't available. Their likes stay saved, so they are never suggested to each other again.
**The messages stay in the database,** where nobody can open them, so that the coming reporting feature can act on abuse followed by an unmatch.
**Alternatives:** Deleting the messages at once, which stores less but lets people erase evidence. Leaving the conversation readable, which keeps someone's words in front of a person they chose to leave.
**Revisit when:** We build reporting. It must set how long closed conversations are kept.

## 2026-12-16: Deleting an account deletes whole conversations

**What:** The person's matches go with the account, and every message in them, including the other person's.
**Why:** The conversation is closed, so nobody could read the remaining half. Replies can also quote or describe the person who left.
**Alternatives:** Keeping the other person's messages, which would be stored with no use.
**Trade-off:** Someone can erase evidence by deleting their account. Reports will need their own copy of what they are about.

## 2026-12-16: Limits on messages

**What:** 2,000 characters. 20 messages a minute per person, and 100 a minute per IP address. Links are shown as plain text. Reading and sending need a current readiness pass, like the rest of `/app`.
**Why:** The limits leave room for a real conversation but slow down mass messages. A scam link shouldn't be one tap away.
**Trade-off:** Someone whose readiness lapses can still receive messages, but can't see them until they are ready again. Their match isn't told.

## 2026-12-16: Who can be suggested to whom

**What:** Both people must pass every filter for each other: gender, age range, where to look, relocation, and deal-breakers. The rules are in `src/lib/matching/filters.ts`, apart from the score. They run again every time the list is shown and when someone clicks Like.
**Where to look:** It means where people live now. Two people in different countries are ruled out if both said No to relocating.
**Regions:** 11 areas of the United Nations' M49 grouping, in `src/lib/matching/regions.ts`. It is a published standard, and `Intl` already translates the names.
**Someone who passed on you** isn't suggested to you afterwards, because you could never match.
**Alternatives:** Counting people willing to move to your country as living there, which would surprise anyone who chose "my country only". Continents, which are too broad for "my region". The UN's smallest areas, which would separate France from Spain.
**Trade-off:** Regions have hard edges: Türkiye is in Western Asia and Greece in Europe. "Anywhere" with accepted countries gets around this.

## 2026-12-16: A hidden or unshared faith never meets a faith deal-breaker

**What:** Showing your faith to others is a separate consent, off by default. While it is hidden, it counts in the score but never appears in a reason and never satisfies someone's faith deal-breaker.
**Why:** If someone accepts only one faith, everyone suggested to them must have it. Being suggested would reveal what the person chose to hide.
**"Prefer not to say" elsewhere:** Without a faith deal-breaker, an unshared faith excludes nobody and costs nothing in the score. Every other deal-breaker uses a required answer.
**Alternatives:** Letting a hidden faith satisfy deal-breakers, with a warning. People would get more suggestions, but hiding wouldn't be private.
**Trade-off:** People who hide their faith aren't suggested to anyone with a faith deal-breaker. The form says so.

## 2026-12-16: How the compatibility score works

**What:** Six factors each fit fully (1), partly (½), or not at all (0). The score is the weighted average of the factors we know, from 0 to 100. It only ranks people and is never shown. The code is `src/lib/matching/score.ts`.

| Factor | Weight | Why |
|---|---|---|
| Wants children | 25 | There is no middle ground, and it rarely changes |
| Faith | 25 | Shapes daily life, but counts only as much as the couple says |
| Marriage timeline | 15 | Matters, but a year is negotiable |
| Shared languages | 15 | A couple needs one. More than one adds nothing |
| Family involvement | 10 | Real friction, but couples can work it out |
| Relocation | 10 | The filters have already removed impossible pairs |

**Example:** Both want children (25), different faiths with "somewhat important" as the higher answer (12.5), timelines one step apart (7.5), a shared language (15), the same family answer (10), and the same country (10). The score is 80.
**Faith:** Two beliefs are only ever the same or different, so none ranks above another and none counts as close to another. For different faiths, the higher of the two stated importances counts. The factor is left out if either person hasn't shared a faith, both chose "Other", or the faiths differ and neither said how much it matters. Staying private then costs nothing, which keeps consent a free choice.
**Symmetry:** Each factor compares two answers without knowing who is looking, so the score is the same both ways.
**Ties:** Equal scores are ordered by a SHA-256 hash of both user IDs, sorted. It never changes, and it is the same for both people. Ordering by ID or sign-up date would put the same people first for everyone.
**Never used:** photos, popularity, activity, or whether the other person has already liked you.
**Trade-off:** In a large pool, a like can wait a long time for an answer, because it doesn't move you up the other person's list.
**Revisit when:** Real people use the app. The weights are our judgement, not based on data.

## 2026-12-16: Reasons can differ between two people

**What:** Each suggestion shows two or three reasons, strongest factor first, only for factors that fit fully. If there are fewer than two, facts that the filters guarantee fill the gap.
**Why:** The faith reason appears only if the *other* person shows their faith. The score stays the same in both directions, but what each person is told may not.

## 2026-12-16: Up to five suggestions a day, worked out on the first visit

**What:** The first visit of each UTC day removes yesterday's unanswered suggestions, then finds and saves the five best people. Later visits show the same list, and can fill it if it had fewer than five. Changing preferences doesn't reset the count.
**Why:** Edits and withdrawn consent apply at once, we store only who was shown, and there is no job to run. On a development computer, one visit took about 0.13 seconds with 5,000 possible people.
**Alternatives:** Working out scores for everyone overnight. Pages would be faster, but it needs a scheduler, goes stale, and stores data derived from sensitive answers for every pair. Keeping unanswered people in the list: the list would fill up with people someone isn't sure about.
**Trade-off:** The ranking is fixed, so unanswered people often come back the next day.
**Watch out:** The database query only narrows the search. Nothing in it may be stricter than `filters.ts` and `toMatchPerson`, which decide. This is why the gate still doesn't need a stored result.
**Revisit when:** Someone has more than about 5,000 possible people, or `/app` regularly takes over half a second.

## 2026-12-16: A match is two likes, not a stored record

**Replaced** the same day by "A match is stored, and is also the conversation" above.
**What:** The `suggestion` table holds one row for each person shown to another, with their like or pass. Two people match when each has liked the other. Matches stay if someone's answers change later.
**Why:** Nothing can disagree, and two people liking each other at the same moment can't be missed.
**Alternatives:** A `match` table, which needs locking to handle likes made at the same moment.
**Revisit when:** Messaging or unmatching needs something to attach to a match.

## 2026-12-16: `jiti` runs the demo data script

**What:** `npm run seed` adds 60 invented people, only to a database on localhost. They have no password, so nobody can log in as them. It runs with `jiti` 2.7.0, a development dependency.
**Why:** Node can't run the script alone, because Prisma's generated files import each other without file extensions. Prisma already installs this version of `jiti`.
**Alternatives:** `tsx`, which would be an extra download.

## 2026-12-16: Who can enter matching

**What:** People must be single and legally free to marry, want marriage or a long-term relationship that may lead to it, be ready for exclusivity, and agree to the community standards. Timeline, family involvement, and counseling never count. The rule is `findGateFailures` in `src/lib/readiness/gate.ts`, apart from any matching score. People see every reason they didn't pass.
**Separated people don't pass:** They are usually still legally married, what separation means varies by country, and we can't verify it. They get their own message, because their situation is often temporary.
**Alternatives:** Letting separated people in with a label, which needs answers shown to others. Asking for an expected divorce date, which is more personal data we can't verify.
**Trade-offs:** Someone whose divorce becomes final during the 30-day wait must still wait it out. Answers are self-declared, and telling people the reasons makes the gate easier to game.

## 2026-12-16: Whether someone passes is worked out, not stored

**What:** The `readiness` table holds only the latest answers and when they were given. Pass, fail, waiting, and reconfirming are worked out from those on every visit, in `src/lib/readiness/status.ts`.
**Why:** The result can't disagree with the answers, and a change to the rules applies to everyone at once.
**Alternatives:** Storing the result, which is easier to query but goes stale. Keeping every attempt, which helps against gaming but stores more about people we turned away.
**Revisit when:** Matching needs to find everyone who passes with one database query.

## 2026-12-16: Readiness waiting and reconfirmation periods

**What:** Answers that don't pass can't be changed for 30 days, even if the person had passed before. Answers that pass must be reconfirmed after 12 months, and `/app` is closed until they are. Every submission restarts both periods.
**Why:** Without the wait, people could change answers until they pass. Closing `/app` keeps the promise that everyone in matching is ready now.
**Because of the wait:** The standards are an "I agree / I don't agree" question instead of a checkbox, so that a missed box is a form error and not a 30-day wait. The form also explains the wait before people submit.
**Trade-off:** Deleting the account and signing up again avoids the wait. Preventing that would mean keeping data about deleted users.

## 2026-12-16: Sensitive answers live in their own tables, with consent

**What:** Faith and "who I want to meet" each have a table whose consent date and wording version are mandatory. Withdrawing consent deletes the row. "Who I want to meet" counts as sensitive because, with gender, it can reveal sexual orientation.
**Why:** The database itself blocks saving these answers without consent, and withdrawal can't miss a field.
**Alternatives:** Columns on the profile plus a consent log. It keeps a history, but only our code would enforce consent. One consent for both: anyone unwilling to share their faith couldn't use the app.
**Trade-off:** No record remains of consent that was withdrawn. See the open questions in `privacy.md`.

## 2026-12-16: Faith and worldview options

**What:** One flat list of 17 options plus "Other" with free text, sorted alphabetically in the reader's language. "Prefer not to say" is preselected and saves nothing.
**Why:** It covers the largest religions, smaller ones with worldwide communities, and people with none. Alphabetical order ranks no belief above another.
**Alternatives:** Including branches, such as Catholic or Sunni. They matter to many couples, but offering them for only some religions would be unfair.
**Trade-off:** Matching can't compare the text people write for "Other".
**Revisit when:** We design matching. Branches could then be added for every religion at once.

## 2026-12-16: Deal-breakers are lists of accepted answers

**What:** For each field, people choose the answers they would accept. An empty list means it isn't a deal-breaker. Languages need one in common. Someone who hasn't shared their faith doesn't meet a faith deal-breaker.
**Why:** It can express "Hindu, Sikh, or Jain", and it keeps hard filters apart from scored preferences.
**Alternatives:** One "must match mine" switch per field. Simpler, but it can only mean "the same as me".
**Limits:** Education isn't offered, because it is optional and people who left it blank would be excluded without knowing why.

## 2026-12-16: The profile is saved in six sections

**What:** Each section is its own form. Columns can be empty, and `src/lib/profile/completeness.ts` decides what is required before `/app` opens.
**Why:** Short forms suit phones, and nobody loses a long form halfway.
**Alternatives:** One long form, which could make the columns mandatory in the database.

## 2026-12-16: City or region is free text

**What:** People type it. We turn away coordinates, long numbers, and most postcodes.
**Why:** A worldwide city list needs a large dataset or an outside service.
**Trade-off:** Some addresses can get through, some cities with long numbers in their name are refused, and matching can compare countries but not distances.
**Revisit when:** Matching needs approximate distance.

## 2026-12-16: Country and language names come from JavaScript's `Intl`

**What:** We keep lists of standard codes. Names are produced on the server, in the reader's language.
**Why:** They are translated for free. Browsers can word names differently from our server, so they never produce them.
**Alternatives:** Names in `messages/`: full control, but about 460 strings per language.
**Watch out:** The names follow Unicode's choices, including for disputed places.

## 2026-12-16: One plain stylesheet

**What:** `src/app/[locale]/globals.css`, with no styling package. It uses start and end instead of left and right, for right-to-left languages.
**Why:** The forms need readable, touch-sized controls now, and the app has no design yet.
**Revisit when:** We design the app properly.

## 2026-12-16: Deleting an account needs the password, and happens at once

**What:** Better Auth's `deleteUser`, called from our own action. The database removes everything linked to the user, and a hook removes emailed links.
**Why:** A password stops someone with an open session from deleting the account. There is no waiting period, so "deleted" means deleted.
**Watch out:** For recent logins, Better Auth skips the password check when the password is empty. Our validation must keep rejecting an empty one; a browser test covers this.
**Alternatives:** Confirming by email, which depends on email delivery. A grace period, which keeps data people asked us to delete.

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
