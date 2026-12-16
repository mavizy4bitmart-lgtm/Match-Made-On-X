"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { requireVerifiedUser } from "@/lib/auth/session";
import { localeSchema } from "@/lib/auth/validation";
import { clientIp } from "@/lib/client-ip";
import * as conversation from "@/lib/messaging/conversation";
import {
  matchIdSchema,
  messageSchema,
  readUpToSchema,
  toMessageError,
} from "@/lib/messaging/validation";
import { isAllowed } from "@/lib/rate-limit";
import { requireReadiness } from "@/lib/readiness/readiness";
import type { SendState } from "./form-state";

// Every export here is a public endpoint: anyone can call it with any input.
// The functions in conversation.ts check that the person belongs to the match
// and that it is still active. Never log what people write.

export async function sendMessage(
  _previous: SendState,
  form: FormData,
): Promise<SendState> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const user = await requireVerifiedUser(locale);
  await requireReadiness(locale);

  const matchId = matchIdSchema.safeParse(form.get("matchId"));
  if (!matchId.success) return { status: "unavailable" };
  const body = messageSchema.safeParse(form.get("body"));
  if (!body.success) {
    return { status: "error", error: toMessageError(body.error) };
  }

  const ip = clientIp(await headers());
  if (!(await isAllowed("sendMessage", { ip, email: user.email }))) {
    return { status: "error", error: "tooMany" };
  }
  return {
    status: await conversation.sendMessage(user.id, matchId.data, body.data),
  };
}

/** Remembers that the logged-in person has seen every message up to this number. */
export async function markRead(
  locale: unknown,
  matchId: unknown,
  upTo: unknown,
): Promise<void> {
  const checked = localeSchema.parse({ locale });
  const user = await requireVerifiedUser(checked.locale);
  await requireReadiness(checked.locale);
  await conversation.markRead(
    user.id,
    matchIdSchema.parse(matchId),
    readUpToSchema.parse(upTo),
  );
}

export async function unmatch(form: FormData): Promise<void> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const user = await requireVerifiedUser(locale);
  await requireReadiness(locale);

  const matchId = matchIdSchema.safeParse(form.get("matchId"));
  const result = matchId.success
    ? await conversation.unmatch(user.id, matchId.data)
    : "unavailable";
  // Otherwise the Back button could show the browser's copy of the conversation.
  revalidatePath("/", "layout");
  redirect({ href: { pathname: "/app/matches", query: { result } }, locale });
}
