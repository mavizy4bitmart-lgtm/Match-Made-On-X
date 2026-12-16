import { randomInt } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import {
  COUNTRY_CODES,
  LANGUAGE_CODES,
} from "../../src/lib/profile/places-and-languages";
import {
  addCompleteProfile,
  addReadiness,
  addUser,
  setDateOfBirth,
} from "./database";
import { bornYearsAgo, button, logIn, newEmail, signUpAndVerify } from "./test";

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
export function newPocket() {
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

export const card = (page: Page, name: string) =>
  page.getByRole("listitem").filter({
    has: page.getByRole("heading", { level: 2, name: new RegExp(`^${name},`) }),
  });

export const cards = (page: Page) => page.getByRole("heading", { level: 2 });

export const like = (page: Page, name: string) =>
  button(page, `Like ${name}`).click();
export const pass = (page: Page, name: string) =>
  button(page, `Pass on ${name}`).click();

export async function newPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}
