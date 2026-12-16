import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getOwnMatches } from "@/lib/matching/matches";
import { LogOutButton } from "../../(auth)/log-out-button";
import { PersonCard } from "../person-card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Matching.matches");
  return { title: t("title") };
}

export default async function MatchesPage() {
  const matches = await getOwnMatches();
  const t = await getTranslations("Matching.matches");

  return (
    <main>
      <h1>{t("title")}</h1>
      {matches.length > 0 ? (
        <>
          <p>{t("intro")}</p>
          <ul className="people">
            {matches.map(({ id, card }) => (
              <PersonCard key={id} person={card} />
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
