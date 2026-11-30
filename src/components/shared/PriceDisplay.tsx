import { cn, formatMnt } from "@/lib/utils";
import type { Locale } from "@/types";

export interface PriceDisplayProps {
  amountMnt: number;
  locale?: Locale;
  showCode?: boolean;
  className?: string;
}

/**
 * Formats and displays product prices strictly in Mongolian Tugrik (MNT).
 */
export function PriceDisplay({
  amountMnt,
  locale = "mn",
  showCode = false,
  className,
}: PriceDisplayProps) {
  return (
    <span className={cn("tabular-price", className)}>
      {formatMnt(amountMnt, locale, { showCode })}
    </span>
  );
}
