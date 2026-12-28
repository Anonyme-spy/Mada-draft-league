import type { Metadata } from "next";
import {
  PokemonExplorer,
  type DraftedPokemonItem,
} from "@/components/league/PokemonExplorer";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.pokemon.title,
  description: fr.pokemon.subtitle,
};

export default async function PokemonPage() {
  const data = await getLeagueData();
  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const statMap = new Map(
    data.pokemonStats.map((s) => [`${s.coachId}:${s.pokemon.toLowerCase()}`, s])
  );

  const items: DraftedPokemonItem[] = [];
  for (const coach of data.coaches) {
    const roster = data.rosters[String(coach.id)] ?? [];
    for (const pick of roster) {
      const stat = statMap.get(`${coach.id}:${pick.pokemon.displayName.toLowerCase()}`);
      items.push({
        pokemon: pick.pokemon.displayName,
        spriteId: pick.pokemon.spriteId,
        dexId: pick.pokemon.dexId,
        cost: pick.cost,
        types: pick.pokemon.types,
        isMegaCaptain: pick.isMegaCaptain,
        coachName: coach.name,
        coachSlug: coach.slug,
        teamName: coachMap.get(coach.id)?.teamName ?? coach.name,
        gamesPlayed: stat?.gamesPlayed ?? 0,
        gamesWon: stat?.gamesWon,
        kills: stat?.kills ?? 0,
        deaths: stat?.deaths ?? 0,
        diff: stat?.diff ?? 0,
        baseStats: pick.pokemon.baseStats,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.pokemon.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.pokemon.subtitle}</p>
      </div>

      <PokemonExplorer items={items} />
    </div>
  );
}
