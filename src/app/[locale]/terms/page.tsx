import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("TermsPage");
  return { title: t("title") };
}

export default function TermsPage() {
  const t = useTranslations("TermsPage");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
    </main>
  );
}
