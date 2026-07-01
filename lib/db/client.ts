import { PrismaClient } from "@prisma/client";

// Standard Next.js pattern: reuse one Prisma client across hot reloads in dev
// to avoid connection exhaustion (REPO_CHECKLIST.md Section 4).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
