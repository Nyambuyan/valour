"use client";

import { useState, useTransition } from "react";
import { joinDropList } from "@/app/(shop)/actions";
import { DROPLIST_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { formatDropMoment } from "../product-labels";
import { useStorefront } from "../StorefrontProvider";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** (05) The drop list: oversized serif email field + consent checkbox. */
export function DropListSignup() {
  const { t, locale, catalog } = useStorefront();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const fail = (message: string) => {
    setError(message);
    setShake((n) => n + 1);
  };

  const submit = () => {
    if (pending) return;
    // Quick client checks for instant feedback; the server action re-validates.
    if (!EMAIL_PATTERN.test(email.trim())) return fail(t(DROPLIST_COPY.invalidEmail));
    if (!consent) return fail(t(DROPLIST_COPY.needConsent));

    startTransition(async () => {
      const result = await joinDropList({ email, consent, locale });
      if (result.ok) {
        setDone(true);
        return;
      }
      fail(
        t(
          result.error === "invalid_email"
            ? DROPLIST_COPY.invalidEmail
            : result.error === "consent_required"
              ? DROPLIST_COPY.needConsent
              : DROPLIST_COPY.serverError,
        ),
      );
    });
  };

  return (
    <section id="list" className="sec" style={{ paddingTop: 40 }}>
      <div className="wrap">
        <div className="mono eyebrow">{t(DROPLIST_COPY.eyebrow)}</div>
        {done ? (
          <div className="in" style={{ marginTop: 26 }}>
            <p className="serif nldone">{t(DROPLIST_COPY.doneTitle)}</p>
            {catalog.nextDrop ? (
              <p className="mono muted" style={{ margin: "16px 0 0" }}>
                {t(DROPLIST_COPY.doneBody)} {formatDropMoment(catalog.nextDrop.releaseAt)}.
              </p>
            ) : null}
          </div>
        ) : (
          <form
            className={cn(shake > 0 && (shake % 2 ? "shA" : "shB"))}
            style={{ marginTop: 26 }}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label className="sr" htmlFor="nl-email">
              {t(DROPLIST_COPY.emailLabel)}
            </label>
            <div className="nlrow">
              <input
                id="nl-email"
                className="nlin"
                type="email"
                autoComplete="email"
                placeholder={t(DROPLIST_COPY.placeholder)}
                value={email}
                aria-invalid={error === t(DROPLIST_COPY.invalidEmail) || undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
              />
              <button className="btn" type="submit" disabled={pending}>
                <span>{t(pending ? DROPLIST_COPY.submitting : DROPLIST_COPY.submit)}</span>
                <svg width="15" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true">
                  <path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div className="nlfoot">
              <label className="chk">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={() => {
                    setConsent((c) => !c);
                    setError(null);
                  }}
                />
                <span className="box" />
                <span>{t(DROPLIST_COPY.consent)}</span>
              </label>
              {error ? (
                <span className="mono err" role="alert">
                  {error}
                </span>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
