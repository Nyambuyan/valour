import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
  containerClassName?: string;
}

export function Input({
  label,
  hint,
  error,
  leftAddon,
  rightAddon,
  id,
  required,
  disabled,
  className,
  containerClassName,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-secondary)] uppercase"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-[var(--status-danger)]">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      <div
        className={cn(
          "ease-editorial flex h-11 items-center border bg-[var(--bg-canvas)] transition-colors duration-200 focus-within:border-[var(--border-strong)]",
          error
            ? "border-[var(--status-danger)]"
            : "border-[var(--border-hairline)]",
          disabled ? "cursor-not-allowed bg-[var(--bg-muted)] opacity-60" : undefined,
        )}
      >
        {leftAddon ? (
          <span className="flex h-full items-center border-r border-[var(--border-hairline)] px-3 font-mono text-xs text-[var(--text-muted)]">
            {leftAddon}
          </span>
        ) : null}

        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-full w-full bg-transparent px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />

        {rightAddon ? (
          <span className="flex h-full items-center border-l border-[var(--border-hairline)] px-3 font-mono text-xs text-[var(--text-muted)]">
            {rightAddon}
          </span>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-[var(--status-danger)]"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
