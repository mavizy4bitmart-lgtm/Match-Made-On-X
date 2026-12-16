import messages from "../messages/en.json";
import { expireLinks, findUser } from "./support/database";
import { linkIn, waitForEmails } from "./support/emails";
import {
  bornYearsAgo,
  button,
  chooseNewPassword,
  expect,
  expectHeading,
  logIn,
  newEmail,
  PASSWORD,
  requestReset,
  signUp,
  signUpAndVerify,
  t,
  test,
} from "./support/test";

const NEW_PASSWORD = "a different passphrase";

test("sign up, verify, log in, and log out", async ({ page }) => {
  const email = newEmail();
  await signUpAndVerify(page, email);

  await page.getByRole("link", { name: t.verifyEmail.continue }).click();
  await expectHeading(page, t.logIn.title);

  await logIn(page, email);
  await expectHeading(page, messages.AppPage.title);

  await button(page, t.logOut).click();
  await expectHeading(page, t.logIn.title);
  await page.goto("/app");
  await expectHeading(page, t.logIn.title);
  expect((await findUser(email))?.sessions).toHaveLength(0);
});

test("stores only what we need", async ({ page }) => {
  const email = newEmail();
  const before = Date.now();
  await signUpAndVerify(page, email);
  await logIn(page, email);
  await expectHeading(page, messages.AppPage.title);

  const user = await findUser(email);
  expect(user?.dateOfBirth).toEqual(new Date("1990-05-20T00:00:00Z"));
  expect(user?.termsAcceptedAt.getTime()).toBeGreaterThanOrEqual(before);
  expect(user?.accounts[0].password).not.toContain(PASSWORD);
  expect(user?.sessions).toEqual([
    expect.objectContaining({ ipAddress: null, userAgent: null }),
  ]);
});

test.describe("age", () => {
  test("rejects someone under 18 and stores nothing", async ({ page }) => {
    const email = newEmail();
    // Two days short, so the result doesn't depend on the time of day.
    await signUp(page, email, bornYearsAgo(18, 2));

    await expect(page.getByText(t.formErrors.underage)).toBeVisible();
    expect(await findUser(email)).toBeNull();
  });

  test("accepts someone who has just turned 18", async ({ page }) => {
    await signUp(page, newEmail(), bornYearsAgo(18, -2));
    await expectHeading(page, t.checkEmail.title);
  });
});

test.describe("unverified users", () => {
  test("can only resend the email or log out", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    await expectHeading(page, t.checkEmail.title);

    await logIn(page, email);
    await expectHeading(page, t.verifyRequired.title);
    await page.goto("/app");
    await expectHeading(page, t.verifyRequired.title);

    await button(page, t.verifyRequired.submit).click();
    await expect(page.getByText(t.verifyRequired.success)).toBeVisible();
    const emails = await waitForEmails(email, 2);

    await button(page, t.logOut).click();
    await expectHeading(page, t.logIn.title);

    await page.goto(linkIn(emails[1]));
    await button(page, t.verifyEmail.submit).click();
    await expect(page.getByText(t.verifyEmail.success)).toBeVisible();
  });

  test("a logged-in person can continue right after verifying", async ({
    page,
  }) => {
    const email = newEmail();
    await signUp(page, email);
    await expectHeading(page, t.checkEmail.title);
    await logIn(page, email);
    await expectHeading(page, t.verifyRequired.title);

    const [verification] = await waitForEmails(email, 1);
    await page.goto(linkIn(verification));
    await button(page, t.verifyEmail.submit).click();
    await page.getByRole("link", { name: t.verifyEmail.continue }).click();
    await expectHeading(page, messages.AppPage.title);
  });
});

test.describe("verification links", () => {
  test("work once, and only on a click", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    const [verification] = await waitForEmails(email, 1);
    const link = linkIn(verification);

    // Opening the link, as an email scanner would, must not use it up.
    await page.goto(link);
    expect((await findUser(email))?.emailVerified).toBe(false);

    await page.goto(link);
    await button(page, t.verifyEmail.submit).click();
    await expect(page.getByText(t.verifyEmail.success)).toBeVisible();

    await page.goto(link);
    await button(page, t.verifyEmail.submit).click();
    await expect(page.getByText(t.formErrors.linkInvalid)).toBeVisible();
  });

  test("expire after 24 hours", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    const [verification] = await waitForEmails(email, 1);
    expect(await expireLinks(email)).toEqual([24 * 60]);

    await page.goto(linkIn(verification));
    await button(page, t.verifyEmail.submit).click();
    await expect(page.getByText(t.formErrors.linkInvalid)).toBeVisible();
    expect((await findUser(email))?.emailVerified).toBe(false);
  });
});

test.describe("password reset", () => {
  test("changes the password and logs out every other session", async ({
    browser,
    page,
  }) => {
    const email = newEmail();
    await signUpAndVerify(page, email);
    const otherPage = await (await browser.newContext()).newPage();
    await logIn(otherPage, email);
    await expectHeading(otherPage, messages.AppPage.title);

    await requestReset(page, email);
    await requestReset(page, email);
    const [, firstReset, secondReset] = await waitForEmails(email, 3);
    await chooseNewPassword(page, linkIn(firstReset), NEW_PASSWORD);
    await expect(page.getByText(t.logIn.passwordChanged)).toBeVisible();

    await otherPage.goto("/app");
    await expectHeading(otherPage, t.logIn.title);

    await logIn(page, email, PASSWORD);
    await expect(page.getByText(t.formErrors.wrongCredentials)).toBeVisible();
    await logIn(page, email, NEW_PASSWORD);
    await expectHeading(page, messages.AppPage.title);

    // Neither the used link nor the one still in the inbox works any more.
    for (const reset of [firstReset, secondReset]) {
      await chooseNewPassword(page, linkIn(reset), "yet another passphrase");
      await expect(page.getByText(t.formErrors.linkInvalid)).toBeVisible();
    }
  });

  test("links expire after 1 hour", async ({ page }) => {
    const email = newEmail();
    await signUpAndVerify(page, email);
    await requestReset(page, email);
    const [, reset] = await waitForEmails(email, 2);
    expect(await expireLinks(email)).toEqual([60]);

    await chooseNewPassword(page, linkIn(reset), NEW_PASSWORD);
    await expect(page.getByText(t.formErrors.linkInvalid)).toBeVisible();
  });
});

test.describe("never reveals whether an email is registered", () => {
  test("at sign-up", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    await expectHeading(page, t.checkEmail.title);
    const firstUrl = page.url();
    const firstText = await page.getByRole("main").innerText();

    await signUp(page, email);
    await expectHeading(page, t.checkEmail.title);
    expect(page.url()).toBe(firstUrl);
    expect(await page.getByRole("main").innerText()).toBe(firstText);

    // Only the owner of the inbox learns that the account exists.
    const [, second] = await waitForEmails(email, 2);
    expect(second.subject).toBe(messages.Email.accountExists.subject);
    expect(second.text).not.toContain("verify-email");
  });

  test("at login", async ({ page }) => {
    const email = newEmail();
    await signUpAndVerify(page, email);

    for (const address of [email, newEmail()]) {
      await logIn(page, address, "the wrong password");
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        t.formErrors.wrongCredentials,
      );
    }
  });

  test("at password reset", async ({ page }) => {
    const email = newEmail();
    await signUpAndVerify(page, email);

    for (const address of [email, newEmail()]) {
      await requestReset(page, address);
      await expect(page.getByRole("main").getByRole("status")).toHaveText(
        t.forgotPassword.success,
      );
    }
  });
});

test.describe("rate limits", () => {
  test("block repeated logins, even with the right password", async ({
    page,
  }) => {
    const email = newEmail();
    await signUpAndVerify(page, email);

    for (let attempt = 0; attempt < 10; attempt++) {
      await logIn(page, email, "the wrong password");
      await expect(page.getByText(t.formErrors.wrongCredentials)).toBeVisible();
    }
    await logIn(page, email);
    await expect(page.getByText(t.formErrors.tooManyAttempts)).toBeVisible();
  });

  test("block repeated reset requests, registered or not", async ({ page }) => {
    const email = newEmail();
    for (let attempt = 0; attempt < 3; attempt++) {
      await requestReset(page, email);
      await expect(page.getByText(t.forgotPassword.success)).toBeVisible();
    }
    await requestReset(page, email);
    await expect(page.getByText(t.formErrors.tooManyAttempts)).toBeVisible();
  });

  test("block repeated sign-ups and verification emails", async ({ page }) => {
    const email = newEmail();
    for (let attempt = 0; attempt < 3; attempt++) {
      await signUp(page, email);
      await expectHeading(page, t.checkEmail.title);
    }
    await signUp(page, email);
    await expect(page.getByText(t.formErrors.tooManyAttempts)).toBeVisible();

    await logIn(page, email);
    await expectHeading(page, t.verifyRequired.title);
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.goto("/verify-required");
      await button(page, t.verifyRequired.submit).click();
      await expect(page.getByText(t.verifyRequired.success)).toBeVisible();
    }
    await page.goto("/verify-required");
    await button(page, t.verifyRequired.submit).click();
    await expect(page.getByText(t.formErrors.tooManyAttempts)).toBeVisible();
  });
});

test("form errors are linked to their fields and the first gets focus", async ({
  page,
}) => {
  await page.goto("/sign-up");
  await page.getByLabel(t.password).fill("short");
  await page.getByRole("checkbox").check();
  await button(page, t.signUp.submit).click();

  const email = page.getByLabel(t.email);
  await expect(email).toHaveAccessibleDescription(t.fieldErrors.emailInvalid);
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await expect(page.getByLabel(t.password)).toHaveAccessibleDescription(
    new RegExp(t.fieldErrors.passwordTooShort),
  );
  await expect(
    page.getByLabel(t.signUp.dateOfBirth),
  ).toHaveAccessibleDescription(new RegExp(t.fieldErrors.dateInvalid));
  // What the person already filled in correctly is kept.
  await expect(page.getByRole("checkbox")).toBeChecked();
});
