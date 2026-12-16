import { type ReactNode, useId } from "react";

export interface FieldText {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

interface ControlProps {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

/** Links a control to its label, hint, and error, so screen readers announce them all. */
export function Field({
  label,
  hint,
  error,
  children,
}: FieldText & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const { describedBy, messages } = describe(id, hint, error);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {messages}
    </div>
  );
}

/** The hint and error under a control, and the IDs that link them to it. */
export function describe(id: string, hint?: ReactNode, error?: string) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return {
    describedBy:
      [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined,
    messages: (
      <>
        {hint && (
          <p id={hintId} className="hint">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="error">
            {error}
          </p>
        )}
      </>
    ),
  };
}
