# Privacy

How MatchMadeOnX handles personal data. This is an internal working document, not the public privacy policy, and it is not legal advice.

## Current status

People can create an account, so **the app now stores personal data**. The inventory below lists all of it. Nobody can delete their account or export their data yet; both must exist before launch.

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
| Email address | Logging in, and sending account emails | No | Needed to provide the account | Not decided | No way yet |
| Password, only as a hash | Logging in | Yes: security | Needed to provide the account | Until changed | With the account |
| Date of birth | Checking that the person is 18 or older; later, showing age. Never shown to others | Yes: identity | Needed to provide the account | Not decided | With the account |
| Time the Terms and Privacy Policy were accepted | Evidence that they were accepted | No | Needed to provide the account | Not decided | With the account |
| Language | Writing emails in the person's language | No | Needed to provide the account | Not decided | With the account |
| Login sessions | Keeping the person logged in | Yes: security | Needed to provide the account | Valid for 7 days | On logout or password reset, or with the account. Expired ones are not cleaned up yet |
| Emailed links, only as hashes | Confirming an email, resetting a password | Yes: security | Needed to provide the account | Valid for 24 hours or 1 hour | On use. Some unused ones may remain after they expire |
| Attempt counts, by keyed hash of email or IP address | Slowing down password guessing and unwanted emails | No | Needed for security | 15 minutes to 1 hour | Automatically, as new attempts arrive |

Legal grounds in the "Consent" column are our working assumption and need legal review.

**Chosen not to store:** IP addresses and browser details (Better Auth saves them by default), dates of birth of people rejected for being under 18, and names (until profiles exist).

**Cookies:** logging in sets one cookie, `better-auth.session_token` (with a `__Secure-` prefix on https). It is needed for login, can't be read by scripts, and lasts 7 days.

## Open questions

To settle before launch, with legal advice where needed:

- How long do we keep each kind of data, including after an account is deleted?
- When do we delete accounts whose email was never confirmed?
- How do we verify age without collecting more than we need? Today people state their own date of birth, and nothing stops a second try with a different one.
- Emailed links contain a token in the address. How do we keep those addresses out of our host's request logs?
- Where is data hosted, and which laws apply beyond GDPR?
- Which outside services process user data (hosting, email, photo storage)?
- Who handles privacy requests and data breaches?
