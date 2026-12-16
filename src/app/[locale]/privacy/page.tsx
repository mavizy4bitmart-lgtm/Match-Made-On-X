import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PrivacyPage");
  return { title: t("title") };
}

export default function PrivacyPage() {
  const t = useTranslations("PrivacyPage");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
    </main>
  );
}
