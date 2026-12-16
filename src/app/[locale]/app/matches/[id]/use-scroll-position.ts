import { useEffect, useLayoutEffect, useRef } from "react";
import type { ShownMessage } from "@/lib/messaging/conversation";

const NEAR_BOTTOM_PIXELS = 150;

/**
 * Opens at the latest message, then follows new ones only if the person is
 * already near the bottom or sent them. Older messages don't move what is on
 * the screen.
 */
export function useScrollPosition(messages: ShownMessage[]): void {
  const before = useRef<{ first?: number; last?: number; height: number }>(
    undefined,
  );

  useLayoutEffect(() => {
    const page = document.documentElement;
    const height = page.scrollHeight;
    const newest = messages.at(-1);
    const old = before.current;
    before.current = {
      first: messages[0]?.number,
      last: newest?.number,
      height,
    };
    if (!old) return;

    if (newest?.number !== old.last) {
      const gap = old.height - (window.scrollY + window.innerHeight);
      if (newest?.isMine || gap < NEAR_BOTTOM_PIXELS) {
        window.scrollTo(0, height);
      }
    } else if (messages[0]?.number !== old.first) {
      window.scrollBy(0, height - old.height);
    }
  }, [messages]);

  // After Next.js has moved to the top of the new page, which it does first.
  useEffect(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
  }, []);
}
