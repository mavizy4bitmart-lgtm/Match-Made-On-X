import type { MessageError } from "@/lib/messaging/validation";

/** Codes, not text: Server Actions can't read the page's language, so forms translate. */
export type SendError = MessageError | "tooMany" | "failed";

export type SendState =
  | { status: "sent" | "unavailable" }
  | { status: "error"; error: SendError }
  | { status?: undefined };
