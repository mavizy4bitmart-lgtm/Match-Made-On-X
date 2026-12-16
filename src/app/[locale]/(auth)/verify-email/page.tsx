import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { readToken, type SearchParams } from "../search-params";
import { VerifyEmailForm } from "./verify-email-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.verifyEmail");
  return { title: t("title") };
}

/**
 * Asks for a click instead of confirming on arrival: email security scanners
 * open links by themselves, which would use up the link before the person sees it.
 */
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const t = await getTranslations("Auth.verifyEmail");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <VerifyEmailForm token={await readToken(searchParams)} />
      <p>
        {t.rich("help", {
          link: (text) => <Link href="/login">{text}</Link>,
        })}
      </p>
    </main>
  );
}
