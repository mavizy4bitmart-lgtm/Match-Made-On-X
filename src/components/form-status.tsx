import type { ReactNode } from "react";

/**
 * Results for the whole form. Both regions are always on the page, because
 * screen readers only announce text added to a region they already know about.
 */
export function FormStatus({
  error,
  success,
}: {
  error?: ReactNode;
  success?: ReactNode;
}) {
  return (
    <>
      <div role="alert">{error && <p>{error}</p>}</div>
      <div role="status">{success && <p>{success}</p>}</div>
    </>
  );
}
