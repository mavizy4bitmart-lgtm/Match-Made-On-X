import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { SubmitButton } from "@/components/submit-button";
import { Link } from "@/i18n/navigation";
import { unmatch } from "../actions";
import { requireConversation } from "../load";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Messaging.unmatch");
  return { title: t("title") };
}

export default async function UnmatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { matchId, displayName } = await requireConversation(params);
  const t = await getTranslations("Messaging.unmatch");
  const locale = await getLocale();
  const name = () => <bdi>{displayName}</bdi>;

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t.rich("body", { name })}</p>
      <form action={unmatch}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="matchId" value={matchId} />
        <SubmitButton>{t("submit")}</SubmitButton>
      </form>
      <p>
        <Link href={`/app/matches/${matchId}`}>{t("back")}</Link>
      </p>
    </main>
  );
}
