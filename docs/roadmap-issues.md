# Roadmap issues

Drafts to copy into GitHub: one issue per section, with the heading as the title. Delete this file once the issues exist, and link to them from the README instead.

Every issue also has to meet the "Definition of Done" in `CLAUDE.md`, and add any new data to the inventory in `docs/privacy.md`.

---

## Photo upload with location data removed

**Goal:** People can add photos to their profile without revealing where the photos were taken.

**Acceptance criteria**

- [ ] People can add, reorder, describe, and delete their own photos, up to a set limit
- [ ] The server checks the real file type, file size, and image dimensions, not only the file name
- [ ] Every photo is re-encoded on the server, and the original is never stored
- [ ] A test uploads a photo with GPS data and confirms that no metadata is left
- [ ] Photos appear on suggestions and matches, through `toCard()`
- [ ] Only people who may see the profile can load the photo. A link stops working for everyone else, including after an unmatch
- [ ] Photos never affect the compatibility score
- [ ] Uploads are rate-limited

**Privacy notes**

- Photos can reveal faith, ethnicity, health, or other people. Decide the legal ground before building
- Deleting a photo or the account must delete the stored files too, including resized copies
- Choosing a storage company means personal data leaves our database. Log that decision

**To decide first:** where files are stored, whether a photo is required, and whether photos are checked before others see them.

---

## Block and report

**Goal:** People can stop someone from reaching them at once, and tell us about harmful behaviour.

**Acceptance criteria**

- [ ] People can block someone from a suggestion, a match, or a conversation
- [ ] After a block, neither person sees the other anywhere: suggestions, matches, messages, unread counts, or direct links
- [ ] Blocking closes any match between the two. The blocked person isn't told
- [ ] People can see and undo their own blocks. Undoing one doesn't reopen the match
- [ ] People can report someone with a reason and optional details, and can block in the same step
- [ ] A report can still be made after the other person unmatched
- [ ] A report keeps its own copy of what it is about, so it survives an unmatch or a deleted account
- [ ] Reports are rate-limited
- [ ] Tests check the block in both directions, in every query and route that shows another person

**Privacy notes**

- The reported person must never learn who reported them
- Reports can quote private messages. Tell the reporter exactly what will be shared, and limit who can read it
- Set how long reports and closed conversations are kept. `docs/decisions.md` leaves this to this feature
- A report kept after someone deletes their account needs its own legal ground and an end date

---

## ID and photo verification

**Goal:** People can show that they are a real adult and the person in their photos.

**Depends on:** Photo upload.

**Acceptance criteria**

- [ ] People can start verification from their profile, and see whether it is waiting, passed, or failed
- [ ] A verified person has a badge on their card. It says what was checked and doesn't promise that they are safe
- [ ] Someone whose ID shows they are under 18 loses access at once
- [ ] People who fail can try again a limited number of times, or ask for a human review
- [ ] Changing photos removes the photo part of the verification
- [ ] Results from the verification company are authenticated before we trust them

**Privacy notes**

- Store only the result, its date, and the method. Never store ID images or document numbers
- Comparing faces uses biometric data, a special category under GDPR. It needs explicit consent and another way to verify for people who refuse
- Faith, ethnicity, or gender shown on an ID must not be saved or used to change the profile
- Check where the company processes data, how long it keeps it, and that it deletes it on request

**To decide first:** which company to use, its cost and country coverage, and whether verification is optional.

---

## Admin moderation dashboard

**Goal:** Trusted staff can review reports and act on them fairly, with a record of what they did.

**Depends on:** Block and report.

**Acceptance criteria**

- [ ] Only accounts with a moderator role can open it, checked on the server for every request. Nobody can give themselves the role
- [ ] Moderators log in with a second factor
- [ ] Reports can be listed, filtered by status, and assigned to a moderator
- [ ] Moderators can dismiss a report, warn someone, suspend them, or ban them, always with a reason
- [ ] A suspended or banned person leaves suggestions and messaging at once, and their sessions end
- [ ] The person is told what happened and why, and how to appeal. They are never told who reported them
- [ ] Every view and action is recorded in a log that moderators can't edit
- [ ] Moderators can't handle reports about themselves

**Privacy notes**

- Moderators see only what a report contains, not whole profiles or every conversation
- Faith and "who I want to meet" stay hidden unless the report is about them
- Keeping a banned person from returning means keeping some data after deletion. Decide how little is enough, and for how long
- `docs/privacy.md` must say that staff can read reported messages

---

## Data export, and completing account deletion

**Goal:** People can download everything we hold about them, and nothing is kept longer than it needs to be.

Immediate account deletion already works at `/delete-account`. This issue covers export and the gaps around deletion.

**Acceptance criteria**

- [ ] People can download their data from their profile, after entering their password again
- [ ] The file is a common format, such as JSON, and covers every table in the inventory in `docs/privacy.md`
- [ ] It never contains password hashes, session tokens, or rate-limit records
- [ ] A test fails if a new table with user data is missing from the export
- [ ] Exports are rate-limited, and no copy is left on the server
- [ ] Each kind of data in the inventory has a set time limit instead of "Not decided"
- [ ] Expired sessions, expired links, and accounts that were never verified are deleted automatically
- [ ] People are offered an export before they delete their account

**Privacy notes**

- An export must not reveal other people's private data, such as who passed on the person
- Decide whether messages received, and closed conversations, are included. This is an open question in `docs/privacy.md`
- The file is very sensitive. Say so before the download

---

## More languages

**Goal:** People can use the whole app in their own language, including one written right to left.

**Acceptance criteria**

- [ ] At least two new languages, one of them right-to-left, following the steps in `src/i18n/routing.ts`
- [ ] People can switch language on every page. The choice is remembered, and emails use it too
- [ ] A test fails if a language is missing text that `en.json` has, or has text that it doesn't
- [ ] Plurals, dates, numbers, and lists follow each language's rules
- [ ] Browser tests cover the main steps in the right-to-left language
- [ ] A fluent speaker has reviewed each translation, especially faith, consent, and safety wording

**Privacy notes**

- A consent request must mean the same in every language. A translation that changes the meaning needs a new version in `src/lib/profile/consent.ts`
- Terms and privacy text need a legal review in each language
- Don't guess someone's faith, culture, or country from their language
- Profiles and messages must not be sent to an outside translation service without consent

**To decide first:** which languages, and who reviews them.

---

## Email notifications

**Goal:** People hear about new matches and messages without having the app open.

**Acceptance criteria**

- [ ] A real email service works behind `EmailSender`, and the app can start on an address other than localhost
- [ ] People can turn on emails for new matches and for new messages, separately
- [ ] Several messages close together cause one email, and none is sent for messages already read
- [ ] Every notification has an unsubscribe link that works without logging in
- [ ] Nothing is sent after an unmatch, a block, or account deletion, or to an unverified address
- [ ] Emails are in the person's language
- [ ] Failed emails are retried a limited number of times and never hold up a page

**Privacy notes**

- An email can be seen on a shared screen. It must not contain message text, names, faith, or anything that reveals who someone wants to meet. The sender name and subject should be discreet too
- The email company will process addresses. It needs a data processing agreement and must be listed in `docs/privacy.md`
- Turn off open and click tracking
- Never log addresses, links, or email content

**To decide first:** which email service, and whether notifications start on or off. Off is safer for privacy.
