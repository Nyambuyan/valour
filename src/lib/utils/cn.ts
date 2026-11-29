export type ClassValue = string | number | boolean | null | undefined;

/**
 * Joins conditional Tailwind class names cleanly without external runtime overhead.
 */
export function cn(...inputs: ClassValue[]): string {
  return inputs
    .filter((value): value is string | number => {
      if (typeof value === "number") {
        return !Number.isNaN(value);
      }
      return typeof value === "string" && value.trim().length > 0;
    })
    .map((value) => String(value).trim())
    .join(" ");
}
