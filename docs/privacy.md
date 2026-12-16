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
| Date of birth | Checking that the person is 18 or older; later, showing age. Never shown to others | Yes: identity | Needed to provide the account | Not decided | With the account |
| Time the Terms and Privacy Policy were accepted | Evidence that they were accepted | No | Needed to provide the account | Not decided | With the account |
| Language | Writing emails in the person's language | No | Needed to provide the account | Not decided | With the account |
| Login sessions | Keeping the person logged in | Yes: security | Needed to provide the account | Valid for 7 days | On logout or password reset, or with the account. Expired ones are not cleaned up yet |
| Emailed links, only as hashes | Confirming an email, resetting a password | Yes: security | Needed to provide the account | Valid for 24 hours or 1 hour | On use, or with the account. Some unused ones may remain after they expire |
| Display name, gender, country, city or region, languages | Describing the person, and later matching | Gender: see below | Needed to provide the service | Not decided | Edited by the person, or with the account |
| Relationship history, children, relocation, education, occupation | Later matching on family plans and life stage | Personal, but not a GDPR special category | Needed to provide the service; education and occupation are optional | Not decided | Edited by the person, or with the account |
| "About me" and "what I'm looking for" | Describing the person in their own words | Possibly: people can write anything | Needed to provide the service | Not decided | Edited by the person, or with the account |
| Deal-breakers, except faith | Later matching | Personal, but not a GDPR special category | Optional | Not decided | Edited by the person, or with the account |
| Who they want to meet | Later matching | **Yes: with gender, can reveal sexual orientation** | **Explicit consent, asked separately** | Until consent is withdrawn | On withdrawal, or with the account |
| Faith or worldview, its importance in a partner, accepted faiths | Later matching | **Yes: religious or philosophical beliefs** | **Explicit consent, asked separately. Always optional** | Until consent is withdrawn | On withdrawal, or with the account |
| Readiness answers: current status, relationship goal, marriage timeline, exclusivity, family involvement, counseling, agreement to the community standards, and when they were given | Deciding whether the person can enter matching. Never shown to others | Personal, but not a GDPR special category | Needed to provide the service | Not decided. Only the latest answers are kept | Replaced by new answers, or with the account |
| When each consent was given, and to which wording | Evidence of consent | No | Needed to show we have consent | Until consent is withdrawn | With the answers it covers |
| Attempt counts, by keyed hash of email or IP address | Slowing down password guessing and unwanted emails | No | Needed for security | 15 minutes to 1 hour | Automatically, as new attempts arrive |

Legal grounds in the "Consent" column are our working assumption and need legal review.

**Chosen not to store:** IP addresses and browser details (Better Auth saves them by default), dates of birth of people rejected for being under 18, street addresses, postcodes, and coordinates, whether someone prefers not to share their faith (nothing is saved at all), and earlier readiness answers or a record of failing.

**Cookies:** logging in sets one cookie, `better-auth.session_token` (with a `__Secure-` prefix on https). It is needed for login, can't be read by scripts, and lasts 7 days.

## How consent works

- Faith and "who I want to meet" each have their own table and their own checkbox, never ticked in advance. The consent date and wording are mandatory columns, so the database can't hold the answers without them.
- Withdrawing consent deletes the row: the answers and the record of consent together.
- Faith is never required. "Who I want to meet" is, because matching can't work without it, so withdrawing that consent closes `/app` until the person answers again.
- If the wording of a request changes meaning, update its version in `src/lib/profile/consent.ts`. The next edit then asks again. Answers given under the old wording stay until then.

**Known limit:** the city field turns away coordinates, long numbers, and most postcodes, but it can't recognise every street address.

## The readiness gate

- The answers decide automatically whether someone can enter matching. The rules are in `src/lib/readiness/gate.ts`, and people who don't pass see every reason.
- People who don't pass keep their account and profile, can answer again after 30 days, and can delete everything at any time.
- Only the person can see their answers.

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
- Who handles privacy requests and data breaches?
