import type { Browser, Page } from "@playwright/test";
import messages from "../messages/en.json";
import {
  addMatch,
  countUserData,
  findMatches,
  findMessages,
  findUser,
} from "./support/database";
import { card, like, newPage, newPocket } from "./support/people";
import { button, expect, expectHeading, PASSWORD, test } from "./support/test";

const t = messages.Messaging;
/** For what arrives from the other person: an open page checks every 4 seconds. */
const eventually = expect.configure({ timeout: 15_000 });
const tMatches = messages.Matching.matches;

const conversation = (matchId: string) => `/app/matches/${matchId}`;
const bubbles = (page: Page) =>
  page.getByRole("region", { name: t.messages }).locator("ol > li");
const bubble = (page: Page, text: string) =>
  bubbles(page).filter({ hasText: text });
const box = (page: Page) => page.getByLabel(t.write);
const nav = (page: Page) => page.getByRole("navigation");
const unread = (count: number) => `${count} unread`;
const unreadCounts = async (page: Page) =>
  (await page.request.get("/api/unread")).json();

async function send(page: Page, text: string): Promise<void> {
  await box(page).fill(text);
  await button(page, t.send).click();
  await expect(box(page)).toHaveValue("");
  await expect(bubble(page, text)).toBeVisible();
}

/** Amara (`page`) and Tunde (`his`), logged in and matched. */
async function matchedPair(browser: Browser, page: Page, sent: string[] = []) {
  const pocket = newPocket();
  const his = await newPage(browser);
  const hisEmail = await pocket.logInAs(his, { name: "Tunde", isMan: true });
  const herEmail = await pocket.logInAs(page, { name: "Amara" });
  const matchId = await addMatch(
    [herEmail, hisEmail],
    sent.map((body) => ({ from: hisEmail, body })),
  );
  return { his, hisEmail, herEmail, matchId };
}

async function expectUnavailable(page: Page): Promise<void> {
  await eventually(page.getByText(t.unavailable)).toBeVisible();
  await expect(box(page)).toHaveCount(0);
  await expect(bubbles(page)).toHaveCount(0);
}

test("two people match, then exchange messages without reloading", async ({
  browser,
  page,
}) => {
  test.slow();
  const pocket = newPocket();
  const his = await newPage(browser);
  await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  await like(page, "Tunde");
  await expect(page.getByText(messages.Matching.results.liked)).toBeVisible();
  await his.goto("/app");
  await like(his, "Amara");
  await expect(his.getByText(messages.Matching.results.matched)).toBeVisible();

  for (const [person, other] of [
    [page, "Tunde"],
    [his, "Amara"],
  ] as const) {
    await nav(person).getByRole("link", { name: "Matches" }).click();
    await card(person, other).getByRole("link").click();
    await expectHeading(person, other);
    await expect(person.getByText(t.safety.money)).toBeVisible();
    await expect(person.getByText(t.safety.public)).toBeVisible();
    await expect(person.getByText(t.safety.inApp)).toBeVisible();
  }

  let reloads = 0;
  for (const person of [page, his]) {
    person.on("framenavigated", () => reloads++);
  }
  await send(page, "Hello Tunde!\nHow are you?");
  await eventually(bubble(his, "Hello Tunde!")).toContainText("Amara wrote:");
  await expect(his.getByRole("status")).toContainText("Hello Tunde!");
  await send(his, "أنا بخير 😀");
  await eventually(bubble(page, "أنا بخير 😀")).toContainText("Tunde wrote:");
  // HTML and links are only ever text.
  await send(page, "<b>bold</b> https://example.com");
  await eventually(
    bubble(his, "<b>bold</b> https://example.com"),
  ).toBeVisible();
  await expect(bubbles(his).getByRole("link")).toHaveCount(0);
  expect(reloads).toBe(0);

  await expect(bubbles(page)).toHaveCount(3);
  await page.reload();
  await expect(bubbles(page)).toHaveCount(3);
  await expect(bubbles(page).last()).toBeInViewport();
});

test("a message needs text, and not too much of it", async ({
  browser,
  page,
}) => {
  const { matchId } = await matchedPair(browser, page);
  await page.goto(conversation(matchId));
  await box(page).fill("   ");
  await button(page, t.send).click();
  await expect(page.getByText(t.errors.empty)).toBeVisible();

  const tooLong = "a".repeat(2001);
  await box(page).fill(tooLong);
  await button(page, t.send).click();
  await expect(page.getByText("The limit is 2,000 characters.")).toBeVisible();
  await expect(box(page)).toHaveValue(tooLong);
  expect(await findMessages(matchId)).toEqual([]);
});

test("nobody else can open, read, send to, or close a conversation", async ({
  browser,
  page,
}) => {
  const { his, matchId } = await matchedPair(browser, page, ["Just for you"]);
  const path = conversation(matchId);
  const api = `/api/matches/${matchId}/messages?after=0`;

  const outsider = await newPage(browser);
  const own = await matchedPair(browser, outsider);
  for (const address of [
    path,
    `${path}/unmatch`,
    conversation("6b0c2c4e-0000-4000-8000-000000000000"),
    conversation("not-an-id"),
  ]) {
    await outsider.goto(address);
    await expectHeading(outsider, tMatches.title);
    await expect(
      outsider.getByText(tMatches.results.unavailable),
    ).toBeVisible();
    expect(await outsider.content()).not.toContain("Just for you");
  }
  const denied = await outsider.request.get(api);
  expect(denied.status()).toBe(404);
  expect(await denied.text()).toBe("null");
  const missing = await outsider.request.get(
    "/api/matches/6b0c2c4e-0000-4000-8000-000000000000/messages?after=0",
  );
  expect([missing.status(), await missing.text()]).toEqual([404, "null"]);

  // Their own forms, with the requests changed on the way to name the other
  // conversation. Changing the page isn't enough: React may change it back.
  let attacks = 0;
  await outsider.route("**/app/matches/**", async (route) => {
    const body = route.request().postData();
    // Not the check that marks messages as read, which isn't a form.
    if (!body?.includes('name="')) return route.fallback();
    const changed = body.replaceAll(own.matchId, matchId);
    if (changed !== body) attacks++;
    await route.continue({ postData: changed });
  });
  await outsider.goto(conversation(own.matchId));
  await box(outsider).fill("Let me in");
  await button(outsider, t.send).click();
  await expectUnavailable(outsider);
  expect(attacks).toBe(1);
  await outsider.goto(`${conversation(own.matchId)}/unmatch`);
  await button(outsider, t.unmatch.submit).click();
  await expect(outsider.getByText(tMatches.results.unavailable)).toBeVisible();
  expect(attacks).toBe(2);

  expect(await findMessages(matchId)).toHaveLength(1);
  expect(await findMessages(own.matchId)).toEqual([]);
  await page.goto(path);
  await send(page, "Still open");
  await his.goto(path);
  await expect(bubble(his, "Still open")).toBeVisible();

  const visitor = await newPage(browser);
  await visitor.goto(path);
  await expectHeading(visitor, messages.Auth.logIn.title);
  for (const address of [api, "/api/unread"]) {
    const response = await visitor.request.get(address);
    expect([response.status(), await response.text()]).toEqual([401, "null"]);
  }
});

test("after unmatching, neither person can read or send", async ({
  browser,
  page,
}) => {
  const { his, matchId } = await matchedPair(browser, page, ["Hello"]);
  const path = conversation(matchId);
  await his.goto(path);
  await expect(bubble(his, "Hello")).toBeVisible();
  // She has it open in two tabs. One of them never hears about the unmatching.
  const staleTab = await page.context().newPage();
  await staleTab.route("**/api/matches/**", (route) => route.abort());
  await staleTab.goto(path);
  await expect(bubble(staleTab, "Hello")).toBeVisible();

  await page.goto(path);
  await page.getByRole("link", { name: t.unmatch.link }).click();
  await expectHeading(page, t.unmatch.title);
  await page.getByRole("link", { name: t.unmatch.back }).click();
  await expect(bubble(page, "Hello")).toBeVisible();
  await page.getByRole("link", { name: t.unmatch.link }).click();
  await button(page, t.unmatch.submit).click();
  await expect(page.getByText(tMatches.results.unmatched)).toBeVisible();
  await expect(page.getByText(tMatches.none)).toBeVisible();

  // His page was open the whole time.
  await expectUnavailable(his);
  await box(staleTab).fill("One last thing");
  await button(staleTab, t.send).click();
  await expectUnavailable(staleTab);
  expect(await findMessages(matchId)).toHaveLength(1);

  for (const person of [page, his]) {
    await person.goto(path);
    await expect(person.getByText(tMatches.results.unavailable)).toBeVisible();
    await expect(person.getByText(tMatches.none)).toBeVisible();
    const response = await person.request.get(
      `/api/matches/${matchId}/messages?after=0`,
    );
    expect(response.status()).toBe(404);
    expect(await unreadCounts(person)).toEqual({});
  }
});

test("unread counts go up, then clear once read", async ({ browser, page }) => {
  const { his, matchId } = await matchedPair(browser, page, ["One", "Two"]);
  await page.goto("/app/matches");
  await expect(nav(page)).toContainText(unread(2));
  await expect(card(page, "Tunde")).toContainText(unread(2));

  await his.goto(conversation(matchId));
  await send(his, "Three");
  await nav(page).getByRole("link", { name: "Suggestions" }).click();
  await expect(nav(page)).toContainText(unread(3));
  // Your own messages are never unread.
  await expect(nav(his)).not.toContainText("unread");

  await page.goto(conversation(matchId));
  await expect(bubble(page, "Three")).toBeVisible();
  await eventually.poll(() => unreadCounts(page)).toEqual({});
  await expect(nav(page)).not.toContainText("unread");
  await nav(page).getByRole("link", { name: "Matches" }).click();
  await expect(card(page, "Tunde")).toBeVisible();
  await expect(card(page, "Tunde")).not.toContainText("unread");

  // A new message reaches the open matches page without a reload.
  await send(his, "Four");
  // Stands in for waiting 30 seconds: coming back online also checks at once.
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(card(page, "Tunde")).toContainText(unread(1));
  await expect(nav(page)).toContainText(unread(1));
});

test("older messages load a page at a time, in order", async ({
  browser,
  page,
}) => {
  const all = Array.from({ length: 70 }, (_, i) => `Message number ${i + 1}.`);
  const { matchId } = await matchedPair(browser, page, all);
  await page.goto(conversation(matchId));
  await expect(bubbles(page)).toHaveCount(30);
  await expect(bubbles(page).last()).toContainText("Message number 70.");
  await expect(bubbles(page).last()).toBeInViewport();
  await expect(page.getByText(t.safety.title)).toHaveCount(0);

  await button(page, t.showOlder).click();
  await expect(bubbles(page)).toHaveCount(60);
  // What was at the top stays on the screen.
  await expect(bubble(page, "Message number 41.")).toBeInViewport();
  await button(page, t.showOlder).click();
  await expect(bubbles(page)).toHaveCount(70);
  await expect(button(page, t.showOlder)).toHaveCount(0);
  await expect(page.getByText(t.safety.title)).toBeVisible();
  const texts = await bubbles(page).locator(".multiline").allTextContents();
  expect(texts).toEqual(all);
});

test("sending too quickly is refused, and the text is kept", async ({
  browser,
  page,
}) => {
  const { matchId } = await matchedPair(browser, page);
  await page.goto(conversation(matchId));
  for (let i = 1; i <= 20; i++) await send(page, `Number ${i}.`);
  await box(page).fill("One too many");
  await button(page, t.send).click();
  await expect(page.getByText(t.errors.tooMany)).toBeVisible();
  await expect(box(page)).toHaveValue("One too many");
  expect(await findMessages(matchId)).toHaveLength(20);
});

test("a lost connection keeps the text", async ({ browser, page }) => {
  const { matchId } = await matchedPair(browser, page);
  await page.goto(conversation(matchId));
  await send(page, "Before");
  await page.context().setOffline(true);
  await box(page).fill("During");
  await button(page, t.send).click();
  await expect(page.getByText(t.errors.failed)).toBeVisible();
  await eventually(page.getByText(t.problems.offline)).toBeVisible();
  await expect(box(page)).toHaveValue("During");

  await page.context().setOffline(false);
  await button(page, t.send).click();
  await expect(bubble(page, "During")).toBeVisible();
  await eventually(page.getByText(t.problems.offline)).toHaveCount(0);
});

test("liking each other at the same moment makes one match", async ({
  browser,
  page,
}) => {
  const pocket = newPocket();
  const his = await newPage(browser);
  const hisEmail = await pocket.logInAs(his, { name: "Tunde", isMan: true });
  await pocket.logInAs(page, { name: "Amara" });
  await his.goto("/app");
  await Promise.all([like(page, "Tunde"), like(his, "Amara")]);

  await expect.poll(async () => (await findMatches(hisEmail)).length).toBe(1);
  for (const [person, other] of [
    [page, "Tunde"],
    [his, "Amara"],
  ] as const) {
    await expect(card(person, other)).toHaveCount(0);
    await person.goto("/app/matches");
    await expect(card(person, other)).toBeVisible();
  }
});

test("deleting an account deletes its conversations for both people", async ({
  browser,
  page,
}) => {
  const { his, hisEmail, matchId } = await matchedPair(browser, page, ["Hi"]);
  await page.goto(conversation(matchId));
  await send(page, "Hi yourself");
  const user = await findUser(hisEmail);
  if (!user) throw new Error("The account wasn't created");

  await his.goto("/delete-account");
  await his.getByLabel(messages.Auth.password).fill(PASSWORD);
  await button(his, messages.Auth.deleteAccount.submit).click();
  await expectHeading(his, messages.Auth.accountDeleted.title);
  expect(await countUserData(user.id)).toBe(0);
  expect(await findMessages(matchId)).toEqual([]);

  await expectUnavailable(page);
  await page.goto("/app/matches");
  await expect(page.getByText(tMatches.none)).toBeVisible();
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("a conversation fits, with the text box on the screen", async ({
    browser,
    page,
  }) => {
    const { matchId } = await matchedPair(browser, page, [
      "W".repeat(2000),
      "Short",
    ]);
    await page.goto(conversation(matchId));
    await expect(box(page)).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(box(page)).toBeInViewport();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
