import {
  addCompleteProfile,
  addReadiness,
  countUserData,
  findProfile,
  findUser,
} from "./support/database";
import { waitForEmails } from "./support/emails";
import {
  button,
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
import messages from "../messages/en.json";

test("deletes the account, profile, readiness answers, sessions, and links, but only with the password", async ({
  page,
}) => {
  const email = newEmail();
  await signUpAndVerify(page, email);
  await addCompleteProfile(email, "Amara");
  await addReadiness(email);
  // Leaves an unused link behind, which deletion must also remove.
  await requestReset(page, email);
  await waitForEmails(email, 2);
  await logIn(page, email);
  await expectHeading(page, messages.AppPage.title);
  const user = await findUser(email);
  if (!user) throw new Error("The account wasn't created");

  await page.goto("/delete-account");
  // The login is recent, when Better Auth alone would accept an empty password.
  await button(page, t.deleteAccount.submit).click();
  await expect(page.getByText(t.fieldErrors.passwordRequired)).toBeVisible();
  await page.getByLabel(t.password).fill("the wrong password");
  await button(page, t.deleteAccount.submit).click();
  await expect(page.getByText(t.formErrors.wrongPassword)).toBeVisible();
  expect(await findProfile(email)).not.toBeNull();

  await page.getByLabel(t.password).fill(PASSWORD);
  await button(page, t.deleteAccount.submit).click();
  await expectHeading(page, t.accountDeleted.title);
  expect(await countUserData(user.id)).toBe(0);

  await page.goto("/profile");
  await expectHeading(page, t.logIn.title);
  await logIn(page, email);
  await expect(page.getByText(t.formErrors.wrongCredentials)).toBeVisible();
});

test("works without a confirmed email", async ({ page }) => {
  const email = newEmail();
  await signUp(page, email);
  await expectHeading(page, t.checkEmail.title);
  await logIn(page, email);
  await expectHeading(page, t.verifyRequired.title);

  await page
    .getByRole("link", { name: messages.Profile.deleteAccount })
    .click();
  await page.getByLabel(t.password).fill(PASSWORD);
  await button(page, t.deleteAccount.submit).click();
  await expectHeading(page, t.accountDeleted.title);
  expect(await findUser(email)).toBeNull();
});

test("limits password guesses", async ({ page }) => {
  const email = newEmail();
  await signUpAndVerify(page, email);
  await logIn(page, email);
  await expectHeading(page, messages.Profile.title);

  await page.goto("/delete-account");
  for (let attempt = 0; attempt < 10; attempt++) {
    await page.getByLabel(t.password).fill(`wrong password ${attempt}`);
    await button(page, t.deleteAccount.submit).click();
    await expect(page.getByText(t.formErrors.wrongPassword)).toBeVisible();
    // Cleared once the answer arrives. The message may be from the attempt before.
    await expect(page.getByLabel(t.password)).toHaveValue("");
  }
  await page.getByLabel(t.password).fill(PASSWORD);
  await button(page, t.deleteAccount.submit).click();
  await expect(page.getByText(t.formErrors.tooManyAttempts)).toBeVisible();
  expect(await findUser(email)).not.toBeNull();
});
