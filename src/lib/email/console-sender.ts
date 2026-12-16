import type { EmailMessage, EmailSender } from "./sender";

/** For local development. `parseEnv` refuses it anywhere but localhost. */
export class ConsoleEmailSender implements EmailSender {
  async send({ to, subject, text }: EmailMessage): Promise<void> {
    console.log(
      `\n--- Email (not really sent) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n--- End of email ---\n`,
    );
  }
}
