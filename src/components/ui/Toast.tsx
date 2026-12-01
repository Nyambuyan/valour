"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores";

/**
 * Valour pill toast: one dark pill, top-centre, with an optional action button
 * (e.g. "View bag"). Only the most recent toast is shown, as in the design.
 */
export function ToastViewport() {
  const latest = useToastStore((state) => state.toasts.at(-1));
  const dismissToast = useToastStore((state) => state.dismissToast);

  useEffect(() => {
    if (!latest) return;
    const timer = window.setTimeout(() => dismissToast(latest.id), latest.durationMs);
    return () => window.clearTimeout(timer);
  }, [latest, dismissToast]);

  return (
    <div aria-live="polite" role="status">
      {latest ? (
        <div
          key={latest.id}
          role={latest.tone === "error" ? "alert" : undefined}
          className={cn(
            "vtoast",
            latest.tone === "error" && "error",
            !latest.action && "no-action",
          )}
        >
          <span>
            {latest.title}
            {latest.description ? ` — ${latest.description}` : null}
          </span>
          {latest.action ? (
            <button
              type="button"
              className="tbtn"
              onClick={() => {
                latest.action?.onClick();
                dismissToast(latest.id);
              }}
            >
              {latest.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
