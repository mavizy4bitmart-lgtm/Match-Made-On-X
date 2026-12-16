import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { requireCompleteProfile } from "@/lib/profile/profile";
import { getOwnReadiness } from "@/lib/readiness/readiness";
import {
  getReadiness,
  RECONFIRM_AFTER_MONTHS,
  RETAKE_AFTER_DAYS,
} from "@/lib/readiness/status";
import { toReadinessFormValues } from "@/lib/readiness/validation";
import { LogOutButton } from "../../(auth)/log-out-button";
import { QuestionsForm } from "./questions-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Readiness.form");
  return { title: t("title") };
}

export default async function ReadinessQuestionsPage() {
  await requireCompleteProfile();
  const answers = await getOwnReadiness();
  const { status } = getReadiness(answers);
  if (status === "waiting") {
    return redirect({ href: "/readiness", locale: await getLocale() });
  }
  const t = await getTranslations("Readiness");

  return (
    <main>
      <h1>{t("form.title")}</h1>
      {status === "reconfirm" ? (
        <p>{t("form.reconfirm", { months: RECONFIRM_AFTER_MONTHS })}</p>
      ) : (
        <p>{t("form.intro")}</p>
      )}
      <p>{t("form.privacy")}</p>
      <p>{t("form.waitNotice", { days: RETAKE_AFTER_DAYS })}</p>
      <QuestionsForm savedValues={toReadinessFormValues(answers)} />
      <p>
        <Link href="/profile">{t("profile")}</Link>
      </p>
      <LogOutButton />
    </main>
  );
}
