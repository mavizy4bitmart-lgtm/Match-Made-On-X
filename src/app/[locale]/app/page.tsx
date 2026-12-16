import type { Metadata } from "next";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LocalDateTime } from "@/components/local-date-time";
import { SubmitButton } from "@/components/submit-button";
import { Link } from "@/i18n/navigation";
import {
  DAILY_LIMIT,
  type DecisionResult,
  getTodaysSuggestions,
  type Suggestion,
} from "@/lib/matching/suggestions";
import { LogOutButton } from "../(auth)/log-out-button";
import type { SearchParams } from "../(auth)/search-params";
import { answerSuggestion } from "./actions";
import { PersonCard } from "./person-card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AppPage");
  return { title: t("title") };
}

const RESULTS: DecisionResult[] = ["matched", "liked", "passed", "unavailable"];

export default async function AppPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { suggestions, hadAny, nextAt } = await getTodaysSuggestions();
  const { result: param } = await searchParams;
  const result = RESULTS.find((code) => code === param);
  const t = await getTranslations("AppPage");
  const tMatching = await getTranslations("Matching");

  return (
    <main>
      <h1>{t("title")}</h1>
      {result && <p role="status">{tMatching(`results.${result}`)}</p>}
      <p>
        <Link href="/app/matches">{t("matches")}</Link>
      </p>

      {suggestions.length > 0 ? (
        <>
          <p>{tMatching("intro", { max: DAILY_LIMIT })}</p>
          <p>{tMatching("passIsFinal")}</p>
          <ul className="people">
            {suggestions.map(({ id, card, reasons }) => (
              <PersonCard key={id} person={card} reasons={reasons}>
                <AnswerForm suggestionId={id} name={card.displayName} />
              </PersonCard>
            ))}
          </ul>
        </>
      ) : (
        <p>{hadAny ? tMatching("doneToday") : tMatching("noneToday")}</p>
      )}
      <p>
        {tMatching.rich("nextAt", {
          date: () => <LocalDateTime iso={nextAt.toISOString()} />,
        })}
      </p>

      <p>
        <Link href="/profile">{t("profile")}</Link>
      </p>
      <p>
        <Link href="/readiness">{t("readiness")}</Link>
      </p>
      <LogOutButton />
    </main>
  );
}

function AnswerForm({
  suggestionId,
  name,
}: {
  suggestionId: Suggestion["id"];
  name: string;
}) {
  const t = useTranslations("Matching");

  return (
    <form action={answerSuggestion} className="answers">
      <input type="hidden" name="locale" value={useLocale()} />
      <input type="hidden" name="suggestionId" value={suggestionId} />
      {/* The name tells screen reader users whose button this is. */}
      <SubmitButton
        name="decision"
        value="LIKED"
        aria-label={t("likeName", { name })}
      >
        {t("like")}
      </SubmitButton>
      <SubmitButton
        name="decision"
        value="PASSED"
        className="secondary"
        aria-label={t("passName", { name })}
      >
        {t("pass")}
      </SubmitButton>
    </form>
  );
}
