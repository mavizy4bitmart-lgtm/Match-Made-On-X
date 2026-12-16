"use client";

import { useTranslations } from "next-intl";
import { FormField } from "@/components/form-field";
import { logIn } from "../actions";
import { AuthForm } from "../auth-form";

export function LogInForm() {
  const t = useTranslations("Auth");

  return (
    <AuthForm action={logIn} submitLabel={t("logIn.submit")}>
      {({ state, fieldError }) => (
        <>
          <FormField
            label={t("email")}
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={state.values?.email}
            error={fieldError("email")}
          />
          <FormField
            label={t("password")}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={fieldError("password")}
          />
        </>
      )}
    </AuthForm>
  );
}
