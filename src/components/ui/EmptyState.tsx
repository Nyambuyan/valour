import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center border border-dashed border-neutral-300 px-6 py-12 text-center dark:border-neutral-800",
        className,
      )}
    >
      <h3 className="text-sm font-medium tracking-[0.08em] text-neutral-950 uppercase dark:text-neutral-50">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm text-neutral-600 dark:text-neutral-400">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
