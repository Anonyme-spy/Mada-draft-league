"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { getEffectiveLeagueData } from "@/lib/league/data";
import {
  getPredictionState,
  isValidPick,
} from "@/lib/league/predictions";
import { getKickoff, savePrediction } from "@/lib/predictions/repository";
import type { ActionResult } from "@/lib/actions/types";
import { checkMutationLimit } from "@/lib/security/rate-limit";
import { fr } from "@/lib/i18n/fr";

export async function savePredictionAction(
  matchKey: string,
  pickCoachId: number
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: fr.predictions.errors.loginRequired };
  }
  if (!(await checkMutationLimit(user.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  const data = await getEffectiveLeagueData();
  const match = data.matches.find((m) => m.id === matchKey);
  if (!match) {
    return { ok: false, error: fr.predictions.errors.matchNotFound };
  }

  if (!Number.isInteger(pickCoachId) || !isValidPick(match, pickCoachId)) {
    return { ok: false, error: fr.predictions.errors.invalidPick };
  }

  try {
    const kickoff = await getKickoff(matchKey);
    const state = getPredictionState(match, kickoff, new Date());
    if (state !== "open") {
      return { ok: false, error: fr.predictions.errors.locked };
    }

    await savePrediction(user.id, matchKey, pickCoachId);
    revalidatePath("/pronostics");
    return { ok: true };
  } catch (error) {
    console.error("savePredictionAction error:", error);
    return { ok: false, error: fr.predictions.errors.generic };
  }
}