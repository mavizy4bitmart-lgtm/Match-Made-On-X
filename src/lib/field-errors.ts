import type { z } from "zod";

/** The first problem with each field, as one of `codes`. Forms translate the codes. */
export function firstFieldErrors<Code extends string>(
  error: z.ZodError,
  codes: readonly Code[],
  fallback: Code,
): Partial<Record<string, Code>> {
  const errors: Partial<Record<string, Code>> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= codes.find((code) => code === issue.message) ?? fallback;
  }
  return errors;
}
