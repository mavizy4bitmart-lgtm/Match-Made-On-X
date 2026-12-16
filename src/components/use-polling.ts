"use client";

import { useEffect, useEffectEvent } from "react";

const LONGEST_WAIT_SECONDS = 60;

/**
 * Runs `check` now and then again after every pause, only while the tab is
 * visible. A failed check (one that throws) doubles the pause until one works.
 * A new `restartKey` runs it again at once.
 */
export function usePolling(
  check: () => Promise<void>,
  pauseSeconds: number,
  restartKey?: string,
) {
  const runCheck = useEffectEvent(check);

  useEffect(() => {
    let timer: number | undefined;
    let isRunning = false;
    let isStopped = false;
    let failures = 0;

    async function run() {
      window.clearTimeout(timer);
      if (isStopped || isRunning || document.hidden) return;
      isRunning = true;
      try {
        await runCheck();
        failures = 0;
      } catch {
        // Usually a lost connection. `check` tells the person if they need to know.
        failures++;
      }
      isRunning = false;
      if (isStopped) return;
      const pause = Math.min(
        pauseSeconds * 2 ** failures,
        Math.max(pauseSeconds, LONGEST_WAIT_SECONDS),
      );
      timer = window.setTimeout(run, pause * 1000);
    }

    void run();
    document.addEventListener("visibilitychange", run);
    window.addEventListener("online", run);
    return () => {
      isStopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("online", run);
    };
  }, [pauseSeconds, restartKey]);
}
