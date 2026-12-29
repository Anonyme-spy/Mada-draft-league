"use server";

import { revalidatePath } from "next/cache";
import {
  getSessionUser,
  isAdminSessionUser,
  type SessionUser,
} from "@/lib/auth/session";
import { getEffectiveLeagueData, getLeagueData } from "@/lib/league/data";
import { refreshLeagueData } from "@/lib/league/revalidate";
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
import { reviewTransactionProposal } from "@/lib/league/transactions-repo";
import { upsertMatchResultOverride } from "@/lib/league/match-overrides";
import {
  upsertDraftState,
  type DraftStatus,
} from "@/lib/league/draft-state";
import {
  createAnnouncement,
  deleteAnnouncement,
  type AnnouncementCategory,
} from "@/lib/league/announcements";
import type { ActionResult } from "@/lib/actions/types";
import { checkMutationLimit } from "@/lib/security/rate-limit";
import { fr } from "@/lib/i18n/fr";

async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || !isAdminSessionUser(user)) return null;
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  if (!matchKey || !kickoffLocal) {
    return { ok: false, error: fr.admin.errors.invalidDate };
  }

  const data = await getEffectiveLeagueData();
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
    revalidatePath("/");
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  const data = await getLeagueData();
  const match = data.matches.find((m) => m.id === matchKey);
  if (!match) {
    return { ok: false, error: fr.admin.errors.matchNotFound };
  }

  try {
    await deleteKickoff(matchKey);
    revalidatePath("/");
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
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
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  try {
    await refreshLeagueData();
    return { ok: true };
  } catch (error) {
    console.error("refreshLeagueDataAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function reviewTransactionAction(
  id: number,
  status: "approved" | "rejected"
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }
  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    (status !== "approved" && status !== "rejected")
  ) {
    return { ok: false, error: fr.admin.errors.transactionNotFound };
  }

  try {
    const updated = await reviewTransactionProposal({
      id,
      status,
      reviewedBy: admin.email,
    });
    if (!updated) {
      return { ok: false, error: fr.admin.errors.transactionNotFound };
    }
    revalidatePath("/admin");
    revalidatePath("/transactions");
    return { ok: true };
  } catch (error) {
    console.error("reviewTransactionAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

function normalizeReplayUrl(raw?: string | null): string | null | "invalid" {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "invalid";
    }
    return url.toString();
  } catch {
    return "invalid";
  }
}

export async function publishMatchResultAction(input: {
  matchKey: string;
  scoreA: number;
  scoreB: number;
  diffA: number;
  replayUrl?: string | null;
}): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  const matchKey = typeof input?.matchKey === "string" ? input.matchKey.trim() : "";
  if (!matchKey) {
    return { ok: false, error: fr.admin.errors.matchNotFound };
  }
  if (
    !Number.isInteger(input?.scoreA) ||
    input.scoreA < 0 ||
    !Number.isInteger(input?.scoreB) ||
    input.scoreB < 0
  ) {
    return { ok: false, error: fr.admin.errors.invalidScore };
  }
  if (!Number.isInteger(input?.diffA)) {
    return { ok: false, error: fr.admin.errors.invalidDiff };
  }

  const replayUrl = normalizeReplayUrl(input?.replayUrl);
  if (replayUrl === "invalid") {
    return { ok: false, error: fr.admin.errors.invalidReplayUrl };
  }

  try {
    const data = await getLeagueData();
    if (!data.matches.some((m) => m.id === matchKey)) {
      return { ok: false, error: fr.admin.errors.matchNotFound };
    }

    await upsertMatchResultOverride({
      matchKey,
      scoreA: input.scoreA,
      scoreB: input.scoreB,
      diffA: input.diffA,
      replayUrl,
      updatedBy: admin.email,
    });
    revalidatePath("/");
    revalidatePath("/matchs");
    revalidatePath("/classement");
    revalidatePath("/coachs");
    revalidatePath("/coachs/[slug]", "page");
    revalidatePath("/pronostics");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("publishMatchResultAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

const VALID_DRAFT_STATUSES = new Set<DraftStatus>([
  "upcoming",
  "live",
  "paused",
  "completed",
]);

export async function updateDraftStateAction(input: {
  status: DraftStatus;
  currentRound: number;
  currentPick: number;
  currentCoachId: number | null;
}): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  if (
    !VALID_DRAFT_STATUSES.has(input?.status) ||
    !Number.isInteger(input?.currentRound) ||
    input.currentRound < 1 ||
    !Number.isInteger(input?.currentPick) ||
    input.currentPick < 1
  ) {
    return { ok: false, error: fr.admin.errors.invalidDraftState };
  }

  const currentCoachId = input?.currentCoachId ?? null;
  if (
    currentCoachId !== null &&
    (!Number.isInteger(currentCoachId) || currentCoachId <= 0)
  ) {
    return { ok: false, error: fr.admin.errors.coachNotFound };
  }

  try {
    if (currentCoachId !== null) {
      const data = await getLeagueData();
      if (!data.coaches.some((c) => c.id === currentCoachId)) {
        return { ok: false, error: fr.admin.errors.coachNotFound };
      }
    }

    await upsertDraftState({
      status: input.status,
      currentRound: input.currentRound,
      currentPick: input.currentPick,
      currentCoachId,
      updatedBy: admin.email,
    });
    revalidatePath("/draft");
    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("updateDraftStateAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

const VALID_ANNOUNCEMENT_CATEGORIES = new Set<AnnouncementCategory>([
  "info",
  "urgent",
  "draft",
  "match",
]);

export async function createAnnouncementAction(input: {
  title: string;
  body: string;
  category: AnnouncementCategory;
}): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title) {
    return { ok: false, error: fr.admin.errors.announcementTitleRequired };
  }
  if (title.length > 120) {
    return { ok: false, error: fr.admin.errors.announcementTitleTooLong };
  }

  const body = typeof input?.body === "string" ? input.body.trim() : "";
  if (!body) {
    return { ok: false, error: fr.admin.errors.announcementBodyRequired };
  }
  if (body.length > 1000) {
    return { ok: false, error: fr.admin.errors.announcementBodyTooLong };
  }

  if (!VALID_ANNOUNCEMENT_CATEGORIES.has(input?.category)) {
    return { ok: false, error: fr.admin.errors.announcementCategoryInvalid };
  }

  try {
    await createAnnouncement({
      title,
      body,
      category: input.category,
      createdBy: admin.email,
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("createAnnouncementAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}

export async function deleteAnnouncementAction(
  id: number
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) {
    return { ok: false, error: fr.admin.errors.accessDenied };
  }
  if (!(await checkMutationLimit(admin.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: fr.admin.errors.announcementNotFound };
  }

  try {
    const deleted = await deleteAnnouncement(id);
    if (!deleted) {
      return { ok: false, error: fr.admin.errors.announcementNotFound };
    }
    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("deleteAnnouncementAction error:", error);
    return { ok: false, error: fr.admin.errors.generic };
  }
}