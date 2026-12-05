"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { SESSION_IDLE_TIMEOUT_SECONDS, SESSION_KEEPALIVE_INTERVAL_MS } from "@/constants";

/**
 * Keeps a signed-in session alive while the person is actually using the page
 * (typing, clicking, scrolling) — not just while it's open — and refreshes the
 * page once 10 idle minutes have passed so it shows them signed out.
 * The server enforces the timeout either way; this only keeps the screen honest.
 */
export function SessionActivity({ signedIn, onSignedOut }: { signedIn: boolean; onSignedOut?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const lastPing = useRef(0);
  const onSignedOutRef = useRef(onSignedOut);
  useEffect(() => {
    onSignedOutRef.current = onSignedOut;
  }, [onSignedOut]);

  useEffect(() => {
    if (!signedIn) return;
    // Page loads and client navigations already extend the session on the server.
    lastPing.current = Date.now();
    let idleTimer = 0;

    const armIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        onSignedOutRef.current?.();
        router.refresh();
      }, SESSION_IDLE_TIMEOUT_SECONDS * 1000 + 2000);
    };

    const onActivity = () => {
      armIdleTimer();
      if (Date.now() - lastPing.current < SESSION_KEEPALIVE_INTERVAL_MS) return;
      lastPing.current = Date.now();
      void fetch("/api/session/ping", { cache: "no-store", credentials: "same-origin" }).catch(() => undefined);
    };

    // Typing, clicking, scrolling, choosing or dropping a file all count as activity.
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "input", "change", "drop"] as const;
    for (const e of events) window.addEventListener(e, onActivity, { passive: true });
    armIdleTimer();
    return () => {
      window.clearTimeout(idleTimer);
      for (const e of events) window.removeEventListener(e, onActivity);
    };
  }, [signedIn, pathname, router]);

  return null;
}
