import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { UnreadBadge } from "@/components/unread";
import { Link } from "@/i18n/navigation";
import { getOwnMatches } from "@/lib/matching/matches";
import { LogOutButton } from "../../(auth)/log-out-button";
import type { SearchParams } from "../../(auth)/search-params";
import { PersonCard } from "../person-card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Matching.matches");
  return { title: t("title") };
}

const RESULTS = ["unmatched", "unavailable"] as const;

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const matches = await getOwnMatches();
  const { result: param } = await searchParams;
  const result = RESULTS.find((code) => code === param);
  const t = await getTranslations("Matching.matches");

  return (
    <main>
      <h1>{t("title")}</h1>
      {result && <p role="status">{t(`results.${result}`)}</p>}
      {matches.length > 0 ? (
        <>
          <p>{t("intro")}</p>
          <ul className="people">
            {matches.map(({ id, card }) => (
              <PersonCard key={id} person={card}>
                <p>
                  <Link href={`/app/matches/${id}`}>
                    {t.rich("messages", {
                      name: () => <bdi>{card.displayName}</bdi>,
                    })}
                  </Link>{" "}
                  <UnreadBadge matchId={id} />
                </p>
              </PersonCard>
            ))}
          </ul>
        </>
      ) : (
        <p>{t("none")}</p>
      )}
      <p>
        <Link href="/app">{t("back")}</Link>
      </p>
      <LogOutButton />
    </main>
  );
}
