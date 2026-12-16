import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.checkEmail");
  return { title: t("title") };
}

/** The same for every sign-up, so it can't reveal whether the email was already registered. */
export default function CheckEmailPage() {
  const t = useTranslations("Auth.checkEmail");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <p>
        {t.rich("help", {
          link: (text) => <Link href="/login">{text}</Link>,
        })}
      </p>
    </main>
  );
}
