import type { Page } from "@playwright/test";
import messages from "../messages/en.json";
import {
  addCompleteProfile,
  addReadiness,
  findProfile,
} from "./support/database";
import {
  button,
  expect,
  expectHeading,
  logIn,
  newEmail,
  signUpAndVerify,
  test,
} from "./support/test";

const t = messages.Profile;
const { fields, options } = t;

const edit = (page: Page, section: keyof typeof t.sections) =>
  page.goto(`/profile/edit/${section}`);

const radio = (page: Page, question: string, answer: string) =>
  page
    .getByRole("radiogroup", { name: question })
    .getByRole("radio", { name: answer, exact: true });

const checkbox = (page: Page, question: string, answer: string) =>
  page
    .getByRole("group", { name: question })
    .getByRole("checkbox", { name: answer, exact: true });

const consentBox = (page: Page, section: "seeking" | "faith") =>
  page.getByRole("checkbox", { name: t.consent[section].label });

async function save(page: Page): Promise<void> {
  await button(page, t.form.submit).click();
}

async function expectSaved(page: Page): Promise<void> {
  await expectHeading(page, t.title);
  await expect(page.getByText(t.saved)).toBeVisible();
}

async function pick(page: Page, label: string, name: string): Promise<void> {
  await page.getByLabel(label, { exact: true }).selectOption({ label: name });
  await button(page, `${t.form.add}: ${label}`).click();
}

async function logInAsNewUser(page: Page): Promise<string> {
  const email = newEmail();
  await signUpAndVerify(page, email);
  await logIn(page, email);
  await expectHeading(page, t.title);
  return email;
}

async function logInWithProfile(page: Page, name: string): Promise<string> {
  const email = newEmail();
  await signUpAndVerify(page, email);
  await addCompleteProfile(email, name);
  await addReadiness(email);
  await logIn(page, email);
  await expectHeading(page, messages.AppPage.title);
  return email;
}

test("create a profile section by section, then reach the questionnaire", async ({
  page,
}) => {
  const email = await logInAsNewUser(page);
  await expect(page.getByText("0 of 15 required answers done")).toBeVisible();
  await page.goto("/app");
  await expectHeading(page, t.title);

  await edit(page, "basics");
  await page.getByLabel(fields.displayName).fill("أمارا");
  await radio(page, fields.gender, options.gender.WOMAN).check();
  await page.getByLabel(fields.country).selectOption({ label: "Nigeria" });
  await page.getByLabel(fields.city).fill("Lagos");
  await pick(page, fields.languages, "English");
  await pick(page, fields.languages, "French");
  await button(page, "Remove French").click();
  // Chosen but not added: it must still count.
  await page
    .getByLabel(fields.languages, { exact: true })
    .selectOption({ label: "Yoruba" });
  await save(page);
  await expectSaved(page);
  await expect(page.getByText("5 of 15 required answers done")).toBeVisible();
  await expect(page.getByText("أمارا")).toBeVisible();
  await expect(page.getByText("English and Yoruba")).toBeVisible();

  await edit(page, "seeking");
  await checkbox(page, fields.genders, options.gender.MAN).check();
  await consentBox(page, "seeking").check();
  await save(page);
  await expectSaved(page);

  await edit(page, "family");
  await radio(
    page,
    fields.relationshipHistory,
    options.relationshipHistory.WIDOWED,
  ).check();
  await radio(page, fields.hasChildren, options.yesNo.NO).check();
  await radio(page, fields.wantsChildren, options.wantsChildren.OPEN).check();
  await radio(
    page,
    fields.willingToRelocate,
    options.willingToRelocate.MAYBE,
  ).check();
  await save(page);
  await expectSaved(page);

  await edit(page, "preferences");
  await expect(
    page.getByText("Your region is Sub-Saharan Africa"),
  ).toBeVisible();
  await page.getByLabel(fields.ageMin).fill("40");
  await page.getByLabel(fields.ageMax).fill("30");
  await radio(page, fields.searchArea, options.searchArea.MY_REGION).check();
  await save(page);
  await expect(page.getByLabel(fields.ageMax)).toHaveAccessibleDescription(
    new RegExp(t.fieldErrors.ageRangeInvalid),
  );
  await page.getByLabel(fields.ageMax).fill("50");
  await save(page);
  await expectSaved(page);

  // One section short: still not allowed in.
  await page.goto("/app");
  await expectHeading(page, t.title);

  await edit(page, "about");
  await page.getByLabel(fields.aboutMe).fill("First line\nSecond line");
  await page.getByLabel(fields.lookingFor).fill("Someone kind");
  await save(page);
  await expectSaved(page);

  await page.getByRole("link", { name: t.continue, exact: true }).click();
  await expectHeading(page, messages.Readiness.form.title);

  expect(await findProfile(email)).toMatchObject({
    displayName: "أمارا",
    country: "NG",
    languages: ["en", "yo"],
    relationshipHistory: "WIDOWED",
    hasChildren: false,
    aboutMe: "First line\nSecond line",
    ageMin: 40,
    ageMax: 50,
    searchArea: "MY_REGION",
    education: null,
    seeking: { genders: ["MAN"] },
    faith: null,
  });
});

test("edit a profile and set deal-breakers", async ({ page }) => {
  const email = await logInWithProfile(page, "Before");

  await edit(page, "basics");
  await expect(page.getByLabel(fields.displayName)).toHaveValue("Before");
  await page.getByLabel(fields.displayName).fill("After");
  await save(page);
  await expectSaved(page);
  await expect(page.getByText("After", { exact: true })).toBeVisible();

  await edit(page, "deal-breakers");
  await pick(page, fields.acceptedCountries, "Ghana");
  await checkbox(
    page,
    fields.acceptedWantsChildren,
    options.wantsChildren.YES,
  ).check();
  await radio(
    page,
    fields.acceptedHasChildren,
    t.form.mustNotHaveChildren,
  ).check();
  await save(page);
  await expectSaved(page);

  expect(await findProfile(email)).toMatchObject({
    displayName: "After",
    city: "Lagos",
    acceptedCountries: ["GH"],
    acceptedWantsChildren: ["YES"],
    acceptedHasChildren: false,
    acceptedLanguages: [],
  });

  // Clearing every answer turns the deal-breakers off again.
  await edit(page, "deal-breakers");
  await button(page, "Remove Ghana").click();
  await checkbox(
    page,
    fields.acceptedWantsChildren,
    options.wantsChildren.YES,
  ).uncheck();
  await radio(page, fields.acceptedHasChildren, t.form.noPreference).check();
  await save(page);
  await expectSaved(page);
  expect(await findProfile(email)).toMatchObject({
    acceptedCountries: [],
    acceptedWantsChildren: [],
    acceptedHasChildren: null,
  });
});

test.describe("consent", () => {
  test("faith is stored only with consent, and withdrawing clears it", async ({
    page,
  }) => {
    const email = await logInWithProfile(page, "Amara");

    await edit(page, "faith");
    await page
      .getByLabel(fields.faith)
      .first()
      .selectOption({ label: options.faith.OTHER });
    await page.getByLabel(fields.faithOther).fill("Druze");
    await checkbox(page, fields.acceptedFaiths, options.faith.JAIN).check();
    await save(page);
    await expect(consentBox(page, "faith")).toHaveAccessibleDescription(
      new RegExp(t.fieldErrors.consentRequired),
    );
    expect((await findProfile(email))?.faith).toBeNull();

    // Nothing they entered was lost.
    await expect(page.getByLabel(fields.faithOther)).toHaveValue("Druze");
    await consentBox(page, "faith").check();
    const before = Date.now();
    await save(page);
    await expectSaved(page);
    const faith = (await findProfile(email))?.faith;
    expect(faith).toMatchObject({
      faith: "OTHER",
      faithOther: "Druze",
      acceptedFaiths: ["JAIN"],
    });
    expect(faith?.consentedAt.getTime()).toBeGreaterThanOrEqual(before);

    // An edit doesn't ask again, and keeps the original consent.
    await edit(page, "faith");
    await expect(consentBox(page, "faith")).toHaveCount(0);
    await checkbox(page, fields.acceptedFaiths, options.faith.SIKH).check();
    await save(page);
    await expectSaved(page);
    const edited = (await findProfile(email))?.faith;
    expect(edited?.acceptedFaiths.toSorted()).toEqual(["JAIN", "SIKH"]);
    expect(edited?.consentedAt).toEqual(faith?.consentedAt);

    await edit(page, "faith");
    await button(page, t.consent.withdraw).click();
    await expect(page.getByText(t.withdrawn)).toBeVisible();
    const profile = await findProfile(email);
    expect(profile?.faith).toBeNull();
    expect(profile?.seeking).not.toBeNull();

    // Faith is optional, so they keep their access.
    await page.goto("/app");
    await expectHeading(page, messages.AppPage.title);
  });

  test("an edit can't undo a withdrawal made in another tab", async ({
    context,
    page,
  }) => {
    const email = await logInWithProfile(page, "Amara");
    await edit(page, "seeking");
    const otherTab = await context.newPage();
    await edit(otherTab, "seeking");
    await button(otherTab, t.consent.withdraw).click();
    await expect(otherTab.getByText(t.withdrawn)).toBeVisible();

    await checkbox(page, fields.genders, options.gender.WOMAN).check();
    await save(page);
    await expect(page.getByText(t.fieldErrors.consentRequired)).toBeVisible();
    await expect(consentBox(page, "seeking")).not.toBeChecked();
    expect((await findProfile(email))?.seeking).toBeNull();
  });

  test("withdrawing who they want to meet closes /app until they answer again", async ({
    page,
  }) => {
    const email = await logInWithProfile(page, "Amara");
    await edit(page, "seeking");
    await button(page, t.consent.withdraw).click();
    await expect(page.getByText(t.withdrawn)).toBeVisible();
    expect((await findProfile(email))?.seeking).toBeNull();

    await page.goto("/app");
    await expectHeading(page, t.title);
    await expect(
      page.getByText("14 of 15 required answers done"),
    ).toBeVisible();
  });
});

test.describe("only your own profile", () => {
  test("needs a login, for every page", async ({ page }) => {
    for (const path of ["/profile", "/profile/edit/basics", "/app"]) {
      await page.goto(path);
      await expectHeading(page, messages.Auth.logIn.title);
    }
  });

  test("another user's profile can't be viewed or edited", async ({
    browser,
    page,
  }) => {
    const victimEmail = await logInWithProfile(page, "Victim");
    const victim = await findProfile(victimEmail);
    if (!victim) throw new Error("The profile wasn't created");

    const attacker = await (await browser.newContext()).newPage();
    const attackerEmail = await logInWithProfile(attacker, "Attacker");

    // Asking for someone else's ID in the address changes nothing.
    await attacker.goto(`/profile?userId=${victim.userId}`);
    await expect(attacker.getByText("Attacker", { exact: true })).toBeVisible();
    await expect(attacker.getByText("Victim")).toHaveCount(0);
    expect((await attacker.goto(`/profile/${victim.userId}`))?.status()).toBe(
      404,
    );

    // Neither does sending it along with a form.
    const addVictimId = () =>
      attacker.locator("form").evaluateAll((forms, id) => {
        for (const form of forms) {
          for (const name of ["userId", "id"]) {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = id;
            form.append(input);
          }
        }
      }, victim.userId);

    await edit(attacker, "basics");
    await attacker.getByLabel(fields.displayName).fill("Changed");
    await addVictimId();
    await save(attacker);
    await expectSaved(attacker);

    await edit(attacker, "seeking");
    await addVictimId();
    await button(attacker, t.consent.withdraw).click();
    await expect(attacker.getByText(t.withdrawn)).toBeVisible();

    expect(await findProfile(victimEmail)).toEqual(victim);
    expect(await findProfile(attackerEmail)).toMatchObject({
      displayName: "Changed",
      seeking: null,
    });
  });
});

test("form errors are linked to their fields and the first gets focus", async ({
  page,
}) => {
  await logInAsNewUser(page);
  await edit(page, "basics");
  await page.getByLabel(fields.displayName).fill("Amara");
  await page.getByLabel(fields.country).selectOption({ label: "Nigeria" });
  await page.getByLabel(fields.city).fill("221B Baker Street");
  await save(page);

  const gender = page.getByRole("radiogroup", { name: fields.gender });
  await expect(gender).toHaveAccessibleDescription(
    t.fieldErrors.choiceRequired,
  );
  await expect(gender).toBeFocused();
  await expect(page.getByLabel(fields.city)).toHaveAccessibleDescription(
    new RegExp(t.fieldErrors.cityInvalid),
  );
  await expect(
    page.getByLabel(fields.languages, { exact: true }),
  ).toHaveAccessibleDescription(new RegExp(t.fieldErrors.choiceRequired));

  // What the person already filled in is kept.
  await expect(page.getByLabel(fields.displayName)).toHaveValue("Amara");
  await expect(page.getByLabel(fields.country)).toHaveValue("NG");
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("no page scrolls sideways", async ({ page }) => {
    await logInWithProfile(page, "W".repeat(50));
    const sections = Object.keys(t.sections).map((s) => `/profile/edit/${s}`);
    for (const path of ["/profile", "/delete-account", ...sections]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
