import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SearchParams } from "../search-params";
import { LogInForm } from "./log-in-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.logIn");
  return { title: t("title") };
}

export default async function LogInPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const t = await getTranslations("Auth.logIn");
  const { passwordChanged } = await searchParams;

  return (
    <main>
      <h1>{t("title")}</h1>
      {passwordChanged === "1" && <p role="status">{t("passwordChanged")}</p>}
      <LogInForm />
      <p>
        <Link href="/forgot-password">{t("forgotPassword")}</Link>
      </p>
      <p>
        {t.rich("noAccount", {
          link: (text) => <Link href="/sign-up">{text}</Link>,
        })}
      </p>
    </main>
  );
}
