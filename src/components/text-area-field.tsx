import type { ComponentProps } from "react";
import { Field, type FieldText } from "./field";

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "id"> &
  FieldText & { name: string };

export function TextAreaField({
  label,
  hint,
  error,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => <textarea rows={6} {...textarea} {...control} />}
    </Field>
  );
}
