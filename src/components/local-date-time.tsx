"use client";

import { useFormatter } from "next-intl";
import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * A moment in the person's own time zone. Only their browser knows it, so the
 * server writes the time in UTC and the browser replaces it. The zone is always
 * named, so both are correct.
 */
export function LocalDateTime({ iso }: { iso: string }) {
  const format = useFormatter();
  const timeZone = useSyncExternalStore(
    neverChanges,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );

  return (
    // Browsers can punctuate a date differently from the server. That's harmless.
    <time dateTime={iso} suppressHydrationWarning>
      {format.dateTime(new Date(iso), {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
        timeZone,
      })}
    </time>
  );
}
