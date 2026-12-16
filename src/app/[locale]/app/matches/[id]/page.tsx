import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ConversationView } from "./conversation-view";
import { requireConversation } from "./load";

/** Without the other person's name, which would stay in the browser's history. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Messaging");
  return { title: t("title") };
}

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { matchId, displayName, messages, hasMore } =
    await requireConversation(params);

  return (
    <ConversationView
      key={matchId}
      matchId={matchId}
      name={displayName}
      firstMessages={messages}
      hasOlderMessages={hasMore}
    />
  );
}
