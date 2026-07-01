"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { getActiveCareer, getOrCreateUser } from "@/lib/db/queries";
import { SESSION_COOKIE, expectedToken } from "@/lib/auth/session";
import { createNewCareer } from "@/lib/data/newCareer";
import { advanceWeek } from "@/lib/sim/week";
import { FORMATIONS } from "@/lib/sim/strength";
import type { LineupSlot, PositionGroup } from "@/types";

// --- Auth -------------------------------------------------------------

export async function loginAction(formData: FormData) {
  const passcode = String(formData.get("passcode") ?? "");
  if (!process.env.PASSCODE || passcode !== process.env.PASSCODE) {
    redirect("/login?error=1");
  }
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, await expectedToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 90, // 90 days
    path: "/",
  });
  redirect("/");
}

// --- Career -----------------------------------------------------------

export async function newCareerAction() {
  const user = await getOrCreateUser();
  await createNewCareer(prisma, user.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function advanceWeekAction() {
  const career = await getActiveCareer();
  if (!career) redirect("/");

  const result = await advanceWeek(prisma, career);
  revalidatePath("/", "layout");

  if (result.error) {
    redirect(`/?error=${encodeURIComponent(result.error)}`);
  }
  if (result.userFixtureId) {
    redirect(`/match/${result.userFixtureId}`);
  }
  redirect("/");
}

// --- Tactics & training (GDD 6.3, 6.7) ---------------------------------

export async function setTacticsAction(formData: FormData) {
  const career = await getActiveCareer();
  if (!career) redirect("/");

  const formation = String(formData.get("formation") ?? "4-4-2");
  const mentality = String(formData.get("mentality") ?? "Balanced");
  const instructions = {
    tempo: String(formData.get("tempo") ?? "Standard"),
    pressing: String(formData.get("pressing") ?? "Standard"),
    width: String(formData.get("width") ?? "Standard"),
  };

  const slots = FORMATIONS[formation] ?? FORMATIONS["4-4-2"];
  const lineup: LineupSlot[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    const playerId = String(formData.get(`slot${i}`) ?? "");
    if (playerId && !seen.has(playerId)) {
      seen.add(playerId);
      lineup.push({ slot: i, pos: slots[i] as PositionGroup, playerId });
    }
  }

  await prisma.career.update({
    where: { id: career.id },
    data: {
      formation,
      mentality,
      instructions,
      // Only persist a complete, duplicate-free XI; otherwise auto-pick runs.
      lineup: lineup.length === 11 ? (lineup as unknown as object) : undefined,
    },
  });
  revalidatePath("/tactics");
  redirect(lineup.length === 11 ? "/tactics?saved=1" : "/tactics?saved=partial");
}

export async function setTrainingAction(formData: FormData) {
  const career = await getActiveCareer();
  if (!career) redirect("/");
  const focus = String(formData.get("focus") ?? "Fitness");
  await prisma.career.update({
    where: { id: career.id },
    data: { trainingFocus: focus },
  });
  revalidatePath("/training");
  redirect("/training?saved=1");
}

// --- Free agents (GDD 6.1a pre-season squad build) ----------------------

export async function signFreeAgentAction(formData: FormData) {
  const playerId = String(formData.get("playerId") ?? "");
  const career = await getActiveCareer();
  if (!career?.userClubId) redirect("/");

  const [player, club, squadCount] = await Promise.all([
    prisma.player.findUnique({ where: { id: playerId } }),
    prisma.club.findUnique({
      where: { id: career.userClubId },
      include: { players: { select: { contractWage: true } } },
    }),
    prisma.player.count({ where: { clubId: career.userClubId } }),
  ]);

  if (!player || player.clubId !== null || !club) {
    redirect("/free-agents?error=unavailable");
  }
  if (squadCount >= 25) {
    redirect("/free-agents?error=squadfull"); // 25-player cap, GDD 6.1
  }
  const currentWages = club.players.reduce(
    (s: number, p: { contractWage: number | null }) => s + (p.contractWage ?? 0),
    0,
  );
  const demand = player.contractWage ?? 100;
  if (currentWages + demand > club.wageBudget) {
    redirect("/free-agents?error=wagebudget");
  }

  const expiry = new Date("2028-06-30T00:00:00Z"); // 2-year deal
  await prisma.player.update({
    where: { id: player.id },
    data: {
      clubId: club.id,
      contractWage: demand,
      contractExpiry: expiry,
      contractHappiness: 60,
      morale: 65,
    },
  });
  await prisma.inboxEntry.create({
    data: {
      careerId: career.id,
      type: "transfer",
      title: `${player.name} signs for Maverick FC`,
      body: `${player.name} (${player.position}) joins on a free transfer at ${demand} GBP/week until June 2028.`,
      linkTo: `/squad/${player.id}`,
    },
  });
  revalidatePath("/", "layout");
  redirect("/free-agents?signed=1");
}
