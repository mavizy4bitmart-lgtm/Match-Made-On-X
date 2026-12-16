import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { LocalDateTime } from "@/components/local-date-time";
import { Link, redirect } from "@/i18n/navigation";
import { requireCompleteProfile } from "@/lib/profile/profile";
import { QUESTION_NAMES } from "@/lib/readiness/options";
import { getOwnReadiness } from "@/lib/readiness/readiness";
import {
  getReadiness,
  type ReadinessStatus,
  type SavedAnswers,
} from "@/lib/readiness/status";
import { toReadinessFormValues } from "@/lib/readiness/validation";
import { LogOutButton } from "../(auth)/log-out-button";
import { useOptionLabels } from "./use-option-labels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Readiness");
  return { title: t("title") };
}

/** The person's own result and answers, or the questionnaire if it's due. */
export default async function ReadinessPage() {
  await requireCompleteProfile();
  const answers = await getOwnReadiness();
  const readiness = getReadiness(answers);
  if (
    !answers ||
    readiness.status === "unanswered" ||
    readiness.status === "reconfirm"
  ) {
    return redirect({
      href: "/readiness/questions",
      locale: await getLocale(),
    });
  }
  const t = await getTranslations("Readiness");

  return (
    <main>
      {readiness.status === "ready" ? (
        <>
          <h1>{t("ready.title")}</h1>
          <p>{t("ready.body")}</p>
          <p>
            <Link href="/app">{t("ready.continue")}</Link>
          </p>
          <p>
            <Link href="/readiness/questions">{t("ready.update")}</Link>
          </p>
        </>
      ) : (
        <NotYet readiness={readiness} />
      )}
      <Answers answers={answers} />
      <p>
        <Link href="/profile">{t("profile")}</Link>
      </p>
      <LogOutButton />
    </main>
  );
}

function NotYet({
  readiness,
}: {
  readiness: Extract<ReadinessStatus, { status: "waiting" | "mayRetake" }>;
}) {
  const t = useTranslations("Readiness");

  return (
    <>
      <h1>{t("notYet.title")}</h1>
      <p>{t("notYet.body")}</p>
      <ul>
        {readiness.failures.map((failure) => (
          <li key={failure}>{t(`reasons.${failure}`)}</li>
        ))}
      </ul>
      <p>{t("notYet.kept")}</p>
      {readiness.status === "waiting" ? (
        <p>
          {t.rich("notYet.retakeAt", {
            date: () => (
              <LocalDateTime iso={readiness.retakeAt.toISOString()} />
            ),
          })}
        </p>
      ) : (
        <p>
          <Link href="/readiness/questions">{t("notYet.retake")}</Link>
        </p>
      )}
    </>
  );
}

function Answers({ answers }: { answers: SavedAnswers }) {
  const t = useTranslations("Readiness");
  const options = useOptionLabels();
  const values = toReadinessFormValues(answers);

  return (
    <section className="card" aria-labelledby="answers">
      <h2 id="answers">{t("title")}</h2>
      <p className="muted">{t("onlyYou")}</p>
      <dl>
        {QUESTION_NAMES.map((question) => (
          <div key={question}>
            <dt>{t(`questions.${question}`)}</dt>
            <dd>
              {
                options[question].find(
                  (option) => option.value === values[question],
                )?.label
              }
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
