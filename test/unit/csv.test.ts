import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/admin/csv";

describe("CSV export cells", () => {
  it("quotes everything and doubles quotes", () => {
    expect(csvCell('Bat "Batka" B.')).toBe('"Bat ""Batka"" B."');
    expect(csvCell(169000)).toBe('"169000"');
    expect(csvCell(null)).toBe('""');
  });

  it("neutralises spreadsheet formulas in text", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe(`"'=HYPERLINK(""http://evil"")"`);
    for (const s of ["+1", "-2", "@SUM(A1)"]) expect(csvCell(s).startsWith(`"'`)).toBe(true);
    expect(csvCell(-5)).toBe('"-5"'); // real numbers stay numbers
  });

  it("starts with a BOM so Excel reads Mongolian text", () => {
    const csv = toCsv(["Нэр"], [["Сүхбаатар"]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Сүхбаатар"\r\n');
  });
});
