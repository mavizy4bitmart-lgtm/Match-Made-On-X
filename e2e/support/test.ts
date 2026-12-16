import { randomInt, randomUUID } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";
import messages from "../../messages/en.json";
import { linkIn, waitForEmails } from "./emails";

export const t = messages.Auth;
export const PASSWORD = "correct horse battery";

/** Each test gets its own visitor address, so rate limits stay on without tests blocking each other. */
export const test = base.extend({
  // Playwright requires the empty braces.
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({
      "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
    });
  },
});

export { expect };

export const newEmail = () => `person-${randomUUID()}@example.com`;

export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** A date of birth that makes someone this many years old today, plus some days. */
export function bornYearsAgo(years: number, plusDays = 0): string {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  date.setUTCDate(date.getUTCDate() + plusDays);
  return date.toISOString().slice(0, 10);
}

export async function signUp(
  page: Page,
  email: string,
  dateOfBirth = "1990-05-20",
): Promise<void> {
  await page.goto("/sign-up");
  await page.getByLabel(t.email).fill(email);
  await page.getByLabel(t.password).fill(PASSWORD);
  await page.getByLabel(t.signUp.dateOfBirth).fill(dateOfBirth);
  await page.getByRole("checkbox").check();
  await button(page, t.signUp.submit).click();
}

export async function logIn(
  page: Page,
  email: string,
  password = PASSWORD,
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel(t.email).fill(email);
  await page.getByLabel(t.password).fill(password);
  await button(page, t.logIn.submit).click();
}

export async function expectHeading(page: Page, name: string): Promise<void> {
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

export async function signUpAndVerify(
  page: Page,
  email: string,
): Promise<void> {
  await signUp(page, email);
  await expectHeading(page, t.checkEmail.title);
  const [verification] = await waitForEmails(email, 1);
  await page.goto(linkIn(verification));
  await button(page, t.verifyEmail.submit).click();
  await expect(page.getByText(t.verifyEmail.success)).toBeVisible();
}

export async function requestReset(page: Page, email: string): Promise<void> {
  await page.goto("/forgot-password");
  await page.getByLabel(t.email).fill(email);
  await button(page, t.forgotPassword.submit).click();
}

export async function chooseNewPassword(
  page: Page,
  link: string,
  password: string,
): Promise<void> {
  await page.goto(link);
  await page.getByLabel(t.newPassword).fill(password);
  await button(page, t.resetPassword.submit).click();
}
