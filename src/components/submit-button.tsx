"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

export function SubmitButton(props: Omit<ComponentProps<"button">, "type">) {
  const { pending } = useFormStatus();

  return (
    <button {...props} type="submit" disabled={pending || props.disabled} />
  );
}
