import { Fragment } from "react";
import { ANNOUNCEMENTS } from "@/config";
import type { Locale } from "@/types";

/**
 * Scrolling store-news strip above the header. The list is rendered twice so the
 * marquee loops seamlessly; the second copy is hidden from assistive tech.
 */
export function AnnouncementBar({ locale }: { locale: Locale }) {
  const items = ANNOUNCEMENTS.map((item) => item[locale]);

  return (
    <div className="ann">
      <div className="mq mono" aria-label="Store news">
        {[false, true].map((duplicate) => (
          <Fragment key={String(duplicate)}>
            {items.map((text) => (
              <Fragment key={text}>
                <span aria-hidden={duplicate || undefined}>{text}</span>
                <i />
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
