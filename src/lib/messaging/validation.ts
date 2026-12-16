import { z } from "zod";
import { fits, isSafeText, tidy } from "@/lib/text";

export const MESSAGE_MAX_LENGTH = 2000;

/** Each code is a key under `Messaging.errors` in the messages files. */
export const MESSAGE_ERRORS = ["empty", "tooLong", "invalid"] as const;

export type MessageError = (typeof MESSAGE_ERRORS)[number];

/** Makes a misspelled code a type error. */
const code = (error: MessageError) => ({ error });

// Something other than spaces and invisible characters, such as an emoji.
const VISIBLE = /[^\p{C}\p{Z}]/u;

export const messageSchema = z
  .string(code("empty"))
  .transform(tidy)
  .pipe(
    z
      .string()
      .refine((value) => VISIBLE.test(value), {
        ...code("empty"),
        abort: true,
      })
      .refine(fits(MESSAGE_MAX_LENGTH), code("tooLong"))
      .refine(isSafeText, code("invalid")),
  );

export const matchIdSchema = z.uuid();

const messageNumber = z.coerce.number().int().min(0).max(2_147_483_647);

/** Which messages to load: newer than one, or older than one. */
export const pageSchema = z.union([
  z.strictObject({ after: messageNumber }),
  z.strictObject({ before: messageNumber }),
]);

export type MessagePage = z.infer<typeof pageSchema>;

export const readUpToSchema = z.number().int().min(1).max(2_147_483_647);

/** The first problem with a message. */
export function toMessageError(error: z.ZodError): MessageError {
  const { message } = error.issues[0];
  return MESSAGE_ERRORS.find((known) => known === message) ?? "invalid";
}
