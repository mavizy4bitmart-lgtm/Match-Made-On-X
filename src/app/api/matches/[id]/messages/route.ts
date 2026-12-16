import type { NextRequest } from "next/server";
import { findMessagingUser } from "@/lib/messaging/access";
import { loadMessages } from "@/lib/messaging/conversation";
import { privateJson } from "@/lib/messaging/json";
import { matchIdSchema, pageSchema } from "@/lib/messaging/validation";

/** Messages newer than `?after=` or older than `?before=` a message number. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const userId = await findMessagingUser();
  if (!userId) return privateJson(null, 401);

  const matchId = matchIdSchema.safeParse((await params).id);
  const page = pageSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!matchId.success || !page.success) return privateJson(null, 404);

  const loaded = await loadMessages(userId, matchId.data, page.data);
  return loaded ? privateJson(loaded) : privateJson(null, 404);
}
