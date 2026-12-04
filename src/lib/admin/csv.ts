/**
 * CSV for spreadsheets (Excel, Google Sheets).
 * - Every cell is quoted; quotes are doubled.
 * - Cells starting with = + - @ (or tab / CR) get a leading ' so a customer's
 *   name or address can't run as a formula when the file is opened.
 * - Starts with a UTF-8 byte-order mark so Excel shows Mongolian text correctly.
 */
export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
