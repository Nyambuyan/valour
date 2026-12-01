import { Fragment } from "react";

/** Oversized "Gorpcore · Old Money · Street" band between the drop and the wardrobes. */
export function TypeMarquee() {
  return (
    <div
      aria-hidden="true"
      style={{
        overflow: "hidden",
        padding: "30px 0",
        borderTop: "1px solid rgba(14,14,14,.08)",
        borderBottom: "1px solid rgba(14,14,14,.08)",
      }}
    >
      <div className="mq2">
        {[0, 1].map((n) => (
          <Fragment key={n}>
            <span className="bw">Gorpcore</span>
            <span className="bd" />
            <span className="bs">Old Money</span>
            <span className="bd" />
            <span className="bo">Street</span>
            <span className="bd" />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
