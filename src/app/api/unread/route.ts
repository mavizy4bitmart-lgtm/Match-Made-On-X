import { findMessagingUser } from "@/lib/messaging/access";
import { privateJson } from "@/lib/messaging/json";
import { countUnread } from "@/lib/messaging/unread";

/** How many unread messages the logged-in person has in each conversation. */
export async function GET(): Promise<Response> {
  const userId = await findMessagingUser();
  if (!userId) return privateJson(null, 401);

  return privateJson(await countUnread(userId));
}
