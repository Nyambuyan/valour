"use client";

import { Button } from "./Button";

export interface ErrorStateProps {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  description,
  retryLabel = "Retry",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center border border-red-200 bg-red-50/50 px-6 py-10 text-center dark:border-red-900/60 dark:bg-red-950/20"
    >
      <h3 className="text-sm font-medium tracking-[0.08em] text-red-900 uppercase dark:text-red-200">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm text-red-700 dark:text-red-300">
          {description}
        </p>
      ) : null}
      {onRetry ? (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
