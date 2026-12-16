import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSession } from "@/lib/auth/session";
import { DeleteAccountForm } from "./delete-account-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.deleteAccount");
  return { title: t("title") };
}

/** Open to everyone logged in: an unconfirmed email is no reason to keep someone's data. */
export default async function DeleteAccountPage() {
  if (!(await getSession())) {
    return redirect({ href: "/login", locale: await getLocale() });
  }
  const t = await getTranslations("Auth.deleteAccount");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <DeleteAccountForm />
      <p>
        <Link href="/app">{t("back")}</Link>
      </p>
    </main>
  );
}
