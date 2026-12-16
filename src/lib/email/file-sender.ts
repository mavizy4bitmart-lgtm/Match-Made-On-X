import { randomUUID } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import type { EmailMessage, EmailSender } from "./sender";

/** Relative to the project root. The browser tests read from the same folder. */
export const EMAIL_FOLDER = ".emails";

/** For browser tests. `parseEnv` refuses it anywhere but localhost. */
export class FileEmailSender implements EmailSender {
  async send(message: EmailMessage): Promise<void> {
    await mkdir(EMAIL_FOLDER, { recursive: true });
    const path = `${EMAIL_FOLDER}/${Date.now()}-${randomUUID()}`;
    // Renamed once complete, so a test can never read a half-written file.
    await writeFile(`${path}.tmp`, JSON.stringify(message));
    await rename(`${path}.tmp`, `${path}.json`);
  }
}
