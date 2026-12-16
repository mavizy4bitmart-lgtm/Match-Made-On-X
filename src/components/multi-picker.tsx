"use client";

import { useRef, useState } from "react";
import { Field, type FieldText } from "./field";

interface MultiPickerProps extends FieldText {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string[];
  text: {
    choose: string;
    add: string;
    chosen: string;
    remove: (name: string) => string;
    added: (name: string) => string;
    removed: (name: string) => string;
  };
}

/** Picks several answers from a list too long to show as checkboxes. */
export function MultiPicker({
  name,
  label,
  hint,
  error,
  options,
  defaultValue = [],
  text,
}: MultiPickerProps) {
  const [chosen, setChosen] = useState(defaultValue);
  const [announcement, setAnnouncement] = useState("");
  const selectRef = useRef<HTMLSelectElement>(null);
  const labelOf = (value: string) =>
    options.find((option) => option.value === value)?.label ?? value;

  function add() {
    const select = selectRef.current;
    if (!select?.value) return;
    const { value } = select;
    setChosen([...chosen, value]);
    setAnnouncement(text.added(labelOf(value)));
    select.value = "";
    select.focus();
  }

  function remove(value: string) {
    setChosen(chosen.filter((other) => other !== value));
    setAnnouncement(text.removed(labelOf(value)));
    // The button that had the keyboard's focus is about to disappear.
    selectRef.current?.focus();
  }

  return (
    <div className="picker">
      {/* Before the list, so a choice not yet added is saved last. */}
      {chosen.map((value) => (
        <input key={value} type="hidden" name={name} value={value} />
      ))}
      <Field label={label} hint={hint} error={error}>
        {(control) => (
          <div className="picker-row">
            {/* It has the field's name too, so a choice still counts if the
                person saves without pressing Add. */}
            <select ref={selectRef} name={name} defaultValue="" {...control}>
              <option value="">{text.choose}</option>
              {options
                .filter((option) => !chosen.includes(option.value))
                .map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
            </select>
            <button
              type="button"
              className="secondary"
              onClick={add}
              aria-label={`${text.add}: ${label}`}
            >
              {text.add}
            </button>
          </div>
        )}
      </Field>
      {chosen.length > 0 && (
        <ul className="chosen" aria-label={text.chosen}>
          {chosen.map((value) => (
            <li key={value}>
              <span>{labelOf(value)}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => remove(value)}
                aria-label={text.remove(labelOf(value))}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
