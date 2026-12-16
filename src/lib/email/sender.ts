import { parseEnv } from "@/lib/env";
import { ConsoleEmailSender } from "./console-sender";
import { FileEmailSender } from "./file-sender";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

export function getEmailSender(): EmailSender {
  const { EMAIL_TRANSPORT } = parseEnv(process.env);
  switch (EMAIL_TRANSPORT) {
    case "console":
      return new ConsoleEmailSender();
    case "file":
      return new FileEmailSender();
  }
}
