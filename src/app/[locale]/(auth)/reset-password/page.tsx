import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { readToken, type SearchParams } from "../search-params";
import { ResetPasswordForm } from "./reset-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.resetPassword");
  return { title: t("title") };
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const t = await getTranslations("Auth.resetPassword");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <ResetPasswordForm token={await readToken(searchParams)} />
      <p>
        <Link href="/forgot-password">{t("newLink")}</Link>
      </p>
    </main>
  );
}
