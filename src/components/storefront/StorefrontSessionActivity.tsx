"use client";

import { SessionActivity } from "@/components/auth/SessionActivity";
import { AUTH_COPY } from "@/config";
import { toast } from "@/stores";
import { useStorefront } from "./StorefrontProvider";

/** Idle sign-out for shoppers, with a note so it isn't a surprise. */
export function StorefrontSessionActivity() {
  const { viewer, t } = useStorefront();
  return <SessionActivity signedIn={Boolean(viewer)} onSignedOut={() => toast.info(t(AUTH_COPY.signedOutIdle))} />;
}
