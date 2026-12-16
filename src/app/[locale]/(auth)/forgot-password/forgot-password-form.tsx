"use client";

import { useTranslations } from "next-intl";
import { FormField } from "@/components/form-field";
import { requestPasswordReset } from "../actions";
import { AuthForm } from "../auth-form";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");

  return (
    <AuthForm
      action={requestPasswordReset}
      submitLabel={t("forgotPassword.submit")}
      successMessage={t("forgotPassword.success")}
      afterSuccess={null}
    >
      {({ state, fieldError }) => (
        <FormField
          label={t("email")}
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.values?.email}
          error={fieldError("email")}
        />
      )}
    </AuthForm>
  );
}
