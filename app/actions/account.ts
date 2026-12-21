"use server";

import { revalidatePath } from "next/cache";
import { getLinkedDiscordAccountId, getSessionUser } from "@/lib/auth/session";
import { getLeagueData } from "@/lib/league/data";
import { updateProfile } from "@/lib/profiles/repository";
import { createCoachLinkRequest } from "@/lib/coach-links/repository";
import type { ActionResult } from "@/lib/actions/types";
import { fr } from "@/lib/i18n/fr";

export async function updateProfileAction(input: {
  displayName: string;
  bio: string;
  favoritePokemon?: string;
  favoriteCoachId?: number | null;
}): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: fr.account.errors.unauthorized };
  }

  const displayName =
    typeof input?.displayName === "string" ? input.displayName.trim() : "";
  if (displayName.length < 1) {
    return { ok: false, error: fr.account.errors.displayNameRequired };
  }
  if (displayName.length > 40) {
    return { ok: false, error: fr.account.errors.displayNameTooLong };
  }

  const rawBio = typeof input?.bio === "string" ? input.bio.trim() : "";
  if (rawBio.length > 200) {
    return { ok: false, error: fr.account.errors.bioTooLong };
  }
  const bio = rawBio === "" ? null : rawBio;

  const rawFavoritePokemon =
    typeof input?.favoritePokemon === "string"
      ? input.favoritePokemon.trim()
      : "";
  if (rawFavoritePokemon.length > 60) {
    return {
      ok: false,
      error: fr.account.errors.favoritePokemonTooLong,
    };
  }
  const favoritePokemon =
    rawFavoritePokemon === "" ? null : rawFavoritePokemon;

  const rawFavoriteCoachId = input?.favoriteCoachId;
  let favoriteCoachId: number | null = null;

  try {
    if (rawFavoriteCoachId !== null && rawFavoriteCoachId !== undefined) {
      if (
        !Number.isInteger(rawFavoriteCoachId) ||
        rawFavoriteCoachId <= 0
      ) {
        return {
          ok: false,
          error: fr.account.errors.favoriteCoachInvalid,
        };
      }
      const data = await getLeagueData();
      if (!data.coaches.some((coach) => coach.id === rawFavoriteCoachId)) {
        return {
          ok: false,
          error: fr.account.errors.favoriteCoachInvalid,
        };
      }
      favoriteCoachId = rawFavoriteCoachId;
    }

    await updateProfile(
      user.id,
      displayName,
      bio,
      favoritePokemon,
      favoriteCoachId
    );
    revalidatePath("/compte");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("updateProfileAction error:", error);
    return { ok: false, error: fr.account.errors.generic };
  }
}

export async function requestCoachLinkAction(
  coachId: number
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: fr.account.errors.unauthorized };
  }

  if (!Number.isInteger(coachId) || coachId <= 0) {
    return { ok: false, error: fr.account.errors.coachSelect };
  }

  const discordAccountId = await getLinkedDiscordAccountId();
  if (!discordAccountId) {
    return { ok: false, error: fr.account.errors.discordRequired };
  }

  const data = await getLeagueData();
  const coach = data.coaches.find((c) => c.id === coachId);
  if (!coach) {
    return { ok: false, error: fr.account.errors.coachNotFound };
  }

  try {
    const result = await createCoachLinkRequest({
      userId: user.id,
      coachId,
      discordAccountId,
    });

    if (!result.ok) {
      return {
        ok: false,
        error:
          result.error === "already_requested"
            ? fr.account.errors.alreadyRequested
            : fr.account.errors.coachAlreadyLinked,
      };
    }

    revalidatePath("/compte");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("requestCoachLinkAction error:", error);
    return { ok: false, error: fr.account.errors.generic };
  }
}