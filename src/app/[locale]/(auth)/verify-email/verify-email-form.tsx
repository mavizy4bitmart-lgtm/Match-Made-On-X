"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { confirmEmail } from "../actions";
import { AuthForm } from "../auth-form";

export function VerifyEmailForm({ token }: { token: string }) {
  const t = useTranslations("Auth.verifyEmail");

  return (
    <AuthForm
      action={confirmEmail}
      submitLabel={t("submit")}
      successMessage={t("success")}
      afterSuccess={<Link href="/app">{t("continue")}</Link>}
    >
      {() => <input type="hidden" name="token" value={token} />}
    </AuthForm>
  );
}
