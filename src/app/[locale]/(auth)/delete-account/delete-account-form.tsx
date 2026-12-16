"use client";

import { useTranslations } from "next-intl";
import { FormField } from "@/components/form-field";
import { deleteAccount } from "../actions";
import { AuthForm } from "../auth-form";

export function DeleteAccountForm() {
  const t = useTranslations("Auth");

  return (
    <AuthForm action={deleteAccount} submitLabel={t("deleteAccount.submit")}>
      {({ fieldError }) => (
        <FormField
          label={t("password")}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={fieldError("password")}
        />
      )}
    </AuthForm>
  );
}
