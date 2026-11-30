"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";

export type DrawerSide = "left" | "right";
export type DrawerSize = "sm" | "md" | "lg";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  side?: DrawerSide;
  size?: DrawerSize;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

const DRAWER_SIZE_STYLES: Record<DrawerSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-xl",
};

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  side = "right",
  size = "md",
  closeLabel = "Close",
  footer,
  children,
  className,
}: DrawerProps) {
  const mounted = useMounted();
  const titleId = useId();
  const subtitleId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <aside
        className={cn(
          "relative z-10 flex h-full w-full flex-col bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xl",
          side === "right"
            ? "ml-auto border-l border-[var(--border-hairline)]"
            : "mr-auto border-r border-[var(--border-hairline)]",
          DRAWER_SIZE_STYLES[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div className="space-y-1">
            <h2
              id={titleId}
              className="font-mono text-xs font-medium tracking-[0.18em] text-[var(--text-primary)] uppercase"
            >
              {title}
            </h2>
            {subtitle ? (
              <p id={subtitleId} className="text-xs text-[var(--text-muted)]">
                {subtitle}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="ease-editorial flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-transparent text-[var(--text-muted)] transition-colors hover:border-[var(--border-hairline)] hover:text-[var(--text-primary)]"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>

        {footer ? (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-5">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}
