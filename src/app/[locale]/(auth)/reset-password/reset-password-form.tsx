"use client";

import { useTranslations } from "next-intl";
import { FormField } from "@/components/form-field";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/password-limits";
import { resetPassword } from "../actions";
import { AuthForm } from "../auth-form";

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("Auth");

  return (
    <AuthForm action={resetPassword} submitLabel={t("resetPassword.submit")}>
      {({ fieldError }) => (
        <>
          <input type="hidden" name="token" value={token} />
          <FormField
            label={t("newPassword")}
            hint={t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            error={fieldError("password")}
          />
        </>
      )}
    </AuthForm>
  );
}
