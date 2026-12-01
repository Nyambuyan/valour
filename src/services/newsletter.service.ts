import "server-only";
import { getPrismaClient } from "@/db";
import type { NewsletterSignupInput } from "@/schemas/newsletter.schema";

/**
 * Adds (or re-activates) a drop-list subscriber. Idempotent per email so repeat
 * signups never reveal whether an address was already on the list.
 */
export async function subscribeToDropList(
  input: NewsletterSignupInput,
  source = "home-drop-list",
): Promise<void> {
  const prisma = getPrismaClient();
  const locale = input.locale === "en" ? "EN" : "MN";
  const now = new Date();

  await prisma.newsletterSubscriber.upsert({
    where: { email: input.email },
    create: { email: input.email, locale, source, consentAt: now },
    update: { locale, consentAt: now, unsubscribedAt: null },
  });
}
