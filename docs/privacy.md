# Privacy

How MatchMadeOnX handles personal data. This is an internal working document, not the public privacy policy, and it is not legal advice.

## Current status

The app has no accounts and no database tables, so **it stores no personal data yet**.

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
| None yet | | | | | |

## Open questions

To settle before launch, with legal advice where needed:

- How long do we keep each kind of data, including after an account is deleted?
- How do we verify age without collecting more than we need?
- Where is data hosted, and which laws apply beyond GDPR?
- Which outside services process user data (hosting, email, photo storage)?
- Who handles privacy requests and data breaches?
