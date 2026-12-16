"use client";

import { useLocale } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { FormStatus } from "./form-status";
import { SubmitButton } from "./submit-button";

interface ActionFormProps {
  /** The action's latest result. A new one moves the keyboard to the first problem. */
  state: object;
  formAction: (form: FormData) => void;
  submitLabel: string;
  error?: string;
  success?: string;
  /** Replaces the fields and button when given. */
  done?: ReactNode;
  children?: ReactNode;
}

/** What every form shares: its language, results, and keyboard focus. */
export function ActionForm({
  state,
  formAction,
  submitLabel,
  error,
  success,
  done,
  children,
}: ActionFormProps) {
  const locale = useLocale();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')
      ?.focus();
  }, [state]);

  return (
    // noValidate: the browser's own messages would ignore the app's language.
    <form ref={formRef} action={formAction} noValidate>
      <FormStatus error={error} success={success} />
      {done !== undefined ? (
        done
      ) : (
        <>
          <input type="hidden" name="locale" value={locale} />
          {children}
          <SubmitButton>{submitLabel}</SubmitButton>
        </>
      )}
    </form>
  );
}
