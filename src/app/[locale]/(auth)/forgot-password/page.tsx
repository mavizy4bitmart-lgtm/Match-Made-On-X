import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForgotPasswordForm } from "./forgot-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.forgotPassword");
  return { title: t("title") };
}

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth.forgotPassword");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <ForgotPasswordForm />
      <p>
        <Link href="/login">{t("backToLogIn")}</Link>
      </p>
    </main>
  );
}
