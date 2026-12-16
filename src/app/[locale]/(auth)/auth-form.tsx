"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useActionState, useEffect, useRef } from "react";
import { FormStatus } from "@/components/form-status";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "./form-state";

interface AuthFormProps {
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  successMessage?: string;
  /** Shown in place of the form's fields and button after it succeeds. */
  afterSuccess?: ReactNode;
  children?: (helpers: {
    state: FormState;
    fieldError: (name: string) => string | undefined;
  }) => ReactNode;
}

/** What every account form shares: its language, results, and keyboard focus. */
export function AuthForm({
  action,
  submitLabel,
  successMessage,
  afterSuccess,
  children,
}: AuthFormProps) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, formAction] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [state]);

  const fieldError = (name: string) => {
    const code = state.fieldErrors?.[name];
    return code && t(`fieldErrors.${code}`);
  };
  const isDone = state.success && afterSuccess !== undefined;

  return (
    // noValidate: the browser's own messages would ignore the app's language.
    <form ref={formRef} action={formAction} noValidate>
      <FormStatus
        error={state.formError && t(`formErrors.${state.formError}`)}
        success={state.success && successMessage}
      />
      {isDone ? (
        afterSuccess
      ) : (
        <>
          <input type="hidden" name="locale" value={locale} />
          {children?.({ state, fieldError })}
          <SubmitButton>{submitLabel}</SubmitButton>
        </>
      )}
    </form>
  );
}
