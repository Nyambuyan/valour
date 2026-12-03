"use client";

import { useState, type InputHTMLAttributes } from "react";
import { AUTH_COPY } from "@/config";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

/**
 * Password field with an eye button to show or hide what was typed. Only the
 * display changes — the password is still sent and stored the same (hashed) way.
 */
export function PasswordInput({ className = "fin", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { t } = useStorefront();
  const [visible, setVisible] = useState(false);
  return (
    <span className="pw">
      <input {...props} className={className} type={visible ? "text" : "password"} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button
        type="button"
        className="pw-eye"
        onClick={() => setVisible((v) => !v)}
        aria-label={t(visible ? AUTH_COPY.hidePassword : AUTH_COPY.showPassword)}
        aria-pressed={visible}
        aria-controls={props.id}
      >
        {visible ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.4 10.4 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3.1 3.9M6.2 6.6C3.9 8.2 2.5 12 2.5 12S6 19 12 19c1.7 0 3.2-.5 4.5-1.2" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        )}
      </button>
    </span>
  );
}
