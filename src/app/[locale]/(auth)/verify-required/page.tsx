import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSession } from "@/lib/auth/session";
import { LogOutButton } from "../log-out-button";
import { ResendForm } from "./resend-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.verifyRequired");
  return { title: t("title") };
}

/** The only page for people who are logged in but haven't confirmed their email. */
export default async function VerifyRequiredPage() {
  const session = await getSession();
  if (!session) {
    return redirect({ href: "/login", locale: await getLocale() });
  }
  if (session.user.emailVerified) {
    return redirect({ href: "/app", locale: await getLocale() });
  }
  const t = await getTranslations("Auth.verifyRequired");
  const tProfile = await getTranslations("Profile");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body", { email: session.user.email })}</p>
      <ResendForm />
      <LogOutButton />
      <p>
        <Link href="/delete-account">{tProfile("deleteAccount")}</Link>
      </p>
    </main>
  );
}
