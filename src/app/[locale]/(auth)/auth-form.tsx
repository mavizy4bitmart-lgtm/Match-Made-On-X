"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useActionState } from "react";
import { ActionForm } from "@/components/action-form";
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

/** A form whose results are described under `Auth` in the messages files. */
export function AuthForm({
  action,
  submitLabel,
  successMessage,
  afterSuccess,
  children,
}: AuthFormProps) {
  const t = useTranslations("Auth");
  const [state, formAction] = useActionState(action, {});

  const fieldError = (name: string) => {
    const code = state.fieldErrors?.[name];
    return code && t(`fieldErrors.${code}`);
  };

  return (
    <ActionForm
      state={state}
      formAction={formAction}
      submitLabel={submitLabel}
      error={state.formError && t(`formErrors.${state.formError}`)}
      success={state.success ? successMessage : undefined}
      done={state.success ? afterSuccess : undefined}
    >
      {children?.({ state, fieldError })}
    </ActionForm>
  );
}
