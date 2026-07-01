import { prisma } from "./client";

const USER_EMAIL = process.env.SEED_EMAIL ?? "manager@maverick.fc";

export async function getOrCreateUser() {
  return prisma.user.upsert({
    where: { email: USER_EMAIL },
    create: { email: USER_EMAIL },
    update: {},
  });
}

/** The active save = most recent career (single-user game, GDD Section 8). */
export async function getActiveCareer() {
  return prisma.career.findFirst({
    orderBy: { createdAt: "desc" },
    include: { userClub: true },
  });
}

export async function getCareerOrNull() {
  try {
    return await getActiveCareer();
  } catch {
    return null;
  }
}
