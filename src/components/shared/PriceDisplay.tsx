import { cn, formatMnt } from "@/lib/utils";

export interface PriceDisplayProps {
  amountMnt: number;
  showCode?: boolean;
  className?: string;
}

/**
 * Formats and displays product prices strictly in Mongolian Tugrik (MNT).
 */
export function PriceDisplay({
  amountMnt,
  showCode = false,
  className,
}: PriceDisplayProps) {
  return (
    <span className={cn("tabular-price", className)}>
      {formatMnt(amountMnt, { showCode })}
    </span>
  );
}
