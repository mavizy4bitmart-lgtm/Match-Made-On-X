import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireVerifiedUser } from "@/lib/auth/session";
import {
  type Conversation,
  loadConversation,
} from "@/lib/messaging/conversation";
import { matchIdSchema } from "@/lib/messaging/validation";
import { requireReadiness } from "@/lib/readiness/readiness";

/**
 * The conversation in this page's address. Anyone it isn't open to goes back to
 * their matches, with the same message whatever the reason.
 */
export async function requireConversation(
  params: Promise<{ id: string }>,
): Promise<Conversation & { matchId: string }> {
  const user = await requireVerifiedUser();
  await requireReadiness();

  const matchId = matchIdSchema.safeParse((await params).id);
  const conversation =
    matchId.success && (await loadConversation(user.id, matchId.data));
  if (!conversation) {
    return redirect({
      href: { pathname: "/app/matches", query: { result: "unavailable" } },
      locale: await getLocale(),
    });
  }
  return { ...conversation, matchId: matchId.data };
}
