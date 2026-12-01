"use client";

import { ABOUT_COPY } from "@/config";
import { useStorefront } from "../StorefrontProvider";

const PILLARS = [
  { title: ABOUT_COPY.p1Title, body: ABOUT_COPY.p1Body },
  { title: ABOUT_COPY.p2Title, body: ABOUT_COPY.p2Body },
  { title: ABOUT_COPY.p3Title, body: ABOUT_COPY.p3Body },
];

/** (04) About the store, with the three service pillars. */
export function AboutSection() {
  const { t } = useStorefront();

  return (
    <section id="about" className="sec" style={{ borderTop: "1px solid rgba(14,14,14,.08)" }}>
      <div className="wrap">
        <div className="two">
          <div className="rv">
            <div className="mono eyebrow">{t(ABOUT_COPY.eyebrow)}</div>
            <h2 className="serif h2 sm">
              {t(ABOUT_COPY.title)} <em style={{ color: "var(--text-faint)" }}>{t(ABOUT_COPY.titleEm)}</em>
            </h2>
          </div>
          <div className="rv" style={{ alignSelf: "end" }}>
            <p className="body" style={{ maxWidth: 480, fontSize: 16, color: "#3e3e3b" }}>
              {t(ABOUT_COPY.body1)}
            </p>
            <p className="body" style={{ maxWidth: 480, fontSize: 16, color: "#3e3e3b", marginTop: 18 }}>
              {t(ABOUT_COPY.body2)}
            </p>
          </div>
        </div>
        <div className="rv">
          <div className="pillars">
            {PILLARS.map((p, i) => (
              <div className="pl" key={p.title.en}>
                <span className="mono muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="cap">{t(p.title)}</h3>
                <p>{t(p.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
