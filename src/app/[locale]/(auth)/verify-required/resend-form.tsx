"use client";

import { useTranslations } from "next-intl";
import { resendVerification } from "../actions";
import { AuthForm } from "../auth-form";

export function ResendForm() {
  const t = useTranslations("Auth.verifyRequired");

  return (
    <AuthForm
      action={resendVerification}
      submitLabel={t("submit")}
      successMessage={t("success")}
    />
  );
}
