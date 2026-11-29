import { CURRENCY_SYMBOL, DEFAULT_CURRENCY } from "@/constants";
import type { CurrencyCode, Locale } from "@/types";

/**
 * Formats an integer MNT amount for display (e.g., 189000 -> "189,000 ₮").
 * Rejects non-finite or negative inputs to guard against invalid display states.
 */
export function formatMnt(
  amount: number,
  locale: Locale = "mn",
  options?: { showCode?: boolean },
): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError("MNT amount must be a finite non-negative number");
  }

  const rounded = Math.round(amount);
  const formattedNumber = new Intl.NumberFormat(
    locale === "mn" ? "mn-MN" : "en-US",
    {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    },
  ).format(rounded);

  if (options?.showCode) {
    const code: CurrencyCode = DEFAULT_CURRENCY;
    return `${formattedNumber} ${code}`;
  }

  return `${formattedNumber} ${CURRENCY_SYMBOL}`;
}

/**
 * Validates that a monetary value is a safe non-negative integer MNT amount.
 */
export function assertValidMntAmount(amount: number): number {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("MNT amount must be a safe non-negative integer");
  }
  return amount;
}
