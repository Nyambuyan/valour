import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { SelectOption } from "@/types";

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly SelectOption[];
  label?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export function Select({
  options,
  label,
  placeholder,
  hint,
  error,
  id,
  required,
  disabled,
  className,
  containerClassName,
  value,
  defaultValue,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy =
    [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label ? (
        <label
          htmlFor={selectId}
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

      <div className="relative">
        <select
          id={selectId}
          required={required}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "ease-editorial h-11 w-full cursor-pointer appearance-none border bg-[var(--bg-canvas)] pr-10 pl-3.5 text-sm text-[var(--text-primary)] transition-colors duration-200 focus:border-[var(--border-strong)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--bg-muted)] disabled:opacity-60",
            error
              ? "border-[var(--status-danger)]"
              : "border-[var(--border-hairline)]",
            className,
          )}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[var(--text-muted)]"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M2.5 4.5L6 8L9.5 4.5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="square"
            />
          </svg>
        </span>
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
