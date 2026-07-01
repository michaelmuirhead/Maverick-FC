// Seed script (SEED_PLAN.md). Idempotency guard: refuses to run if any
// career already exists, unless invoked with --fresh (which wipes everything).
//
//   npm run db:seed            -> only seeds an empty database
//   npm run db:seed -- --fresh -> wipe and reseed (DESTROYS SAVE PROGRESS)

import { PrismaClient } from "@prisma/client";
import { createNewCareer } from "../lib/data/newCareer";

const prisma = new PrismaClient();

async function main() {
  const fresh = process.argv.includes("--fresh");
  const existing = await prisma.career.count();

  if (existing > 0 && !fresh) {
    console.error(
      `Refusing to seed: ${existing} career(s) already exist. ` +
        "Re-run with --fresh to wipe and reseed (this destroys save progress).",
    );
    process.exit(1);
  }

  if (fresh) {
    console.log("Wiping existing data...");
    await prisma.inboxEntry.deleteMany();
    await prisma.financeEntry.deleteMany();
    await prisma.contractNegotiation.deleteMany();
    await prisma.transferOffer.deleteMany();
    await prisma.injuryRecord.deleteMany();
    await prisma.fixture.deleteMany();
    await prisma.career.updateMany({ data: { userClubId: null } });
    await prisma.player.deleteMany();
    await prisma.career.deleteMany();
    await prisma.club.deleteMany();
    await prisma.tier.deleteMany();
    await prisma.user.deleteMany();
  }

  const email = process.env.SEED_EMAIL ?? "manager@maverick.fc";
  const user = await prisma.user.upsert({
    where: { email },
    create: { email },
    update: {},
  });

  console.log("Creating new career (two-tier slice)...");
  const careerId = await createNewCareer(prisma, user.id);
  console.log(`Done. Career ${careerId} created for ${email}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
