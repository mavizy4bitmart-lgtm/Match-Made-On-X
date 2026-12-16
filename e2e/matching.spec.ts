import { randomInt } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import messages from "../messages/en.json";
import {
  COUNTRY_CODES,
  LANGUAGE_CODES,
} from "../src/lib/profile/places-and-languages";
import {
  addCompleteProfile,
  addReadiness,
  addUser,
  countUserData,
  findSuggestions,
  findUser,
  moveSuggestionsToYesterday,
  setDateOfBirth,
} from "./support/database";
import {
  bornYearsAgo,
  button,
  expect,
  expectHeading,
  logIn,
  newEmail,
  PASSWORD,
  signUpAndVerify,
  test,
} from "./support/test";

const t = messages.Matching;
type Profile = NonNullable<Parameters<typeof addCompleteProfile>[2]>;
type Readiness = Parameters<typeof addReadiness>[1];

interface Person {
  name: string;
  profile?: Profile;
  readiness?: Readiness;
}

/**
 * A corner of the world for one test. People in it only accept each other's
 * country, language, and exact age, so people left over from other tests, which
 * share the database, are never suggested.
 */
function newPocket() {
  const country = COUNTRY_CODES[randomInt(COUNTRY_CODES.length)];
  const language = LANGUAGE_CODES[randomInt(LANGUAGE_CODES.length)];
  const age = randomInt(20, 90);
  const dateOfBirth = new Date(bornYearsAgo(age, -100));

  const shared: Profile = {
    country,
    languages: [language],
    acceptedLanguages: [language],
    ageMin: age,
    ageMax: age,
    searchArea: "MY_COUNTRY",
  };
  const asMan: Profile = { gender: "MAN", genders: ["WOMAN"] };

  async function addAnswers(email: string, person: Person) {
    await addCompleteProfile(email, person.name, {
      ...shared,
      ...person.profile,
    });
    await addReadiness(email, person.readiness);
  }

  return {
    age,
    /** Adds a man who exists only in the database. */
    async addMan(person: Person): Promise<string> {
      const email = newEmail();
      await addUser(email, dateOfBirth);
      await addAnswers(email, {
        ...person,
        profile: { ...asMan, ...person.profile },
      });
      return email;
    },
    /** Signs up a real account, logs in, and waits for it to land somewhere. */
    async logInAs(
      page: Page,
      person: Person & { isMan?: boolean },
    ): Promise<string> {
      const email = newEmail();
      await signUpAndVerify(page, email);
      await setDateOfBirth(email, dateOfBirth);
      await addAnswers(email, {
        ...person,
        profile: { ...(person.isMan ? asMan : {}), ...person.profile },
      });
      await logIn(page, email);
      await page.waitForURL((url) => url.pathname !== "/login");
      return email;
    },
  };
}

const card = (page: Page, name: string) =>
  page.getByRole("listitem").filter({
    has: page.getByRole("heading", { level: 2, name: new RegExp(`^${name},`) }),
  });

const cards = (page: Page) => page.getByRole("heading", { level: 2 });

const like = (page: Page, name: string) => button(page, `Like ${name}`).click();
const pass = (page: Page, name: string) =>
  button(page, `Pass on ${name}`).click();

async function newPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

test("see a suggestion with reasons and only the agreed details", async ({
  page,
}) => {
  const pocket = newPocket();
  const hisEmail = await pocket.addMan({
    name: "Tunde",
    profile: {
      city: "Quiet Town",
      aboutMe: "I bake bread.",
      lookingFor: "Not for showing",
      occupation: "Secret job",
      wantsChildren: "YES",
      believes: { faith: "SIKH", shown: true },
    },
  });
  await pocket.addMan({
    name: "Private",
    profile: { believes: { faith: "SIKH", shown: false } },
  });
  await pocket.logInAs(page, {
    name: "Amara",
    profile: {
      wantsChildren: "YES",
      believes: { faith: "SIKH", shown: false },
    },
  });

  await expectHeading(page, messages.AppPage.title);
  await expect(cards(page)).toHaveCount(2);
  const tunde = card(page, "Tunde");
  await expect(
    tunde.getByRole("heading", { name: `Tunde, ${pocket.age}` }),
  ).toBeVisible();
  await expect(tunde).toContainText("Quiet Town");
  await expect(tunde).toContainText("I bake bread.");
  await expect(tunde).toContainText(t.reasons.bothWantChildren);
  await expect(tunde).toContainText(t.reasons.sameFaith);
  await expect(
    tunde.getByText(messages.Profile.options.faith.SIKH, { exact: true }),
  ).toBeVisible();

  const hidden = card(page, "Private");
  await expect(hidden).not.toContainText(messages.Profile.options.faith.SIKH);
  await expect(hidden).not.toContainText(t.reasons.sameFaith);

  // Not even in the data behind the page.
  const source = await page.content();
  expect(source).not.toContain("Secret job");
  expect(source).not.toContain("Not for showing");
  expect(source).not.toContain(hisEmail);
  // The form's own text has an example address, but nobody's real one.
  expect(source.match(/[\w.-]+@example\.com/g)).toEqual(["name@example.com"]);
  const him = await findUser(hisEmail);
  if (!him) throw new Error("The account wasn't created");
  expect(source).not.toContain(him.id);
});

test("like and pass, at most five people a day, and nobody comes back", async ({
  page,
}) => {
  const pocket = newPocket();
  const names = ["One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  for (const name of names) await pocket.addMan({ name });
  const email = await pocket.logInAs(page, { name: "Amara" });

  await expect(cards(page)).toHaveCount(5);
  const shown = (await cards(page).allTextContents()).map(
    (heading) => heading.split(",")[0],
  );
  await page.reload();
  await expect(cards(page)).toHaveCount(5);

  const [liked, ...passed] = shown;
  await like(page, liked);
  await expect(page.getByText(t.results.liked)).toBeVisible();
  await expect(card(page, liked)).toHaveCount(0);
  for (const name of passed) {
    await pass(page, name);
    await expect(card(page, name)).toHaveCount(0);
  }
  await expect(page.getByText(t.results.passed)).toBeVisible();
  await expect(page.getByText(t.doneToday)).toBeVisible();

  // A like that isn't returned is not a match.
  await page.goto("/app/matches");
  await expect(page.getByText(t.matches.none)).toBeVisible();

  await moveSuggestionsToYesterday(email);
  await page.goto("/app");
  await expect(cards(page)).toHaveCount(2);
  for (const name of shown) await expect(card(page, name)).toHaveCount(0);
});

test("unanswered suggestions are replaced the next day", async ({ page }) => {
  const pocket = newPocket();
  await pocket.addMan({ name: "Tunde" });
  const email = await pocket.logInAs(page, { name: "Amara" });
  await expect(card(page, "Tunde")).toBeVisible();

  const [before] = await findSuggestions(email);
  await moveSuggestionsToYesterday(email);
  await page.reload();
  await expect(card(page, "Tunde")).toBeVisible();
  const after = await findSuggestions(email);
  expect(after).toHaveLength(1);
  expect(after[0].id).not.toBe(before.id);
});

test("a mutual like is a match for both people", async ({ browser, page }) => {
  const pocket = newPocket();
  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });

  await like(page, "Tunde");
  await expect(page.getByText(t.results.liked)).toBeVisible();

  // He isn't told that she liked him.
  await his.goto("/app/matches");
  await expect(his.getByText(t.matches.none)).toBeVisible();
  await his.goto("/app");
  await expect(card(his, "Amara")).toBeVisible();
  await like(his, "Amara");
  await expect(his.getByText(t.results.matched)).toBeVisible();

  await his.goto("/app/matches");
  await expectHeading(his, t.matches.title);
  await expect(card(his, "Amara")).toBeVisible();
  await page.goto("/app/matches");
  await expect(card(page, "Tunde")).toBeVisible();

  // Matched people are no longer suggested.
  await page.goto("/app");
  await expect(card(page, "Tunde")).toHaveCount(0);
});

test("no match when the other person passes", async ({ browser, page }) => {
  const pocket = newPocket();
  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  await like(page, "Tunde");
  await expect(page.getByText(t.results.liked)).toBeVisible();

  await his.goto("/app");
  await pass(his, "Amara");
  await expect(his.getByText(t.results.passed)).toBeVisible();
  for (const person of [his, page]) {
    await person.goto("/app/matches");
    await expect(person.getByText(t.matches.none)).toBeVisible();
  }
});

test("people who failed the gate see no suggestions and are never suggested", async ({
  browser,
  page,
}) => {
  const pocket = newPocket();
  await pocket.addMan({ name: "Tunde" });
  const email = await pocket.logInAs(page, {
    name: "Not ready",
    readiness: { relationshipGoal: "NOT_SURE" },
  });
  for (const path of ["/app", "/app/matches"]) {
    await page.goto(path);
    await expectHeading(page, messages.Readiness.notYet.title);
    await expect(page.getByText("Tunde")).toHaveCount(0);
  }
  expect(await findSuggestions(email)).toEqual([]);

  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Kofi", isMan: true });
  await expectHeading(his, messages.AppPage.title);
  await expect(his.getByText(t.noneToday)).toBeVisible();
});

test("a suggestion disappears once the other person withdraws consent", async ({
  browser,
  page,
}) => {
  const pocket = newPocket();
  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  await expect(card(page, "Tunde")).toBeVisible();

  await his.goto("/profile/edit/seeking");
  await button(his, messages.Profile.consent.withdraw).click();
  await expect(his.getByText(messages.Profile.withdrawn)).toBeVisible();

  // Her page is still open from before.
  await like(page, "Tunde");
  await expect(page.getByText(t.results.unavailable)).toBeVisible();
  await expect(card(page, "Tunde")).toHaveCount(0);
});

test("nobody can answer someone else's suggestion", async ({
  browser,
  page,
}) => {
  const victims = newPocket();
  await victims.addMan({ name: "Tunde" });
  const victimEmail = await victims.logInAs(page, { name: "Victim" });
  await expect(card(page, "Tunde")).toBeVisible();
  const [theirs] = await findSuggestions(victimEmail);

  const attackers = newPocket();
  const attacker = await newPage(browser);
  await attackers.addMan({ name: "Kofi" });
  const attackerEmail = await attackers.logInAs(attacker, { name: "Attacker" });
  await attacker
    .locator('input[name="suggestionId"]')
    .evaluate((input, id) => input.setAttribute("value", id), theirs.id);
  await like(attacker, "Kofi");
  await expect(attacker.getByText(t.results.unavailable)).toBeVisible();

  expect(await findSuggestions(victimEmail)).toEqual([theirs]);
  expect(await findSuggestions(attackerEmail)).toMatchObject([
    { decision: null },
  ]);
});

test("choose to show a faith, then hide it again", async ({
  browser,
  page,
}) => {
  const { form, consent, fields, options, saved } = messages.Profile;
  const pocket = newPocket();
  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  const faithOnCard = card(page, "Tunde").getByText(options.faith.JAIN, {
    exact: true,
  });
  const showBox = his.getByRole("checkbox", {
    name: consent.faithDisplay.label,
  });

  await his.goto("/profile/edit/faith");
  await his
    .getByLabel(fields.faith)
    .first()
    .selectOption({ label: options.faith.JAIN });
  await his.getByRole("checkbox", { name: consent.faith.label }).check();
  await expect(showBox).not.toBeChecked();
  await button(his, form.submit).click();
  await expect(his.getByText(saved)).toBeVisible();
  await page.reload();
  await expect(card(page, "Tunde")).toBeVisible();
  await expect(faithOnCard).toHaveCount(0);

  await his.goto("/profile/edit/faith");
  await showBox.check();
  await button(his, form.submit).click();
  await expect(his.getByText(saved)).toBeVisible();
  await page.reload();
  await expect(faithOnCard).toBeVisible();

  await his.goto("/profile/edit/faith");
  await expect(showBox).toBeChecked();
  await showBox.uncheck();
  await button(his, form.submit).click();
  await expect(his.getByText(saved)).toBeVisible();
  await page.reload();
  await expect(card(page, "Tunde")).toBeVisible();
  await expect(faithOnCard).toHaveCount(0);
});

test("deleting an account removes its suggestions and matches on both sides", async ({
  browser,
  page,
}) => {
  const pocket = newPocket();
  const his = await newPage(browser);
  const hisEmail = await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  await like(page, "Tunde");
  await expect(page.getByText(t.results.liked)).toBeVisible();
  await his.goto("/app");
  await like(his, "Amara");
  await expect(his.getByText(t.results.matched)).toBeVisible();

  const user = await findUser(hisEmail);
  if (!user) throw new Error("The account wasn't created");
  await his.goto("/delete-account");
  await his.getByLabel(messages.Auth.password).fill(PASSWORD);
  await button(his, messages.Auth.deleteAccount.submit).click();
  await expectHeading(his, messages.Auth.accountDeleted.title);

  expect(await countUserData(user.id)).toBe(0);
  await page.goto("/app/matches");
  await expect(page.getByText(t.matches.none)).toBeVisible();
});

test("matching pages need a login", async ({ page }) => {
  for (const path of ["/app", "/app/matches"]) {
    await page.goto(path);
    await expectHeading(page, messages.Auth.logIn.title);
  }
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("cards don't scroll sideways", async ({ page }) => {
    const pocket = newPocket();
    const name = "W".repeat(50);
    await pocket.addMan({
      name,
      profile: { city: "W".repeat(60), aboutMe: "W".repeat(1000) },
    });
    await pocket.logInAs(page, { name: "Amara" });
    await expect(card(page, name)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
