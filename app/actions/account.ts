"use server";

import { revalidatePath } from "next/cache";
import { getLinkedDiscordAccountId, getSessionUser } from "@/lib/auth/session";
import { getLeagueData } from "@/lib/league/data";
import { updateProfile } from "@/lib/profiles/repository";
import {
  approveCoachLink,
  createCoachLinkRequest,
} from "@/lib/coach-links/repository";
import type { ActionResult } from "@/lib/actions/types";
import { fr } from "@/lib/i18n/fr";

export type ProfileActionInput = {
  displayName: string;
  bio: string;
  favoritePokemon?: string;
  favoriteCoachId?: number | null;
  showdownUsername?: string;
  notifyPredictions?: boolean;
  notifyTransactions?: boolean;
};

function parseFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseFormCheckbox(formData: FormData, key: string): boolean {
  const values = formData.getAll(key);
  return values.some((value) => value === "true" || value === "on");
}

function parseFormOptionalCoachId(
  formData: FormData
): number | null | "invalid" {
  const raw = formData.get("favoriteCoachId");
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed <= 0) return "invalid";
  return parsed;
}

export async function updateProfileAction(
  input: ProfileActionInput | FormData
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: fr.account.errors.unauthorized };
  }

  const isFormData = input instanceof FormData;

  const displayName = (
    isFormData
      ? parseFormString(input, "displayName")
      : typeof input?.displayName === "string"
        ? input.displayName
        : ""
  ).trim();
  if (displayName.length < 1) {
    return { ok: false, error: fr.account.errors.displayNameRequired };
  }
  if (displayName.length > 40) {
    return { ok: false, error: fr.account.errors.displayNameTooLong };
  }

  const rawBio = (
    isFormData
      ? parseFormString(input, "bio")
      : typeof input?.bio === "string"
        ? input.bio
        : ""
  ).trim();
  if (rawBio.length > 200) {
    return { ok: false, error: fr.account.errors.bioTooLong };
  }
  const bio = rawBio === "" ? null : rawBio;

  const rawFavoritePokemon = (
    isFormData
      ? parseFormString(input, "favoritePokemon")
      : typeof input?.favoritePokemon === "string"
        ? input.favoritePokemon
        : ""
  ).trim();
  if (rawFavoritePokemon.length > 60) {
    return {
      ok: false,
      error: fr.account.errors.favoritePokemonTooLong,
    };
  }
  const favoritePokemon =
    rawFavoritePokemon === "" ? null : rawFavoritePokemon;

  const rawShowdownUsername = (
    isFormData
      ? parseFormString(input, "showdownUsername")
      : typeof input?.showdownUsername === "string"
        ? input.showdownUsername
        : ""
  ).trim();
  if (rawShowdownUsername.length > 40) {
    return {
      ok: false,
      error: fr.account.errors.showdownUsernameTooLong,
    };
  }
  const showdownUsername =
    rawShowdownUsername === "" ? null : rawShowdownUsername;

  const notifyPredictions = isFormData
    ? parseFormCheckbox(input, "notifyPredictions")
    : typeof input?.notifyPredictions === "boolean"
      ? input.notifyPredictions
      : true;
  const notifyTransactions = isFormData
    ? parseFormCheckbox(input, "notifyTransactions")
    : typeof input?.notifyTransactions === "boolean"
      ? input.notifyTransactions
      : true;

  const rawFavoriteCoachId = isFormData
    ? parseFormOptionalCoachId(input)
    : input?.favoriteCoachId;
  if (rawFavoriteCoachId === "invalid") {
    return {
      ok: false,
      error: fr.account.errors.favoriteCoachInvalid,
    };
  }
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
      favoriteCoachId,
      showdownUsername,
      notifyPredictions,
      notifyTransactions
    );
    revalidatePath("/compte");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("updateProfileAction error:", error);
    return { ok: false, error: fr.account.errors.generic };
  }
}

export type CoachLinkRequestActionResult =
  | { ok: true; autoApproved: boolean }
  | { ok: false; error: string };

export async function requestCoachLinkAction(
  coachId: number
): Promise<CoachLinkRequestActionResult> {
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

    let autoApproved = false;
    if (coach.discordId && coach.discordId === discordAccountId && result.link?.id) {
      const approval = await approveCoachLink(
        result.link.id,
        "discord-auto-verify"
      );
      if (approval.ok) {
        autoApproved = true;
      } else {
        console.error(
          "requestCoachLinkAction auto-approval failed:",
          approval.error
        );
      }
    }

    revalidatePath("/compte");
    revalidatePath("/admin");
    return { ok: true, autoApproved };
  } catch (error) {
    console.error("requestCoachLinkAction error:", error);
    return { ok: false, error: fr.account.errors.generic };
  }
}