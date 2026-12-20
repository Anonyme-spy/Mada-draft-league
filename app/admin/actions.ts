"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { isAdminEmail } from "@/lib/admin/emails";
import { getLeagueData } from "@/lib/league/data";
import { revalidateLeagueData } from "@/lib/league/revalidate";
import { parseAntananarivoDateTime } from "@/lib/time/antananarivo";
import {
  upsertKickoff,
  deleteKickoff,
} from "@/lib/predictions/repository";
import {
  approveCoachLink,
  rejectCoachLink,
  revokeCoachLink,
} from "@/lib/coach-links/repository";
import type { ActionResult } from "@/lib/actions/types";
import { fr } from "@/lib/i18n/fr";

async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (!isAdminEmail(user.email, process.env.ADMIN_EMAILS)) return null;
  return user;
}

export async function saveKickoffAction(
  matchKey: string,
  kickoffLocal: string
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }

  if (!matchKey || !kickoffLocal) {
    return { ok: false, error: fr.admin.errors.invalidDate };
  }

  const data = await getLeagueData();
  const match = data.matches.find((m) => m.id === matchKey);
  if (!match) {
    return { ok: false, error: fr.admin.errors.matchNotFound };
  }
  if (match.status !== "scheduled") {
    return { ok: false, error: fr.admin.errors.onlyScheduled };
  }

  const kickoffAt = parseAntananarivoDateTime(kickoffLocal);
  if (!kickoffAt) {
    return { ok: false, error: fr.admin.errors.invalidDate };
  }

  try {
    await upsertKickoff(matchKey, kickoffAt, admin.email);
    revalidatePath("/admin");
    revalidatePath("/pronostics");
    return { ok: true };
  } catch (error) {
    console.error("saveKickoffAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function clearKickoffAction(
  matchKey: string
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }

  const data = await getLeagueData();
  const match = data.matches.find((m) => m.id === matchKey);
  if (!match) {
    return { ok: false, error: fr.admin.errors.matchNotFound };
  }

  try {
    await deleteKickoff(matchKey);
    revalidatePath("/admin");
    revalidatePath("/pronostics");
    return { ok: true };
  } catch (error) {
    console.error("clearKickoffAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

function mapMutationError(
  error: "not_found" | "invalid_state" | "conflict"
): string {
  if (error === "not_found") return fr.admin.errors.linkNotFound;
  if (error === "conflict") return fr.admin.errors.linkConflict;
  return fr.admin.errors.linkInvalidState;
}

export async function approveCoachLinkAction(
  linkId: number
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return { ok: false, error: fr.admin.errors.linkNotFound };
  }

  try {
    const result = await approveCoachLink(linkId, admin.email);
    if (!result.ok) {
      return { ok: false, error: mapMutationError(result.error) };
    }
    revalidatePath("/admin");
    revalidatePath("/compte");
    return { ok: true };
  } catch (error) {
    console.error("approveCoachLinkAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function rejectCoachLinkAction(
  linkId: number
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return { ok: false, error: fr.admin.errors.linkNotFound };
  }

  try {
    const result = await rejectCoachLink(linkId, admin.email);
    if (!result.ok) {
      return { ok: false, error: mapMutationError(result.error) };
    }
    revalidatePath("/admin");
    revalidatePath("/compte");
    return { ok: true };
  } catch (error) {
    console.error("rejectCoachLinkAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function revokeCoachLinkAction(
  linkId: number
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return { ok: false, error: fr.admin.errors.linkNotFound };
  }

  try {
    const result = await revokeCoachLink(linkId, admin.email);
    if (!result.ok) {
      return { ok: false, error: mapMutationError(result.error) };
    }
    revalidatePath("/admin");
    revalidatePath("/compte");
    return { ok: true };
  } catch (error) {
    console.error("revokeCoachLinkAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function refreshLeagueDataAction(): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }

  try {
    revalidateLeagueData();
    return { ok: true };
  } catch (error) {
    console.error("refreshLeagueDataAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}