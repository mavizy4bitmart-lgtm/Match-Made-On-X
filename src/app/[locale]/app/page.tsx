import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireReadiness } from "@/lib/readiness/readiness";
import { LogOutButton } from "../(auth)/log-out-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AppPage");
  return { title: t("title") };
}

export default async function AppPage() {
  await requireReadiness();
  const t = await getTranslations("AppPage");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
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
