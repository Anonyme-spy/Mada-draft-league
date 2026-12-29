"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { listCoachLinksForUser } from "@/lib/coach-links/repository";
import { getLeagueData } from "@/lib/league/data";
import {
  createTransactionProposal,
  type TransactionProposalType,
} from "@/lib/league/transactions-repo";
import type { ActionResult } from "@/lib/actions/types";
import { fr } from "@/lib/i18n/fr";
import { checkMutationLimit } from "@/lib/security/rate-limit";

export type ProposeTransactionInput = {
  type: TransactionProposalType;
  pokemonOut: string;
  pokemonIn: string;
  otherCoachId?: number | null;
  notes?: string | null;
};

export async function proposeTransactionAction(
  input: ProposeTransactionInput
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      error: "Vous devez être connecté pour proposer une transaction.",
    };
  }
  if (!(await checkMutationLimit(user.id))) {
    return { ok: false, error: fr.errors.rateLimited };
  }

  if (input.type !== "free_agency" && input.type !== "trade") {
    return { ok: false, error: "Type de transaction invalide." };
  }

  const pokemonOut = input.pokemonOut.trim();
  const pokemonIn = input.pokemonIn.trim();
  if (!pokemonOut || !pokemonIn) {
    return {
      ok: false,
      error: "Veuillez renseigner le Pokémon sortant et le Pokémon entrant.",
    };
  }
  if (pokemonOut.length > 80 || pokemonIn.length > 80) {
    return {
      ok: false,
      error: "Le nom d'un Pokémon ne peut pas dépasser 80 caractères.",
    };
  }
  if (pokemonOut.toLowerCase() === pokemonIn.toLowerCase()) {
    return {
      ok: false,
      error: "Le Pokémon sortant et le Pokémon entrant doivent être différents.",
    };
  }

  try {
    const links = await listCoachLinksForUser(user.id);
    const approved = links.find((l) => l.status === "approved");
    if (!approved) {
      return {
        ok: false,
        error:
          "Votre compte doit être lié à un coach approuvé pour proposer une transaction.",
      };
    }

    const data = await getLeagueData();
    const coach = data.coaches.find((c) => c.id === approved.coachId);
    if (!coach) {
      return { ok: false, error: "Coach introuvable." };
    }

    const coachRoster = data.rosters?.[String(approved.coachId)] ?? [];
    const outPick = coachRoster.find(
      (p) => p.pokemon.displayName.toLowerCase() === pokemonOut.toLowerCase()
    );
    if (!outPick) {
      return {
        ok: false,
        error: `${pokemonOut} ne figure pas dans votre effectif actuel.`,
      };
    }
    const outCost = outPick.cost;

    let otherCoachId: number | null = null;
    if (input.type === "trade") {
      if (
        typeof input.otherCoachId !== "number" ||
        !Number.isInteger(input.otherCoachId) ||
        input.otherCoachId <= 0 ||
        input.otherCoachId === approved.coachId
      ) {
        return {
          ok: false,
          error: "Veuillez sélectionner un autre coach valide pour l'échange.",
        };
      }

      const exists = data.coaches.some((c) => c.id === input.otherCoachId);
      if (!exists) {
        return { ok: false, error: "Coach partenaire introuvable." };
      }
      otherCoachId = input.otherCoachId;

      const partnerRoster = data.rosters?.[String(otherCoachId)] ?? [];
      const inPick = partnerRoster.find(
        (p) => p.pokemon.displayName.toLowerCase() === pokemonIn.toLowerCase()
      );
      if (!inPick) {
        return {
          ok: false,
          error: `${pokemonIn} ne figure pas dans l'effectif du coach partenaire.`,
        };
      }
    } else {
      // Free Agency checks
      if (coach.faRemaining === undefined || coach.faRemaining <= 0) {
        return {
          ok: false,
          error: "Vous n'avez plus de mouvements de Free Agency disponibles.",
        };
      }

      const poolEntry = (data.draftPool ?? []).find(
        (e) => e.pokemon.toLowerCase() === pokemonIn.toLowerCase()
      );
      if (!poolEntry) {
        return {
          ok: false,
          error: `${pokemonIn} n'est pas dans le pool officiel de la Saison 3.`,
        };
      }
      if (poolEntry.cost === 99) {
        return {
          ok: false,
          error: `${pokemonIn} est banni (coût 99) et ne peut pas être recruté.`,
        };
      }

      const allDrafted = Object.values(data.rosters ?? {})
        .flat()
        .some(
          (p) =>
            p.pokemon.displayName.toLowerCase() === pokemonIn.toLowerCase()
        );
      if (allDrafted) {
        return {
          ok: false,
          error: `${pokemonIn} appartient déjà à un coach de la ligue.`,
        };
      }

      const currentCost = coachRoster.reduce((sum, p) => sum + p.cost, 0);
      const projectedCost = currentCost - outCost + poolEntry.cost;
      if (!data.league) {
        return {
          ok: false,
          error: "Les données de la ligue sont indisponibles.",
        };
      }
      if (projectedCost > data.league.pointsBudget) {
        return {
          ok: false,
          error: `Budget dépassé (${projectedCost} / ${data.league.pointsBudget} pts).`,
        };
      }
    }

    const notes = input.notes?.trim()
      ? input.notes.trim().slice(0, 300)
      : null;

    await createTransactionProposal({
      userId: user.id,
      coachId: approved.coachId,
      type: input.type,
      pokemonOut,
      pokemonIn,
      otherCoachId,
      notes,
    });

    revalidatePath("/transactions");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("proposeTransactionAction error:", error);
    return {
      ok: false,
      error: "Une erreur est survenue lors de l'envoi. Réessayez.",
    };
  }
}
