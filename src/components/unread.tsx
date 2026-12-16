"use client";

import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from "react";
import { usePathname } from "@/i18n/navigation";
import type { UnreadCounts } from "@/lib/messaging/unread";
import { usePolling } from "./use-polling";

const CHECK_SECONDS = 30;

const UnreadContext = createContext<{
  counts: UnreadCounts;
  refresh: () => void;
}>({ counts: {}, refresh: () => {} });

/** One live count for the whole page, so the navigation and the matches always agree. */
export function UnreadProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<UnreadCounts>({});
  const latestCheck = useRef(0);

  async function check(): Promise<void> {
    const thisCheck = ++latestCheck.current;
    const response = await fetch("/api/unread", { cache: "no-store" });
    // 401: not logged in, or not allowed into matching yet. Nothing to count.
    if (!response.ok && response.status !== 401) {
      throw new Error("Couldn't load the unread counts");
    }
    const loaded: UnreadCounts | null = await response.json();
    // Checks can overlap, and an older one may answer last.
    if (thisCheck === latestCheck.current) setCounts(loaded ?? {});
  }
  // Also at once on every new page.
  usePolling(check, CHECK_SECONDS, usePathname());

  const refresh = () => {
    // If this fails, the old counts stay until the next regular check.
    check().catch(() => {});
  };

  return <UnreadContext value={{ counts, refresh }}>{children}</UnreadContext>;
}

/** Call after marking messages as read, to show the new counts at once. */
export const useRefreshUnread = () => useContext(UnreadContext).refresh;

/** How many unread messages there are in one match, or in all of them. Empty when none. */
export function UnreadBadge({ matchId }: { matchId?: string }) {
  const t = useTranslations("Messaging");
  const { counts } = useContext(UnreadContext);
  const count =
    matchId === undefined
      ? Object.values(counts).reduce((sum, n) => sum + n, 0)
      : (counts[matchId] ?? 0);

  return count > 0 && <span className="badge">{t("unread", { count })}</span>;
}
