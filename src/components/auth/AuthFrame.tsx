import type { ReactNode } from "react";

/**
 * Two-column auth layout in the Valour editorial style: big serif heading on the
 * left, form column on the right (stacked on mobile).
 */
export function AuthFrame({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <section className="wrap">
      <div className="auth">
        <div className="auth-aside">
          <div className="in">
            <div className="mono eyebrow">{eyebrow}</div>
            <h1 className="serif h2" style={{ marginTop: 22 }}>
              {title}
            </h1>
            {lede ? (
              <p className="body" style={{ marginTop: 22, maxWidth: 420 }}>
                {lede}
              </p>
            ) : null}
          </div>
          <span className="mono muted hide-m">Ulaanbaatar — 47.92° N, 106.92° E</span>
        </div>
        <div className="in" style={{ animationDelay: ".15s" }}>
          {children}
        </div>
      </div>
    </section>
  );
}
