import type { ComponentProps } from "react";
import { Field, type FieldText } from "./field";

type SelectFieldProps = Omit<ComponentProps<"select">, "id" | "children"> &
  FieldText & {
    name: string;
    options: { value: string; label: string }[];
    /** The text of the empty choice, which comes first. */
    emptyLabel: string;
  };

export function SelectField({
  label,
  hint,
  error,
  options,
  emptyLabel,
  ...select
}: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <select {...select} {...control}>
          <option value="">{emptyLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
