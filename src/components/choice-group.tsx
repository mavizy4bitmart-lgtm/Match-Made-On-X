import { useId } from "react";
import { describe, type FieldText } from "./field";

interface ChoiceGroupProps extends FieldText {
  /** Radio buttons allow one answer, checkboxes several. */
  type: "radio" | "checkbox";
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string | string[];
  required?: boolean;
}

/** A short list of choices, all visible, read out together with their question. */
export function ChoiceGroup({
  type,
  name,
  label,
  hint,
  error,
  options,
  defaultValue = [],
  required,
}: ChoiceGroupProps) {
  const { describedBy, messages } = describe(useId(), hint, error);

  return (
    <fieldset
      role={type === "radio" ? "radiogroup" : "group"}
      aria-describedby={describedBy}
      aria-required={type === "radio" ? required : undefined}
      aria-invalid={type === "radio" && error ? true : undefined}
      // Checkbox groups can't have aria-invalid. The form uses this to find
      // the first problem, and tabIndex to move the keyboard there.
      data-invalid={error ? true : undefined}
      tabIndex={-1}
    >
      <legend>{label}</legend>
      {messages}
      {options.map((option) => (
        <label key={option.value} className="choice">
          <input
            type={type}
            name={name}
            value={option.value}
            defaultChecked={
              Array.isArray(defaultValue)
                ? defaultValue.includes(option.value)
                : defaultValue === option.value
            }
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
