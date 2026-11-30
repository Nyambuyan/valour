"use client";

import { useEffect } from "react";
import { useToastStore } from "@/stores";
import { cn } from "@/lib/utils";
import type { ToastItem, ToastTone } from "@/types";

const TONE_INDICATOR_STYLES: Record<ToastTone, string> = {
  success: "bg-emerald-600 dark:bg-emerald-400",
  error: "bg-red-600 dark:bg-red-400",
  warning: "bg-amber-600 dark:bg-amber-400",
  info: "bg-[var(--text-primary)]",
};

interface SingleToastProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

function SingleToast({ item, onDismiss }: SingleToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, item.durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [item.id, item.durationMs, onDismiss]);

  return (
    <div
      role={item.tone === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-[var(--text-primary)] shadow-lg"
    >
      <span
        aria-hidden="true"
        className={cn("mt-1 h-2 w-2 shrink-0", TONE_INDICATOR_STYLES[item.tone])}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-medium tracking-[0.06em] uppercase">
          {item.title}
        </p>
        {item.description ? (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {item.description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 cursor-pointer p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M2 2L10 10M10 2L2 10"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </svg>
      </button>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-[60] flex flex-col items-end gap-2.5 sm:right-6 sm:bottom-6 sm:left-auto"
    >
      {toasts.map((item) => (
        <SingleToast key={item.id} item={item} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
