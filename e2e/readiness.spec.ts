import type { Page } from "@playwright/test";
import messages from "../messages/en.json";
import {
  addCompleteProfile,
  addReadiness,
  findReadiness,
  moveReadinessTo,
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

const t = messages.Readiness;
const { options, questions } = t;
const FORM = "/readiness/questions";
const DAY_MS = 24 * 60 * 60 * 1000;

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

const question = (page: Page, name: keyof typeof questions) =>
  page.getByRole("radiogroup", { name: questions[name] });

const answer = (page: Page, name: keyof typeof questions, label: string) =>
  question(page, name).getByRole("radio", { name: label, exact: true }).check();

async function fillPassingAnswers(page: Page): Promise<void> {
  await answer(page, "currentStatus", options.currentStatus.SINGLE);
  await answer(page, "relationshipGoal", options.relationshipGoal.LONG_TERM);
  await answer(
    page,
    "marriageTimeline",
    options.marriageTimeline.NO_SET_TIMELINE,
  );
  await answer(page, "readyForExclusivity", options.readyForExclusivity.YES);
  await answer(page, "familyInvolvement", options.familyInvolvement.VERY);
  await answer(page, "premaritalCounseling", options.premaritalCounseling.NO);
  await answer(page, "acceptsStandards", options.acceptsStandards.YES);
}

async function submit(page: Page): Promise<void> {
  await button(page, t.form.submit).click();
}

/** Logs in someone with a complete profile and, if given, these saved answers. */
async function logInWith(
  page: Page,
  answers?: Parameters<typeof addReadiness>[1],
): Promise<string> {
  const email = newEmail();
  await signUpAndVerify(page, email);
  await addCompleteProfile(email, "Amara");
  if (answers) await addReadiness(email, answers);
  await logIn(page, email);
  await page.waitForURL((url) => url.pathname !== "/login");
  return email;
}

test("complete the questionnaire, pass, and reach /app", async ({ page }) => {
  const email = await logInWith(page);
  // Logging in leads here, because the questionnaire isn't done.
  await expectHeading(page, t.form.title);
  await fillPassingAnswers(page);
  await submit(page);
  await expectHeading(page, messages.AppPage.title);

  expect(await findReadiness(email)).toMatchObject({
    currentStatus: "SINGLE",
    relationshipGoal: "LONG_TERM",
    marriageTimeline: "NO_SET_TIMELINE",
    readyForExclusivity: true,
    familyInvolvement: "VERY",
    premaritalCounseling: "NO",
    acceptsStandards: true,
  });

  await page.getByRole("link", { name: messages.AppPage.readiness }).click();
  await expectHeading(page, t.ready.title);
  await expect(
    page.getByText(options.relationshipGoal.LONG_TERM, { exact: true }),
  ).toBeVisible();
});

test("fail and see every reason and the retake date", async ({ page }) => {
  const email = await logInWith(page);
  await expectHeading(page, t.form.title);
  await fillPassingAnswers(page);
  await answer(page, "currentStatus", options.currentStatus.SEPARATED);
  await answer(page, "acceptsStandards", options.acceptsStandards.NO);
  await submit(page);

  await expectHeading(page, t.notYet.title);
  await expect(page.getByText(t.reasons.separated)).toBeVisible();
  await expect(page.getByText(t.reasons.standardsNotAccepted)).toBeVisible();
  await expect(page.getByText(t.reasons.notSure)).toHaveCount(0);

  const saved = await findReadiness(email);
  if (!saved) throw new Error("The answers weren't saved");
  await expect(page.locator("time")).toHaveAttribute(
    "datetime",
    new Date(saved.answeredAt.getTime() + 30 * DAY_MS).toISOString(),
  );

  await page.goto("/app");
  await expectHeading(page, t.notYet.title);
});

test.describe("the retake date", () => {
  test.use({ timezoneId: "Asia/Tokyo" });

  test("is in the person's own time zone", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const email = await logInWith(page, { currentStatus: "SEPARATED" });
    await expectHeading(page, t.notYet.title);

    const saved = await findReadiness(email);
    if (!saved) throw new Error("The answers weren't saved");
    const tokyoDate = new Intl.DateTimeFormat("en", {
      dateStyle: "long",
      timeZone: "Asia/Tokyo",
    }).format(saved.answeredAt.getTime() + 30 * DAY_MS);
    await expect(page.locator("time")).toContainText("GMT+9");
    await expect(page.locator("time")).toContainText(tokyoDate);
    expect(errors).toEqual([]);
  });
});

test.describe("order", () => {
  test("/app needs the questionnaire", async ({ page }) => {
    await logInWith(page);
    await expectHeading(page, t.form.title);
    for (const path of ["/app", "/readiness"]) {
      await page.goto(path);
      await expectHeading(page, t.form.title);
    }
  });

  test("the questionnaire needs a login and a complete profile", async ({
    page,
  }) => {
    const paths = ["/readiness", FORM];
    for (const path of paths) {
      await page.goto(path);
      await expectHeading(page, messages.Auth.logIn.title);
    }

    const email = newEmail();
    await signUpAndVerify(page, email);
    await logIn(page, email);
    await expectHeading(page, messages.Profile.title);
    for (const path of paths) {
      await page.goto(path);
      await expectHeading(page, messages.Profile.title);
    }
  });
});

test.describe("retaking", () => {
  test("is blocked before 30 days, even from a form that was already open", async ({
    page,
  }) => {
    const email = await logInWith(page);
    await expectHeading(page, t.form.title);
    await fillPassingAnswers(page);
    // They fail in another tab while this one still shows the form.
    await addReadiness(email, {
      relationshipGoal: "NOT_SURE",
      answeredAt: daysAgo(29),
    });
    const before = await findReadiness(email);

    await submit(page);
    await expectHeading(page, t.notYet.title);
    await expect(page.getByText(t.reasons.notSure)).toBeVisible();
    await expect(page.getByRole("link", { name: t.notYet.retake })).toHaveCount(
      0,
    );
    await page.goto(FORM);
    await expectHeading(page, t.notYet.title);
    expect(await findReadiness(email)).toEqual(before);
  });

  test("works after 30 days", async ({ page }) => {
    await logInWith(page, {
      readyForExclusivity: false,
      answeredAt: daysAgo(30),
    });
    await expectHeading(page, t.notYet.title);
    await expect(page.getByText(t.reasons.notExclusive)).toBeVisible();

    await page.getByRole("link", { name: t.notYet.retake }).click();
    await expectHeading(page, t.form.title);
    await fillPassingAnswers(page);
    await submit(page);
    await expectHeading(page, messages.AppPage.title);
  });
});

test("changing an answer runs the gate again", async ({ page }) => {
  await logInWith(page, {});
  await expectHeading(page, messages.AppPage.title);

  await page.goto("/readiness");
  await page.getByRole("link", { name: t.ready.update }).click();
  await answer(
    page,
    "marriageTimeline",
    options.marriageTimeline.WITHIN_1_YEAR,
  );
  await submit(page);
  await expectHeading(page, messages.AppPage.title);

  await page.goto(FORM);
  await answer(page, "currentStatus", options.currentStatus.OTHER);
  await submit(page);
  await expectHeading(page, t.notYet.title);
  await expect(page.getByText(t.reasons.notFree)).toBeVisible();
  await page.goto("/app");
  await expectHeading(page, t.notYet.title);
});

test("after 12 months, /app closes until the answers are reconfirmed", async ({
  page,
}) => {
  const email = await logInWith(page, {});
  await expectHeading(page, messages.AppPage.title);
  const overAYearAgo = daysAgo(367);
  await moveReadinessTo(email, overAYearAgo);

  await page.goto("/app");
  await expectHeading(page, t.form.title);
  await expect(
    page.getByText(t.form.reconfirm.replace("{months}", "12")),
  ).toBeVisible();

  // Already filled in, so submitting is enough.
  await submit(page);
  await expectHeading(page, messages.AppPage.title);
  const saved = await findReadiness(email);
  expect(saved?.answeredAt.getTime()).toBeGreaterThan(overAYearAgo.getTime());
});

test("another user's answers can't be seen or changed", async ({
  browser,
  page,
}) => {
  const victimEmail = await logInWith(page, { familyInvolvement: "VERY" });
  const victim = await findReadiness(victimEmail);
  if (!victim) throw new Error("The answers weren't saved");

  const attacker = await (await browser.newContext()).newPage();
  const attackerEmail = await logInWith(attacker, {
    familyInvolvement: "NOT_INVOLVED",
  });
  await attacker.goto(`/readiness?userId=${victim.userId}`);
  await expect(
    attacker.getByText(options.familyInvolvement.NOT_INVOLVED, { exact: true }),
  ).toBeVisible();
  await expect(
    attacker.getByText(options.familyInvolvement.VERY, { exact: true }),
  ).toHaveCount(0);

  await attacker.goto(FORM);
  await answer(attacker, "currentStatus", options.currentStatus.OTHER);
  await attacker.locator("form").evaluateAll((forms, id) => {
    for (const form of forms) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "userId";
      input.value = id;
      form.append(input);
    }
  }, victim.userId);
  await submit(attacker);
  await expectHeading(attacker, t.notYet.title);

  expect(await findReadiness(victimEmail)).toEqual(victim);
  expect(await findReadiness(attackerEmail)).toMatchObject({
    currentStatus: "OTHER",
  });
});

test("a missed question is an error, not a failure", async ({ page }) => {
  const email = await logInWith(page);
  await expectHeading(page, t.form.title);
  await answer(page, "currentStatus", options.currentStatus.SINGLE);
  await submit(page);

  const firstMissed = question(page, "relationshipGoal");
  await expect(firstMissed).toHaveAccessibleDescription(
    t.fieldErrors.choiceRequired,
  );
  await expect(firstMissed).toBeFocused();
  await expect(question(page, "acceptsStandards")).toHaveAccessibleDescription(
    t.fieldErrors.choiceRequired,
  );
  // What the person already chose is kept.
  await expect(
    question(page, "currentStatus").getByRole("radio", {
      name: options.currentStatus.SINGLE,
      exact: true,
    }),
  ).toBeChecked();
  expect(await findReadiness(email)).toBeNull();
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("no page scrolls sideways", async ({ page }) => {
    const expectNoOverflow = async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, page.url()).toBeLessThanOrEqual(0);
    };
    const email = await logInWith(page);
    await expectHeading(page, t.form.title);
    await expectNoOverflow();

    await addReadiness(email, { currentStatus: "SEPARATED" });
    await page.goto("/readiness");
    await expectHeading(page, t.notYet.title);
    await expectNoOverflow();
  });
});
