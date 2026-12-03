/**
 * Promote an existing account to ADMIN, and optionally lock the seeded demo
 * accounts so their (shared) passwords stop working.
 *
 *   npm run admin:promote -- you@example.com
 *   npm run admin:promote -- you@example.com --lock-demo
 *
 * Targets DATABASE_URL (set it inline to point at a hosted database). The
 * account must already exist: register it on the site first.
 */
import { PrismaClient } from "@prisma/client";
import { SEED_USERS } from "../data/catalog";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
  const lockDemo = args.includes("--lock-demo");
  if (!email) throw new Error("Usage: npm run admin:promote -- you@example.com [--lock-demo]");

  const host = new URL(process.env.DATABASE_URL ?? "postgresql://unknown").host;
  console.log(`Database: ${host}`);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No account for ${email}. Register it on the site first, then run this again.`);

  await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN", isBlocked: false } });
  console.log(`✔ ${email} is now an ADMIN`);

  if (lockDemo) {
    const demoEmails = SEED_USERS.map((u) => u.email).filter((e) => e !== email);
    // Clearing the hash disables password sign-in; sessionsValidAfter ends any
    // existing sessions; demoting removes admin rights. Reviews are kept.
    const result = await prisma.user.updateMany({
      where: { email: { in: demoEmails } },
      data: { passwordHash: null, role: "CUSTOMER", sessionsValidAfter: new Date() },
    });
    console.log(`✔ Locked ${result.count} demo account(s): ${demoEmails.join(", ")}`);
  }
}

main()
  .catch((error) => {
    console.error(`✖ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
