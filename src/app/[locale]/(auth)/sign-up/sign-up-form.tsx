"use client";

import { useTranslations } from "next-intl";
import { FormField } from "@/components/form-field";
import { Link } from "@/i18n/navigation";
import { MINIMUM_AGE } from "@/lib/auth/age";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/password-limits";
import { signUp } from "../actions";
import { AuthForm } from "../auth-form";

export function SignUpForm() {
  const t = useTranslations("Auth");

  return (
    <AuthForm action={signUp} submitLabel={t("signUp.submit")}>
      {({ state, fieldError }) => (
        <>
          <FormField
            label={t("email")}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            error={fieldError("email")}
          />
          <FormField
            label={t("password")}
            hint={t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            error={fieldError("password")}
          />
          <FormField
            label={t("signUp.dateOfBirth")}
            hint={t("signUp.dateOfBirthHint", { age: MINIMUM_AGE })}
            name="dateOfBirth"
            type="date"
            autoComplete="bday"
            required
            defaultValue={state.values?.dateOfBirth}
            error={fieldError("dateOfBirth")}
          />
          <FormField
            // React ignores changes to defaultChecked, so remount to restore the tick.
            key={String(state.values?.terms)}
            label={t.rich("signUp.terms", {
              terms: (text) => (
                <Link href="/terms" target="_blank">
                  {text}
                </Link>
              ),
              privacy: (text) => (
                <Link href="/privacy" target="_blank">
                  {text}
                </Link>
              ),
            })}
            name="terms"
            type="checkbox"
            required
            defaultChecked={state.values?.terms}
            error={fieldError("terms")}
          />
        </>
      )}
    </AuthForm>
  );
}
