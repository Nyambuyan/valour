import { connection } from "next/server";

/**
 * "Still here" ping from an active page. It does nothing itself: as a GET it
 * passes through proxy.ts, which pushes the sign-in expiry 10 minutes forward.
 */
export async function GET() {
  await connection(); // per request, never prerendered or cached
  return new Response("ok", { status: 200, headers: { "Cache-Control": "no-store" } });
}
