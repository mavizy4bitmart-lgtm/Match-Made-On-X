# Privacy

How MatchMadeOnX handles personal data. This is an internal working document, not the public privacy policy, and it is not legal advice.

## Current status

People can create an account, so **the app now stores personal data**. The inventory below lists all of it. People can delete their account at `/delete-account`. Nobody can export their data yet; that must exist before launch.

The translation library (`next-intl`) may set one cookie, `NEXT_LOCALE`, including on a first visit. It holds only the page's language code (such as `en`) and ends with the browser session.

## Rules every feature must follow

These come from the Security & Privacy section of `CLAUDE.md`, which takes precedence if the two ever differ.

- **Adults only.** 18+ is enforced on the server.
- **Consent first.** Faith, beliefs, and other sensitive data need explicit consent before they are stored or used for matching (required by GDPR for EU users).
- **Collect the minimum.** If a feature doesn't need a piece of data, don't ask for it.
- **Coarse location only.** Never store or show an exact location. Remove GPS and other metadata from photos.
- **User control.** People can export their data and fully delete their account.
- **Private by default.** Users can reach only their own data and their mutual matches.
- **Nothing personal in logs.** No personal data, message content, or tokens.

## Data inventory

Add a row in the same change that starts storing a new kind of data.

| Data | Why we need it | Sensitive? | Consent | Kept for | Deleted how |
|---|---|---|---|---|---|
| Email address | Logging in, and sending account emails | No | Needed to provide the account | Not decided | With the account |
| Password, only as a hash | Logging in | Yes: security | Needed to provide the account | Until changed | With the account |
| Date of birth | Checking that the person is 18 or older, matching by age, and showing their age. The date itself is never shown to others | Yes: identity | Needed to provide the account | Not decided | With the account |
| Time the Terms and Privacy Policy were accepted | Evidence that they were accepted | No | Needed to provide the account | Not decided | With the account |
| Language | Writing emails in the person's language | No | Needed to provide the account | Not decided | With the account |
| Login sessions | Keeping the person logged in | Yes: security | Needed to provide the account | Valid for 7 days | On logout or password reset, or with the account. Expired ones are not cleaned up yet |
| Emailed links, only as hashes | Confirming an email, resetting a password | Yes: security | Needed to provide the account | Valid for 24 hours or 1 hour | On use, or with the account. Some unused ones may remain after they expire |
| Display name, gender, country, city or region, languages | Matching. All but gender are shown to the people they are suggested to | Gender: see below | Needed to provide the service | Not decided | Edited by the person, or with the account |
| Relationship history, children, relocation, education, occupation | Matching on family plans and life stage. Not shown directly, but a reason such as "You both want children" reveals an answer | Personal, but not a GDPR special category | Needed to provide the service; education and occupation are optional | Not decided | Edited by the person, or with the account |
| "About me" and "what I'm looking for" | Describing the person in their own words. Only "About me" is shown to others | Possibly: people can write anything | Needed to provide the service | Not decided | Edited by the person, or with the account |
| Preferred age range and where to look | Matching. Never shown to others | No | Needed to provide the service | Not decided | Edited by the person, or with the account |
| Deal-breakers, except faith | Matching. Never shown to others | Personal, but not a GDPR special category | Optional | Not decided | Edited by the person, or with the account |
| Who they want to meet | Matching. Being suggested to someone shows that they want to meet that person's gender | **Yes: with gender, can reveal sexual orientation** | **Explicit consent, asked separately** | Until consent is withdrawn | On withdrawal, or with the account |
| Faith or worldview, its importance in a partner, accepted faiths | Matching. Only the faith can be shown to others, and only with a second consent | **Yes: religious or philosophical beliefs** | **Explicit consent, asked separately. Always optional** | Until consent is withdrawn | On withdrawal, or with the account |
| Readiness answers: current status, relationship goal, marriage timeline, exclusivity, family involvement, counseling, agreement to the community standards, and when they were given | Deciding whether the person can enter matching. Timeline and family involvement also count in the score. Not shown directly, but a reason such as "Similar marriage timeline" reveals a shared answer | Personal, but not a GDPR special category | Needed to provide the service | Not decided. Only the latest answers are kept | Replaced by new answers, or with the account |
| Who was suggested to whom, and likes and passes with their times | Daily suggestions, never repeating someone (also after an unmatch), and matches. A like is shown to the other person only when it is mutual. A pass is never shown | **Possibly: likes can reveal sexual orientation** | Needed to provide the service: see the open questions | Unanswered: until the person's next visit on a later day. Likes and passes: not decided | With either person's account |
| Who matched with whom, when, and when one of them unmatched. Not which of them | Conversations between matches | **Possibly: can reveal sexual orientation** | Needed to provide the service: see the open questions | Not decided | With either person's account |
| Messages, who sent them, and when | Letting two matched people talk. Only those two can read them, and only until one unmatches | **Possibly: people can write anything** | Needed to provide the service | Not decided. After an unmatch they stay stored, but nobody can open them in the app | With either person's account, including the other person's messages |
| The latest message each person has seen in a conversation | Unread counts. Never shown to the other person | No | Needed to provide the service | Only the latest is kept | With either person's account |
| When each consent was given, and to which wording | Evidence of consent | No | Needed to show we have consent | Until consent is withdrawn | With the answers it covers |
| Attempt counts, by keyed hash of email or IP address | Slowing down password guessing and unwanted emails, and mass messages | No | Needed for security | 1 minute to 1 hour | Automatically, as new attempts arrive |

Legal grounds in the "Consent" column are our working assumption and need legal review.

**Chosen not to store:** IP addresses and browser details (Better Auth saves them by default), dates of birth of people rejected for being under 18, street addresses, postcodes, and coordinates, whether someone prefers not to share their faith (nothing is saved at all), and earlier readiness answers or a record of failing.

**Never stored:** compatibility scores and the reasons shown. They are worked out on each visit.

**Cookies:** logging in sets one cookie, `better-auth.session_token` (with a `__Secure-` prefix on https). It is needed for login, can't be read by scripts, and lasts 7 days.

## How consent works

- Faith and "who I want to meet" each have their own table and their own checkbox, never ticked in advance. The consent date and wording are mandatory columns, so the database can't hold the answers without them.
- Withdrawing consent deletes the row: the answers and the record of consent together.
- Faith is never required. "Who I want to meet" is, because matching can't work without it, so withdrawing that consent closes `/app` until the person answers again.
- Showing a faith to others is a separate consent with its own checkbox, date, and wording. It is optional, and unticking it hides the faith at once.
- Withdrawing consent for "who I want to meet" removes the person from everyone's suggestions at once. Their likes, passes, and matches stay, because deleting them would bring back people who were passed on. The form says so.
- If the wording of a request changes meaning, update its version in `src/lib/profile/consent.ts`. The next edit then asks again. Answers given under the old wording stay until then.

**Known limit:** the city field turns away coordinates, long numbers, and most postcodes, but it can't recognise every street address.

## The readiness gate

- The answers decide automatically whether someone can enter matching. The rules are in `src/lib/readiness/gate.ts`, and people who don't pass see every reason.
- People who don't pass keep their account and profile, can answer again after 30 days, and can delete everything at any time.
- Nobody else sees the answers themselves. Two people who gave the same answer on timeline or family involvement may both be told that they have it in common.

## What others can see

- Only people someone is suggested to, and their matches, see anything about them: display name, age, country, city or region, languages, "About me", and their faith if they chose to show it. `src/lib/matching/card.ts` is the only place that builds this.
- They also see two or three reasons for the suggestion, which can reveal a shared answer. Reasons never mention a faith that the other person hides.
- A hidden faith doesn't satisfy other people's faith deal-breakers, because being suggested would then reveal it.
- Suggestions must never be written to logs.

## Messages

- Only the two people in a match can read or send, and only while it is open. The server checks this on every request. The one rule is `activeMatchOf` in `src/lib/messaging/access.ts`.
- Messages are not end-to-end encrypted. Whoever runs the database can read them, and we must never tell people otherwise.
- Message text must never appear in logs, error reports, page titles, or addresses. The address of a conversation holds only a random ID.
- Either person can unmatch, which closes the conversation for both. The other person isn't told who did it.
- Deleting an account deletes its conversations for both people, in the same step.

## Open questions

To settle before launch, with legal advice where needed:

- How long do we keep each kind of data, including after an account is deleted?
- Withdrawing consent leaves no record that it was ever given. Do we need to keep one, and for how long?
- "Who I want to meet" is required to use the app. Is consent still freely given in that case?
- People can write sensitive things in the free-text answers without giving explicit consent. Is a hint enough?
- When do we delete accounts whose email was never confirmed?
- How do we verify age without collecting more than we need? Today people state their own date of birth, and nothing stops a second try with a different one.
- Emailed links contain a token in the address. How do we keep those addresses out of our host's request logs?
- Where is data hosted, and which laws apply beyond GDPR?
- Which outside services process user data (hosting, email, photo storage)?
- The readiness gate is an automated decision with no human review. Does GDPR Article 22 apply, and do people need a way to contest the result?
- How long do we keep the answers of someone who didn't pass and never came back?
- How long do we keep messages, and those of closed conversations? Decide this with the reporting feature. Until then they are kept although nobody can open them.
- When a person exports their data, do they get messages they received, and messages from conversations that are closed?
- Messages can contain sensitive details, such as faith or health, about the sender or someone else. Is the legal ground right?
- Likes and matches can reveal sexual orientation. Do they need explicit consent, and should withdrawing consent for "who I want to meet" delete them?
- How long do we keep passes? Deleting them would let people be suggested again.
- Ranking people by their answers is profiling under GDPR. What must we explain to people, and can they object?
- Who handles privacy requests and data breaches?
