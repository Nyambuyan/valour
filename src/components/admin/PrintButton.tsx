"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn sm" onClick={() => window.print()}>
      <span>Print</span>
    </button>
  );
}
