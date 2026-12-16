# Decisions

Meaningful design choices: what we chose, why, and what else we considered. Newest first.

In "Decided by", "I" is the project's owner, and "approved" means the choice was in a plan I approved before it was built. Some alternatives were written down after the choice was made.

To add one, copy this shape:

```markdown
## YYYY-MM-DD: Short title

**What:** the choice, in a sentence or two.
**Why:** the reasons.
**Alternatives:** what else we considered, and why not.
**Decided by:** who proposed it, and who made the choice.
**Revisit when:** (optional) what would change our mind.
```

---

## 2026-12-16: Demo login, reset command, and a database for screenshots

**What:** One demo person can log in, with a password from `SEED_DEMO_PASSWORD` in `.env`. `npm run demo:reset` empties the local database and loads the demo data. `npm run screenshots` uses its own database.
**Why:** Reviewers can try the app in minutes, with no password in the code. Taking screenshots never touches development data, and can only ever show demo people.
**Alternatives:** A password written in the seed file, which puts a credential in the repository. One shared database, where taking screenshots could wipe someone's work.
**Watch out:** `demo:reset` does delete everything in the local development database. It refuses to run unless the database and app are on localhost.
**Decided by:** I asked for the login, the password variable, and the reset command. Claude proposed the separate database and the localhost rule; I approved.

## 2026-12-16: New messages arrive by polling

**What:** An open conversation asks the server for newer messages every 4 seconds, and the navigation checks the unread count every 30 seconds. Both stop while the tab is hidden and slow down after errors.
**Why:** It works on any host, needs no new dependency, and every check repeats the permission rule, so unmatching takes effect at once.
**Alternatives:** Server-sent events: near instant, but many hosts cut long connections, and servers need a way to signal each other. WebSockets: Next.js can't serve them, so they need a separate server or an outside company that would handle private messages.
**Trade-off:** Up to 4 seconds of delay, and about 15 small requests a minute for each open conversation.
**Why route handlers:** Next.js runs Server Actions one at a time, so polling with them would hold up sending.
**Decided by:** I asked for the options to be compared. Claude recommended polling; I approved.
**Revisit when:** We have chosen a host, or polling is a noticeable share of the server's load. "Newer than message 41" works the same way with server-sent events.

## 2026-12-16: A match is stored, and is also the conversation

**What:** The second of two likes creates one `match` row, which holds the conversation. This replaces "A match is two likes, not a stored record" below.
**Why:** Messages and unmatching need something to attach to. One row per pair also makes "are these two matched?" a single lookup, which every message depends on.
**One per pair:** The row keeps the two user IDs in order, under a unique index and a database check. `decide` locks both profiles before saving a like, so two likes at the same moment make one match.
**Message numbers:** Messages are numbered 1, 2, 3 within each conversation. Order, paging, "what's new", and unread counts all use the number, so clocks don't matter. Taking the next number also checks the permission and locks the match, so no message can arrive after an unmatch.
**Permission:** `activeMatchOf` in `src/lib/messaging/access.ts` is the only rule, and every query includes it. A closed conversation, someone else's, and one that never existed all get the same answer.
**Alternatives:** A separate conversation table beside matches worked out from likes. Two places could then disagree about who is matched.
**Decided by:** I required one conversation per match. Claude proposed storing it this way; I approved.

## 2026-12-16: Unmatching closes a conversation for good

**What:** Either person can unmatch. From then on neither can read or send, and the other person is told only that the conversation isn't available. Their likes stay saved, so they are never suggested to each other again.
**Why:** People must be able to end contact at once and on their own, without the other person agreeing. That is a safety requirement.
**The messages stay in the database,** where nobody can open them, so that the coming reporting feature can act on abuse followed by an unmatch.
**Alternatives:** Hiding the conversation only for the person who unmatches, so the other could keep writing. Requiring a block to stop messages, which is an extra step when someone feels unsafe. Deleting the messages at once, which stores less but lets people erase evidence. Leaving the conversation readable, which keeps someone's words in front of a person they chose to leave.
**Decided by:** I required that either person can close the conversation for both. Claude proposed keeping the messages; I approved.
**Revisit when:** We build reporting. It must set how long closed conversations are kept.

## 2026-12-16: Deleting an account deletes whole conversations

**What:** The person's matches go with the account, and every message in them, including the other person's.
**Why:** The conversation is closed, so nobody could read the remaining half. Replies can also quote or describe the person who left.
**Alternatives:** Keeping the other person's messages, which would be stored with no use.
**Trade-off:** Someone can erase evidence by deleting their account. Reports will need their own copy of what they are about.
**Decided by:** I asked for the person's own messages to be deleted. Claude proposed deleting the whole conversation; I approved.

## 2026-12-16: Limits on messages

**What:** 2,000 characters. 20 messages a minute per person, and 100 a minute per IP address. Links are shown as plain text. Reading and sending need a current readiness pass, like the rest of `/app`.
**Why:** The limits leave room for a real conversation but slow down mass messages. A scam link shouldn't be one tap away.
**Alternatives:** No limits, which invites spam and harassment. Allowing images, which needs moderation first.
**Trade-off:** Someone whose readiness lapses can still receive messages, but can't see them until they are ready again. Their match isn't told.
**Decided by:** I required text only, a length limit, and a rate limit. Claude proposed the numbers and showing links as plain text; I approved.

## 2026-12-16: Who can be suggested to whom

**What:** Both people must pass every filter for each other: gender, age range, where to look, relocation, and deal-breakers. The rules are in `src/lib/matching/filters.ts`, apart from the score. They run again every time the list is shown and when someone clicks Like.
**Why:** A suggestion should appear only if it could work for both people. One-way filters would suggest people who would never be interested.
**Where to look:** It means where people live now. Two people in different countries are ruled out if both said No to relocating.
**Regions:** 11 areas of the United Nations' M49 grouping, in `src/lib/matching/regions.ts`. It is a published standard, and `Intl` already translates the names.
**Someone who passed on you** isn't suggested to you afterwards, because you could never match.
**Alternatives:** One-way filters: more suggestions, mostly unwanted. Treating deal-breakers as preferences, which ignores what people said. Counting people willing to move to your country as living there, which would surprise anyone who chose "my country only". Continents, which are too broad for "my region". The UN's smallest areas, which would separate France from Spain.
**Trade-off:** Regions have hard edges: Türkiye is in Western Asia and Greece in Europe. "Anywhere" with accepted countries gets around this.
**Decided by:** I set the filters. I chose "where people live now" from options Claude gave. Claude proposed the regions and hiding people who passed on you; I approved.

## 2026-12-16: Passing on someone is permanent

**What:** Someone you pass on is never suggested to you again, and you are no longer suggested to them.
**Why:** It respects the decision and keeps the daily suggestions fresh. Seeing the same person again can feel like pressure.
**Alternatives:** Undoing the last pass, which is kinder to mistakes and could be added later. Letting passes expire after some months: people change, but it can feel unwanted.
**Decided by:** I set the rule, as "final for now". Claude proposed that it also works the other way round; I approved.

## 2026-12-16: A hidden or unshared faith never meets a faith deal-breaker

**What:** Showing your faith to others is a separate consent, off by default. While it is hidden, it counts in the score but never appears in a reason and never satisfies someone's faith deal-breaker.
**Why:** If someone accepts only one faith, everyone suggested to them must have it. Being suggested would reveal what the person chose to hide.
**"Prefer not to say" elsewhere:** Without a faith deal-breaker, an unshared faith excludes nobody and costs nothing in the score. Every other deal-breaker uses a required answer.
**Alternatives:** Letting a hidden faith satisfy deal-breakers, with a warning. People would get more suggestions, but hiding wouldn't be private.
**Trade-off:** People who hide their faith aren't suggested to anyone with a faith deal-breaker. The form says so.
**Decided by:** Claude recommended it; I chose it from two options.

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

**Why:** Matching on values and life goals is the point of the app. Popularity would reward looks and people who are already popular, and a score that is the same both ways rates neither person above the other.
**Example:** Both want children (25), different faiths with "somewhat important" as the higher answer (12.5), timelines one step apart (7.5), a shared language (15), the same family answer (10), and the same country (10). The score is 80.
**Faith:** Two beliefs are only ever the same or different, so none ranks above another and none counts as close to another. For different faiths, the higher of the two stated importances counts. The factor is left out if either person hasn't shared a faith, both chose "Other", or the faiths differ and neither said how much it matters. Staying private then costs nothing, which keeps consent a free choice.
**Symmetry:** Each factor compares two answers without knowing who is looking, so the score is the same both ways.
**Ties:** Equal scores are ordered by a SHA-256 hash of both user IDs, sorted. It never changes, and it is the same for both people. Ordering by ID or sign-up date would put the same people first for everyone.
**Never used:** photos, popularity, activity, or whether the other person has already liked you.
**Alternatives:** Ranking by popularity or attractiveness, which is what this app is against. A machine-learning model, which needs data we don't have and is hard to explain. A random order: fair, but it ignores compatibility.
**Trade-off:** In a large pool, a like can wait a long time for an answer, because it doesn't move you up the other person's list.
**Decided by:** I set the factors, the symmetry, and what is never used. Claude proposed the weights, the levels, and the tie-break; I approved.
**Revisit when:** Real people use the app. The weights are our judgement, not based on data.

## 2026-12-16: Reasons can differ between two people

**What:** Each suggestion shows two or three reasons, strongest factor first, only for factors that fit fully. If there are fewer than two, facts that the filters guarantee fill the gap.
**Why:** The faith reason appears only if the *other* person shows their faith. The score stays the same in both directions, but what each person is told may not.
**Alternatives:** The same reasons for both people. That would either reveal a hidden faith, or hold back the faith reason from both.
**Decided by:** I asked for two or three reasons. Claude proposed the faith rule; I approved.

## 2026-12-16: Up to five suggestions a day, worked out on the first visit

**What:** The first visit of each UTC day removes yesterday's unanswered suggestions, then finds and saves the five best people. Later visits show the same list, and can fill it if it had fewer than five. Changing preferences doesn't reset the count.
**Why:** Edits and withdrawn consent apply at once, we store only who was shown, and there is no job to run. On a development computer, one visit took about 0.13 seconds with 5,000 possible people.
**Alternatives:** Working out scores for everyone overnight. Pages would be faster, but it needs a scheduler, goes stale, and stores data derived from sensitive answers for every pair. Keeping unanswered people in the list: the list would fill up with people someone isn't sure about.
**Trade-off:** The ranking is fixed, so unanswered people often come back the next day.
**Watch out:** The database query only narrows the search. Nothing in it may be stricter than `filters.ts` and `toMatchPerson`, which decide. This is why the gate still doesn't need a stored result.
**Decided by:** I set the limit of five, and chose from options to remove unanswered people. Claude recommended working it out on the first visit; I approved.
**Revisit when:** Someone has more than about 5,000 possible people, or `/app` regularly takes over half a second.

## 2026-12-16: A match is two likes, not a stored record

**Replaced** the same day by "A match is stored, and is also the conversation" above.
**What:** The `suggestion` table holds one row for each person shown to another, with their like or pass. Two people match when each has liked the other. Matches stay if someone's answers change later.
**Why:** Nothing can disagree, and two people liking each other at the same moment can't be missed.
**Alternatives:** A `match` table, which needs locking to handle likes made at the same moment.
**Decided by:** Claude proposed it; I approved.
**Revisit when:** Messaging or unmatching needs something to attach to a match.

## 2026-12-16: `jiti` runs the demo data script

**What:** `npm run seed` adds 66 invented people, only when the database and app are on localhost. Only `demo@example.test` has a password, which comes from `SEED_DEMO_PASSWORD`. The script runs with `jiti` 2.7.0, a development dependency.
**Why:** Node can't run the script alone, because Prisma's generated files import each other without file extensions. Prisma already installs this version of `jiti`.
**Alternatives:** `tsx`, which would be an extra download. Writing the script in SQL, which would skip the app's own consent code.
**Decided by:** Claude proposed it; I approved.

## 2026-12-16: Who can enter matching

**What:** People must be single and legally free to marry, want marriage or a long-term relationship that may lead to it, be ready for exclusivity, and agree to the community standards. Timeline, family involvement, and counseling never count. The rule is `findGateFailures` in `src/lib/readiness/gate.ts`, apart from any matching score. People see every reason they didn't pass.
**Why:** This is the core of the product. Everyone in matching should be ready for a serious relationship now, so nobody loses time on people who are casually browsing.
**Separated people don't pass:** They are usually still legally married, what separation means varies by country, and we can't verify it. They get their own message, because their situation is often temporary.
**"Not sure yet" doesn't pass:** The person isn't looking for commitment yet.
**Alternatives:** No gate, with intent shown only as a label, which is a weaker filter. Requiring a timeline under one year, which would exclude sincere people who want time to get to know someone. Letting separated people in with a label, which needs answers shown to others. Asking for an expected divorce date, which is more personal data we can't verify.
**Trade-offs:** Someone whose divorce becomes final during the 30-day wait must still wait it out. Answers are self-declared, and telling people the reasons makes the gate easier to game.
**Decided by:** I set the rules. Claude proposed how to treat separated people; I approved.

## 2026-12-16: Whether someone passes is worked out, not stored

**What:** The `readiness` table holds only the latest answers and when they were given. Pass, fail, waiting, and reconfirming are worked out from those on every visit, in `src/lib/readiness/status.ts`.
**Why:** The result can't disagree with the answers, and a change to the rules applies to everyone at once.
**Alternatives:** Storing the result, which is easier to query but goes stale. Keeping every attempt, which helps against gaming but stores more about people we turned away.
**Decided by:** Claude proposed it; I approved.
**Revisit when:** Matching needs to find everyone who passes with one database query.

## 2026-12-16: Readiness waiting and reconfirmation periods

**What:** Answers that don't pass can't be changed for 30 days, even if the person had passed before. Answers that pass must be reconfirmed after 12 months, and `/app` is closed until they are. Every submission restarts both periods.
**Why:** Without the wait, people could change answers until they pass. Reconfirming keeps answers true as lives change. Closing `/app` keeps the promise that everyone in matching is ready now.
**Because of the wait:** The standards are an "I agree / I don't agree" question instead of a checkbox, so that a missed box is a form error and not a 30-day wait. The form also explains the wait before people submit.
**Alternatives:** Retaking at any time, which is easy to game. Never reconfirming, which leaves stale answers.
**Trade-off:** Deleting the account and signing up again avoids the wait. Preventing that would mean keeping data about deleted users.
**Decided by:** I set the 30 days and 12 months. Claude proposed closing `/app`, applying the wait to edits, and the "I agree / I don't agree" question; I approved.

## 2026-12-16: Sensitive answers live in their own tables, with consent

**What:** Faith and "who I want to meet" each have a table whose consent date and wording version are mandatory. Withdrawing consent deletes the row. "Who I want to meet" counts as sensitive because, with gender, it can reveal sexual orientation.
**Why:** The database itself blocks saving these answers without consent, and withdrawal can't miss a field.
**Alternatives:** Columns on the profile plus a consent log. It keeps a history, but only our code would enforce consent. One consent for both: anyone unwilling to share their faith couldn't use the app.
**Trade-off:** No record remains of consent that was withdrawn. See the open questions in `privacy.md`.
**Decided by:** I required separate consent for faith, and chose two separate consents from options Claude gave. Claude proposed the separate tables; I approved.

## 2026-12-16: Three gender options

**What:** People choose woman, man, or non-binary. The same list is used for who they want to meet, where they can pick more than one.
**Why:** The list is short and clear for matching. Trans women and men choose woman or man, and the app never asks whether someone is trans.
**Alternatives:** Adding "self-describe" with free text: more inclusive, but it can't be matched on and may hold sensitive details that need consent. Only woman and man, which excludes non-binary people.
**Decided by:** Claude recommended it; I chose it from three options.
**Revisit when:** People tell us the list doesn't fit them. More options can be added later.

## 2026-12-16: Faith and worldview options

**What:** One flat list of 17 options plus "Other" with free text, sorted alphabetically in the reader's language. "Prefer not to say" is preselected and saves nothing.
**Why:** It covers the largest religions, smaller ones with worldwide communities, and people with none. Alphabetical order ranks no belief above another.
**Alternatives:** Including branches, such as Catholic or Sunni. They matter to many couples, but offering them for only some religions would be unfair.
**In matching:** Faith is used only with consent. When two faiths differ, the higher of the two stated importances decides how much it counts. "Prefer not to say" costs nothing in the score, but never meets someone's faith deal-breaker. A hidden faith doesn't meet one either.
**Trade-off:** Matching can't compare the text people write for "Other".
**Decided by:** I asked for an inclusive list with "other" and "prefer not to say". Claude proposed the options and their order; I approved.
**Revisit when:** People ask for branches. They should be added for every religion at once.

## 2026-12-16: Deal-breakers are lists of accepted answers

**What:** For each field, people choose the answers they would accept. An empty list means it isn't a deal-breaker. Languages need one in common. Someone who hasn't shared their faith doesn't meet a faith deal-breaker.
**Why:** It can express "Hindu, Sikh, or Jain", and it keeps hard filters apart from scored preferences.
**Alternatives:** One "must match mine" switch per field. Simpler, but it can only mean "the same as me".
**Limits:** Education isn't offered, because it is optional and people who left it blank would be excluded without knowing why.
**Decided by:** I chose this meaning from options Claude gave. Claude proposed leaving out education; I approved.

## 2026-12-16: The profile is saved in six sections

**What:** Each section is its own form. Columns can be empty, and `src/lib/profile/completeness.ts` decides what is required before `/app` opens.
**Why:** Short forms suit phones, and nobody loses a long form halfway.
**Alternatives:** One long form, which could make the columns mandatory in the database.
**Decided by:** Claude proposed it; I approved.

## 2026-12-16: City or region is free text

**What:** People type it. We turn away coordinates, long numbers, and most postcodes.
**Why:** A worldwide city list needs a large dataset or an outside service.
**Alternatives:** A city list or an outside location service. Both give cleaner data and distances, but bring cost, a dependency, and more location data to hold.
**Trade-off:** Some addresses can get through, some cities with long numbers in their name are refused, spellings differ, and matching can compare countries but not distances. Matching never reads this field: "my region" means a world region worked out from the country.
**Decided by:** I ruled out exact addresses and coordinates. Claude proposed free text; I approved.
**Revisit when:** Matching needs approximate distance.

## 2026-12-16: Country and language names come from JavaScript's `Intl`

**What:** We keep lists of standard codes. Names are produced on the server, in the reader's language.
**Why:** They are translated for free. Browsers can word names differently from our server, so they never produce them.
**Alternatives:** Names in `messages/`: full control, but about 460 strings per language.
**Watch out:** The names follow Unicode's choices, including for disputed places.
**Decided by:** Claude proposed it; I approved.

## 2026-12-16: One plain stylesheet

**What:** `src/app/[locale]/globals.css`, with no styling package. It uses start and end instead of left and right, for right-to-left languages.
**Why:** The forms need readable, touch-sized controls now, and the app has no design yet.
**Alternatives:** Tailwind: fast to work with, but a new dependency and way of writing styles. CSS Modules: separate styles for each component, which helps as the app grows. A component library: a ready-made look that is harder to make our own. No styling until a design exists, which leaves the forms hard to use on phones.
**Decided by:** Claude proposed it; I approved.
**Revisit when:** We design the app properly.

## 2026-12-16: Deleting an account needs the password, and happens at once

**What:** Better Auth's `deleteUser`, called from our own action. The database removes everything linked to the user, and a hook removes emailed links.
**Why:** A password stops someone with an open session from deleting the account. There is no waiting period, so "deleted" means deleted.
**Watch out:** For recent logins, Better Auth skips the password check when the password is empty. Our validation must keep rejecting an empty one; a browser test covers this.
**Alternatives:** Confirming by email, which depends on email delivery. A grace period, which keeps data people asked us to delete.
**Decided by:** I chose to build account deletion at this point. Claude proposed the password and deleting at once; I approved.

## 2026-12-16: Accounts use Server Actions, with no public Better Auth route

**What:** Forms call our own Server Actions, which validate, rate-limit, and then call Better Auth on the server. We don't add its usual `/api/auth` route.
**Why:** That route would let anyone skip our validation and limits. Better Auth's built-in limits count only by IP address and don't apply to calls made on the server.
**Alternatives:** Better Auth's browser client with the `/api/auth` route. Less code of ours, but every rule would have to be repeated in its hooks.
**Decided by:** Claude proposed it; I approved.
**Revisit when:** We add social login or a mobile app; both need the route.

## 2026-12-16: Access is checked where data is loaded, not in `proxy.ts`

**What:** Every page, action, and route handler that reads or changes private data checks the session and permissions itself, through functions such as `requireVerifiedUser()`. `src/proxy.ts` only handles languages.
**Why:** A check on the route can be bypassed, or forgotten when a page or action is added. A check next to the data protects every way of reaching it.
**Alternatives:** Relying on `proxy.ts` alone: one central place, but a single gap exposes data.
**Decided by:** I set the rule.

## 2026-12-16: Nobody can find out whether an email is registered

**What:** Sign-up, login, and password reset show the same message whether or not the email has an account. If someone signs up with a registered email, only its owner is told, by email. Emails are sent after the page responds, so the time taken doesn't reveal it either.
**Why:** On a dating app, confirming that someone has an account can expose them, for example to a partner, relative, or employer.
**Alternatives:** A clear "email already registered" error: easier to use, but it reveals who uses the app.
**Decided by:** I set the rule. Claude proposed how it works; I approved.

## 2026-12-16: Passwords are 12 to 128 characters, with no other rules

**What:** At least 12 characters and at most 128. No forced numbers or symbols.
**Why:** Length matters more than character rules, which push people to predictable patterns like "Password1!". The maximum stops huge inputs from tying up the server, because hashing is deliberately slow.
**Alternatives:** 8 characters with symbol rules: weaker in practice, and more annoying. No maximum, which can be abused.
**Decided by:** I set the minimum and ruled out symbol rules. Claude proposed the maximum; I approved.

## 2026-12-16: Sessions last 7 days and are not extended

**What:** People log in again every 7 days. A password reset ends all their sessions.
**Why:** A lost or shared device stays logged in for a limited time, and the app holds sensitive data.
**Alternatives:** 30 days, extended on each visit. More convenient, less safe.
**Decided by:** I required a password reset to end other sessions, and asked for the session length to be compared. Claude recommended 7 days; I approved.

## 2026-12-16: Sessions don't store IP addresses or browser details

**What:** Better Auth saves both with each session by default. We always save them empty.
**Why:** We collect only what we need, and an IP address can reveal where someone is.
**Alternatives:** Storing them to show "your active devices" and spot suspicious logins. That is useful for security, and could be added later with a time limit.
**Watch out:** Rate limits still count attempts by IP address, as a keyed hash that expires within an hour. See the next entry.
**Decided by:** Claude proposed it; I approved.

## 2026-12-16: Rate-limit counts are stored in the database

**What:** Attempts are counted per email and per IP address in the `rate_limit` table. Limits are in `src/lib/rate-limit.ts`. Keys are keyed hashes, so the table can't be read back as emails or addresses.
**Why:** Counts survive deploys and are shared between servers.
**Alternatives:** Memory (faster, but resets on every deploy). Redis (another service to run).
**Trade-offs:** Someone can block another person's login for up to 15 minutes by using up their attempts. The IP address is the last `x-forwarded-for` entry, which assumes exactly one trusted proxy.
**Decided by:** I required rate limits and asked for memory and a database to be compared. Claude recommended the database; I approved.
**Revisit when:** We choose a host (check the IP rule), or traffic makes the queries a burden.

## 2026-12-16: No magic-link login for now

**What:** Login is by email and password only.
**Why:** Magic links make every login depend on email delivery, and we have no email service yet. Leaving them out also keeps the first version smaller.
**Alternatives:** Magic links only: no passwords to leak, but nobody can log in when email is slow. Both: more to build and test.
**Decided by:** I asked whether to add it later. Claude recommended waiting; I approved.
**Revisit when:** A real email service is running reliably.

## 2026-12-16: Strict 18+ check

**What:** "Today" is the date in the last time zone to reach it (UTC-12), and people born on Feb 29 turn 18 on Mar 1. The sign-up action checks this, and so does a hook on every new account.
**Why:** We don't know a person's time zone, and nobody under 18 may join.
**Trade-off:** Some people must wait up to about a day after their birthday starts.
**Alternatives:** The server's own date (lets some people in hours early). Storing only "is over 18" (less data, but no evidence of the check, and profiles will need age).
**Decided by:** I required an 18+ check on the server. Claude proposed the strict time zone and Feb 29 rules; I approved.

## 2026-12-16: Emailed links expire soon and work once

**What:** Links to confirm an email last 24 hours, and links to reset a password last 1 hour. Each works once. A password reset ends all the person's sessions, so they log in again.
**Why:** Short-lived, single-use links limit the damage if an email is forwarded or an inbox is broken into. Ending every session removes anyone who got in with the old password.
**Alternatives:** 6-digit codes: easier on phones, but they need limits against guessing. Longer expiry: more convenient, less safe.
**Decided by:** I set the rule.

## 2026-12-16: Our own record of verification links

**What:** Each verification link is recorded, hashed, and deleted on use. The link opens a page with a button instead of confirming immediately.
**Why:** Better Auth's links are signed but not recorded, so a second use still reports success. The button is there because email security scanners open links, which would use them up.
**Watch out:** This relies on Better Auth's `internalAdapter`. The browser tests for used and expired links will catch a change in it.
**Alternatives:** Better Auth's links as they are, which wouldn't really be single-use. Confirming as soon as the link opens, which email scanners would trigger.
**Decided by:** I required links that work only once. Claude proposed the record and the button; I approved.

## 2026-12-16: Emails go to the console or a file, on localhost only

**What:** `EMAIL_TRANSPORT` is `console` for development and `file` for browser tests. The server won't start with either unless `BETTER_AUTH_URL` is a localhost address.
**Why:** Both leave working links in plain text. The check uses the address, not `NODE_ENV`, because the browser tests run a production build. Tests read files from disk, so there is no test page or endpoint to expose.
**Consequence:** The app can't be deployed until a real email service is added.
**Alternatives:** A test-only API route (dangerous if ever exposed). A local mail server (another service to run).
**Decided by:** I asked for console emails in development and a test setup that can't be turned on in production. Claude proposed the file option and the localhost rule; I approved.

## 2026-12-16: Prisma client generated as CommonJS

**What:** `moduleFormat = "cjs"` in `prisma/schema.prisma`. Prisma's generated code uses JavaScript's older module format instead of the newer one, ESM.
**Why:** Playwright loads TypeScript as CommonJS and can't read the default format, and the tests use the client to check the database.
**Alternatives:** Moving the whole project to ESM, or having the tests query the database without Prisma. Both are more work, with no benefit to users.
**Decided by:** Claude chose it while building and told me afterwards.

## 2026-12-16: Better Auth for login

**What:** Use Better Auth, pinned to 1.7.30, with its built-in Prisma adapter.
**Why:** Auth.js is now maintained by the Better Auth team, which makes only security and urgent fixes there and recommends Better Auth for new projects. Better Auth also hashes passwords itself, so we write no cryptography. It stores accounts in our own PostgreSQL database through Prisma.
**Alternatives:** Auth.js, which an earlier README listed: a new project shouldn't start on a library in maintenance mode. Building it ourselves, which is too risky. A hosted service such as Clerk or Auth0, which costs money and gives us less control over sensitive data.
**Decided by:** I chose it. My first project files named Auth.js, and I changed `CLAUDE.md` to Better Auth on 2026-12-14.

## 2026-12-16: Prisma 7, not Prisma 8

**What:** Pin `prisma`, `@prisma/client`, and `@prisma/adapter-pg` to 7.10.1. Always upgrade the three together.
**Why:** Prisma 8 is still a release candidate, and Better Auth doesn't support it yet. It also replaces `prisma migrate dev` with a different workflow.
**Alternatives:** Prisma 8, which is too early for the reasons above. Prisma 6, which is older and would need a major upgrade sooner.
**Decided by:** Claude proposed it; I approved.
**Watch out:** npm's `latest` tag for `prisma` points to the version 8 release candidate. Running `npm install prisma@latest`, as Prisma's own update message suggests, would break the setup.
**Revisit when:** Prisma 8 is stable and Better Auth supports it.

## 2026-12-16: TypeScript 6, not TypeScript 7

**What:** Pin TypeScript to 6.0.3.
**Why:** `typescript-eslint`, which our lint rules depend on, supports only versions below 6.1.
**Alternatives:** TypeScript 7 without those lint rules, which would let more mistakes through. A different lint tool, which would mean replacing the rules that come with Next.js.
**Decided by:** Claude proposed it; I approved.
**Revisit when:** `typescript-eslint` supports TypeScript 7.

## 2026-12-16: PostgreSQL 18, not PostgreSQL 19

**What:** PostgreSQL for the database, using the `postgres:18.7` image for local development.
**Why PostgreSQL:** Our data is relational: people, likes, matches, and messages all link to each other. We also use its list columns, such as for languages, and its row locks, so that two likes at the same moment make one match.
**Why version 18:** PostgreSQL 19 was released in November 2026, and Prisma 7's list of supported versions stops at 18.
**Alternatives:** MySQL: capable, but has no list columns. SQLite: the simplest to run, but allows only one writer at a time. MongoDB: a weaker fit for linked data. We didn't formally compare these at the time.
**Image:** We use the standard image, not the smaller `alpine` one, because it sorts text using the same system library as most hosted databases. That matters for names in many languages.
**Decided by:** I chose PostgreSQL. Claude proposed version 18; I approved.
**Revisit when:** Our version of Prisma supports PostgreSQL 19.

## 2026-12-16: Language in the URL, with English unprefixed

**What:** English lives at `/about`; other languages get a prefix, such as `/fr/about`. Pages live in `src/app/[locale]/`, using `next-intl`.
**Why:** Each language has its own link that people can share and search engines can index. `next-intl` also handles plurals, dates, and language detection.
**Alternatives:** Prefixing every language (longer English links). Keeping the language in a cookie only (links can't point to a language). A hand-built dictionary (no extra package, but we'd have to write plurals, dates, and routing ourselves).
**Decided by:** I asked for translations with English as the default. Claude recommended this form of address and I chose it. Claude proposed `next-intl`; I approved.

## 2026-12-16: Environment variables are checked when the server starts

**What:** `src/instrumentation.ts` validates variables with Zod at startup. If one is missing or wrong, the app prints its name, never its value, and exits.
**Why:** Problems surface immediately instead of on a user's first request. Builds don't need real secrets.
**Alternatives:** Checking in `next.config.ts`, which would also run during builds and so require secrets there.
**Decided by:** I asked for a check with Zod at startup. Claude proposed where it runs; I approved.

## 2026-12-16: Browser tests run against a production build and their own database

**What:** Locally and in CI, Playwright tests a production build on port 3100, using a database named like the main one plus `_e2e`.
**Why:** Tests never touch development data, can run while `npm run dev` is open, and behave the same in both places.
**Trade-off:** Local runs build first, so they start more slowly.
**Alternatives:** Testing the development server, as we did before there was a database.
**Decided by:** Claude proposed it; I approved.

## 2026-12-16: No AGENTS.md from Next.js

**What:** `agentRules` and `experimental.agentUpgrade` are off in `next.config.ts`, so Next.js doesn't create its instruction file for AI tools.
**Why:** Otherwise `next dev` writes an `AGENTS.md` file into the project on every start. `CLAUDE.md` is our single source of project rules, and two files could disagree.
**Alternatives:** Keeping both files. Making `AGENTS.md` point to `CLAUDE.md`, which would help if we used other AI tools.
**Trade-off:** This also turns off Next.js's security upgrade reminders in the terminal, so check `npm audit` regularly.
**Decided by:** Claude chose it while building and told me afterwards.
**Revisit when:** We start using an AI tool that reads `AGENTS.md`.

## 2026-12-16: Accepted `npm audit` warning in Prisma's command-line tool

**What:** `npm audit` reports 3 high-severity findings. All three are one issue: a slow regular expression in `effect` 3.20.0, which Prisma 7.10.1 pins ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)).
**Why accepted:** The package is used by Prisma's command-line tool to read our own config file, not by the running app to handle user input. npm's suggested fix downgrades Prisma to version 6.
**Alternatives:** Forcing a newer `effect` with npm `overrides`, a combination Prisma hasn't released or tested.
**Decided by:** Claude chose to leave it while building and told me afterwards.
**Revisit when:** A new Prisma 7 release updates `effect`, and at the latest before the first deployment.

## 2026-12-07: Next.js, PostgreSQL, and Prisma

**What:** Next.js (App Router) with TypeScript for the app, PostgreSQL for the database, and Prisma to access it.
**Why:** Next.js keeps pages and server code in one project, which is manageable for one developer. Our data is relational, because people, likes, matches, and messages all link to each other. Prisma gives typed queries and versioned migrations.
**Alternatives:** A separate frontend and backend: more moving parts. MongoDB: weaker for linked data. Raw SQL or Drizzle instead of Prisma: more control, but more manual work.
**Decided by:** I chose them. They were in the README and `CLAUDE.md` from the first commit.
