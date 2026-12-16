import { readdir, readFile, rm } from "node:fs/promises";
import { expect } from "@playwright/test";
import {
  EMAIL_FOLDER,
  type FileEmailSender,
} from "../../src/lib/email/file-sender";

type Email = Parameters<FileEmailSender["send"]>[0];

export async function deleteOldEmails(): Promise<void> {
  await rm(EMAIL_FOLDER, { recursive: true, force: true });
}

/** Every email sent to this address so far, oldest first. */
async function emailsTo(address: string): Promise<Email[]> {
  const names = await readdir(EMAIL_FOLDER).catch(() => []);
  const emails = await Promise.all(
    names
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map(async (name): Promise<Email> =>
        JSON.parse(await readFile(`${EMAIL_FOLDER}/${name}`, "utf8")),
      ),
  );
  return emails.filter((email) => email.to === address);
}

/** Emails go out just after the page responds, so this waits until `count` have arrived. */
export async function waitForEmails(
  address: string,
  count: number,
): Promise<Email[]> {
  await expect
    .poll(async () => (await emailsTo(address)).length, {
      message: "number of emails received",
    })
    .toBe(count);
  return emailsTo(address);
}

export function linkIn(email: Email): string {
  const link = /https?:\/\/\S+/.exec(email.text)?.[0];
  if (!link) throw new Error(`No link in the email "${email.subject}"`);
  return link;
}
