import type { ComponentProps } from "react";
import { Field, type FieldText } from "./field";

type FormFieldProps = Omit<ComponentProps<"input">, "id"> &
  FieldText & { name: string };

/** An input whose label, hint, and error are all announced by screen readers. */
export function FormField({ label, hint, error, ...input }: FormFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => <input {...input} {...control} />}
    </Field>
  );
}
