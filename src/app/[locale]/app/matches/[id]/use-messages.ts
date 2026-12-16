import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import { useRefreshUnread } from "@/components/unread";
import { usePolling } from "@/components/use-polling";
import type {
  LoadedMessages,
  ShownMessage,
} from "@/lib/messaging/conversation";
import { markRead } from "./actions";

const CHECK_SECONDS = 4;

/** The messages on the page, kept up to date while it is open and visible. */
export function useMessages({
  matchId,
  firstMessages,
  hasOlderMessages,
  onClosed,
}: {
  matchId: string;
  firstMessages: ShownMessage[];
  hasOlderMessages: boolean;
  onClosed: () => void;
}) {
  const locale = useLocale();
  const refreshUnread = useRefreshUnread();
  const [messages, setMessages] = useState(firstMessages);
  const [hasOlder, setHasOlder] = useState(hasOlderMessages);
  /** The latest one to arrive from the other person while the page was open. */
  const [newest, setNewest] = useState<ShownMessage>();
  const [problem, setProblem] = useState<"offline" | "olderFailed">();
  const lastNumber = useRef(firstMessages.at(-1)?.number ?? 0);
  const readUpTo = useRef(0);

  /** Null when the conversation isn't open to this person any more. */
  async function load(
    direction: "after" | "before",
    number: number,
  ): Promise<LoadedMessages | null> {
    const response = await fetch(
      `/api/matches/${matchId}/messages?${direction}=${number}`,
      { cache: "no-store" },
    );
    if (response.status === 404) {
      onClosed();
      return null;
    }
    if (response.status === 401) {
      // The page itself knows where to send them, such as to the login.
      window.location.reload();
      return null;
    }
    if (!response.ok) throw new Error("Couldn't load messages");
    return response.json();
  }

  async function checkForNew(): Promise<void> {
    let hasMore = true;
    while (hasMore) {
      const loaded = await load("after", lastNumber.current);
      if (!loaded) return;
      addNew(loaded.messages);
      hasMore = loaded.hasMore;
    }
  }

  function addNew(loaded: ShownMessage[]): void {
    // Two checks can overlap, such as the regular one and the one after sending.
    const fresh = loaded.filter(({ number }) => number > lastNumber.current);
    if (fresh.length === 0) return;
    lastNumber.current = fresh[fresh.length - 1].number;
    setMessages((shown) => [...shown, ...fresh]);
    const received = fresh.findLast(({ isMine }) => !isMine);
    if (received) setNewest(received);
  }

  // This only runs while the tab is visible, so what it marks has been shown.
  async function checkAndMarkRead(): Promise<void> {
    try {
      await checkForNew();
      const last = lastNumber.current;
      if (last > readUpTo.current) {
        await markRead(locale, matchId, last);
        readUpTo.current = last;
        refreshUnread();
      }
      setProblem(undefined);
    } catch (error) {
      setProblem("offline");
      throw error;
    }
  }
  usePolling(checkAndMarkRead, CHECK_SECONDS);

  /** Says whether the start of the conversation is now on the page. */
  async function showOlder(): Promise<boolean> {
    try {
      const oldest = messages[0].number;
      const loaded = await load("before", oldest);
      if (!loaded) return false;
      setMessages((shown) =>
        // A double click asks for the same page twice.
        shown[0].number === oldest ? [...loaded.messages, ...shown] : shown,
      );
      setHasOlder(loaded.hasMore);
      setProblem(undefined);
      return !loaded.hasMore;
    } catch {
      setProblem("olderFailed");
      return false;
    }
  }

  return {
    messages,
    hasOlder,
    newest,
    problem,
    showOlder,
    // The message is already saved. If this fails, the next regular check shows it.
    checkForNew: () => checkForNew().catch(() => setProblem("offline")),
  };
}
