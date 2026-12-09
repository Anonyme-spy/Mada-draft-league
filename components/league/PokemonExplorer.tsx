"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { TypeChip } from "@/components/league/TypeChip";
import { fr } from "@/lib/i18n/fr";
import { POKEMON_TYPE_STYLES } from "@/lib/pokemon/types";

export interface DraftedPokemonItem {
  pokemon: string;
  spriteId: string;
  dexId?: string;
  cost: number;
  types: string[];
  isMegaCaptain: boolean;
  coachName: string;
  coachSlug: string;
  teamName: string;
  gamesPlayed: number;
  kills: number;
  deaths: number;
  diff: number;
}

export function PokemonExplorer({ items }: { items: DraftedPokemonItem[] }) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const t of item.types) set.add(t);
    }
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedType !== "ALL" && !item.types.includes(selectedType)) {
        return false;
      }
      if (!q) return true;
      return (
        item.pokemon.toLowerCase().includes(q) ||
        item.coachName.toLowerCase().includes(q) ||
        item.teamName.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedType]);

  const mvpTop = useMemo(() => {
    return [...items]
      .sort((a, b) => b.kills - a.kills || b.diff - a.diff || b.cost - a.cost)
      .slice(0, 10);
  }, [items]);

  return (
    <div className="space-y-8">
      {/* MVP Race */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-on-background">
          {fr.pokemon.mvpRaceTitle}
        </h2>
        <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-outline-subtle bg-surface-muted/80 text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
                  <th className="w-10 px-3 py-3 text-center">#</th>
                  <th className="px-3 py-3">Pokémon</th>
                  <th className="px-3 py-3">{fr.pokemon.owner}</th>
                  <th className="px-3 py-3 text-right">K</th>
                  <th className="px-3 py-3 text-right">D</th>
                  <th className="px-3 py-3 text-right">+/-</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-subtle/70">
                {mvpTop.map((item, idx) => (
                  <tr key={`${item.coachSlug}-${item.pokemon}`} className="hover:bg-surface-elevated/40">
                    <td className="px-3 py-2.5 text-center font-mono text-xs font-bold text-primary">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <PokemonSprite
                          spriteId={item.spriteId}
                          name={item.pokemon}
                          dexId={item.dexId}
                          size={36}
                        />
                        <span className="font-display font-semibold text-on-surface">
                          {item.pokemon}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Link href={`/coachs/${item.coachSlug}`} className="text-xs text-on-surface-muted hover:text-primary">
                        {item.coachName}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-bold tabular-nums text-on-surface">
                      {item.kills}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-on-surface-muted">
                      {item.deaths}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-bold tabular-nums text-primary">
                      {item.diff > 0 ? `+${item.diff}` : item.diff}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Filter & Grid */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-bold text-on-background">
            {fr.pokemon.draftedListTitle} ({filtered.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fr.pokemon.searchPlaceholder}
              className="w-full rounded-xl border border-outline-subtle bg-surface-card py-2 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedType("ALL")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              selectedType === "ALL"
                ? "bg-primary text-on-primary"
                : "border border-outline-subtle bg-surface-card text-on-surface-muted hover:text-on-surface"
            }`}
          >
            {fr.pokemon.allTypes}
          </button>
          {availableTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                selectedType === type
                  ? "bg-primary text-on-primary"
                  : "border border-outline-subtle bg-surface-card text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {POKEMON_TYPE_STYLES[type]?.fr ?? type}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Link
              key={`${item.coachSlug}-${item.pokemon}`}
              href={`/coachs/${item.coachSlug}`}
              className="card-interactive flex items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <PokemonSprite
                  spriteId={item.spriteId}
                  name={item.pokemon}
                  dexId={item.dexId}
                  size={48}
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-on-surface">
                    {item.pokemon}
                  </p>
                  <p className="truncate text-xs text-on-surface-muted">{item.coachName}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {item.types.map((t) => (
                      <TypeChip key={t} type={t} />
                    ))}
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-surface-elevated px-2 py-1 font-mono text-xs font-bold text-primary">
                {item.cost} pts
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
