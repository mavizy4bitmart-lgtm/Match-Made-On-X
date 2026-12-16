import { expect, test } from "@playwright/test";
import messages from "../messages/en.json";

test("home page loads in English", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(messages.Metadata.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { level: 1, name: messages.HomePage.title }),
  ).toBeVisible();
});
