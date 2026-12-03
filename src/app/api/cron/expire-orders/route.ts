import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { getServerEnv } from "@/config/env.server";
import { releaseExpiredOrders } from "@/services/order.service";

/**
 * Releases stock held by unpaid orders whose payment window has passed.
 * Vercel Cron calls it daily with "Authorization: Bearer $CRON_SECRET"; checkout
 * activity also releases expired orders as it goes.
 */
export async function GET(request: Request) {
  await connection();
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Not found", { status: 404 });
  }
  const released = await releaseExpiredOrders();
  return Response.json({ released });
}
