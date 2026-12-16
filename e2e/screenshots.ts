// Saves pictures of the app for the README: `npm run screenshots`.
import { expect, type Page, test } from "@playwright/test";
import messages from "../messages/en.json";
import { DEMO_LOGIN } from "../prisma/demo-profiles";
import { card, cards } from "./support/people";
import { expectHeading, logIn, t } from "./support/test";

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

async function save(page: Page, name: string): Promise<void> {
  await page.screenshot({
    path: `docs/screenshots/${name}.png`,
    animations: "disabled",
    caret: "hide",
  });
}

test.use({ viewport: PHONE, deviceScaleFactor: 2 });

test("sign-up", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel(t.email).fill("new-person@example.test");
  await page.getByLabel(t.signUp.dateOfBirth).fill("1992-03-14");
  // Removes the focus outline.
  await page.getByLabel(t.signUp.dateOfBirth).blur();
  await save(page, "sign-up");
});

test("pages for the demo login", async ({ page }) => {
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password) throw new Error("SEED_DEMO_PASSWORD is missing from .env");
  await logIn(page, DEMO_LOGIN.email, password);

  await expectHeading(page, messages.AppPage.title);
  await expect(cards(page)).toHaveCount(5);
  // Counts arrive just after the page, so wait for them.
  await expect(page.getByText("2 unread")).toBeVisible();
  await save(page, "suggestions");
  await page.setViewportSize(DESKTOP);
  await save(page, "suggestions-desktop");
  await page.setViewportSize(PHONE);

  await page.goto("/app/matches");
  await expect(card(page, "Demo Noa").getByText("2 unread")).toBeVisible();
  await save(page, "matches");

  await card(page, "Demo Wanjiru").getByRole("link").click();
  await expectHeading(page, "Demo Wanjiru");
  await expect(page.getByText(/know their cousins too/)).toBeInViewport();
  await expect(page.getByText("2 unread")).toBeVisible();
  await save(page, "conversation");

  await page.goto("/profile");
  await expectHeading(page, messages.Profile.title);
  await save(page, "profile");

  await page.goto("/readiness/questions");
  await expectHeading(page, messages.Readiness.form.title);
  await save(page, "readiness");
});
