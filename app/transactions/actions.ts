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

      const data = await getLeagueData();
      const exists = data.coaches.some((c) => c.id === input.otherCoachId);
      if (!exists) {
        return { ok: false, error: "Coach partenaire introuvable." };
      }
      otherCoachId = input.otherCoachId;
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
