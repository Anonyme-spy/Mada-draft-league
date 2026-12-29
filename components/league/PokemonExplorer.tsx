"use client";

import Link from "@/components/layout/NavigationLink";
import { useEffect, useMemo, useState } from "react";
import { Crown, ExternalLink, Search, X } from "lucide-react";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { TypeChip } from "@/components/league/TypeChip";
import { fr } from "@/lib/i18n/fr";
import { formatWinRate } from "@/lib/league/pokemon-stats";
import { POKEMON_TYPE_STYLES } from "@/lib/pokemon/types";
import type { BaseStats } from "@/lib/sheet/schemas";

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
  gamesWon?: number;
  kills: number;
  deaths: number;
  diff: number;
  baseStats?: BaseStats;
}

type TierFilter = "ALL" | "S" | "A" | "B" | "C" | "D";

const TIER_OPTIONS: Array<{ id: TierFilter; label: string }> = [
  { id: "ALL", label: "Tous" },
  { id: "S", label: "S (18 pts)" },
  { id: "A", label: "A (14–16 pts)" },
  { id: "B", label: "B (10–13 pts)" },
  { id: "C", label: "C (6–9 pts)" },
  { id: "D", label: "D (< 6 pts)" },
];

function matchesTier(cost: number, tier: TierFilter): boolean {
  switch (tier) {
    case "ALL":
      return true;
    case "S":
      return cost >= 18;
    case "A":
      return cost >= 14 && cost <= 17;
    case "B":
      return cost >= 10 && cost <= 13;
    case "C":
      return cost >= 6 && cost <= 9;
    case "D":
      return cost < 6;
  }
}

const STAT_ROWS: Array<{ key: keyof BaseStats; label: string }> = [
  { key: "hp", label: fr.coaches.baseStats.hp },
  { key: "atk", label: fr.coaches.baseStats.atk },
  { key: "def", label: fr.coaches.baseStats.def },
  { key: "spa", label: fr.coaches.baseStats.spa },
  { key: "spd", label: fr.coaches.baseStats.spd },
  { key: "spe", label: fr.coaches.baseStats.spe },
];

export function PokemonExplorer({ items }: { items: DraftedPokemonItem[] }) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedTier, setSelectedTier] = useState<TierFilter>("ALL");
  const [selectedPokemon, setSelectedPokemon] =
    useState<DraftedPokemonItem | null>(null);

  useEffect(() => {
    if (!selectedPokemon) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedPokemon(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedPokemon]);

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
      if (!matchesTier(item.cost, selectedTier)) {
        return false;
      }
      if (!q) return true;
      return (
        item.pokemon.toLowerCase().includes(q) ||
        item.coachName.toLowerCase().includes(q) ||
        item.teamName.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedType, selectedTier]);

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
                  <tr
                    key={`${item.coachSlug}-${item.pokemon}`}
                    onClick={() => setSelectedPokemon(item)}
                    className="cursor-pointer hover:bg-surface-elevated/40"
                  >
                    <td className="px-3 py-2.5 text-center font-mono text-xs font-bold text-primary">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPokemon(item);
                        }}
                        aria-label={`Voir la fiche de ${item.pokemon}`}
                        className="flex items-center gap-2.5 rounded-lg text-left"
                      >
                        <PokemonSprite
                          spriteId={item.spriteId}
                          name={item.pokemon}
                          dexId={item.dexId}
                          size={36}
                        />
                        <span className="font-display font-semibold text-on-surface">
                          {item.pokemon}
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/coachs/${item.coachSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs text-on-surface-muted hover:text-primary"
                      >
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
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={fr.pokemon.searchPlaceholder}
              placeholder={fr.pokemon.searchPlaceholder}
              className="w-full rounded-xl border border-outline-subtle bg-surface-card py-2 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary"
            />
          </div>
        </div>

        {/* Palier filter */}
        <div
          role="group"
          aria-label="Filtrer par palier"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
            Palier :
          </span>
          {TIER_OPTIONS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => setSelectedTier(tier.id)}
              aria-pressed={selectedTier === tier.id}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                selectedTier === tier.id
                  ? "bg-primary text-on-primary"
                  : "border border-outline-subtle bg-surface-card text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {tier.label}
            </button>
          ))}
        </div>

        {/* Type filter */}
        <div role="group" aria-label="Filtrer par type" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedType("ALL")}
            aria-pressed={selectedType === "ALL"}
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
              aria-pressed={selectedType === type}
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

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-outline-subtle bg-surface-card p-6 text-center text-sm text-on-surface-muted">
            Aucun Pokémon ne correspond aux filtres sélectionnés.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <button
                key={`${item.coachSlug}-${item.pokemon}`}
                type="button"
                onClick={() => setSelectedPokemon(item)}
                className="card-interactive flex w-full items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-3.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <PokemonSprite
                    spriteId={item.spriteId}
                    name={item.pokemon}
                    dexId={item.dexId}
                    size={48}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-on-surface">
                        {item.pokemon}
                      </p>
                      {item.isMegaCaptain && (
                        <Crown
                          className="h-3.5 w-3.5 shrink-0 text-primary"
                          aria-label={fr.coaches.megaCaptain}
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-on-surface-muted">
                      {item.coachName}
                    </p>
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
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Fiche détaillée */}
      {selectedPokemon && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pokemon-detail-title"
          onClick={() => setSelectedPokemon(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-outline bg-surface-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-outline-subtle pb-3">
              <div className="flex items-center gap-3">
                <PokemonSprite
                  spriteId={selectedPokemon.spriteId}
                  name={selectedPokemon.pokemon}
                  dexId={selectedPokemon.dexId}
                  size={64}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3
                      id="pokemon-detail-title"
                      className="font-display text-lg font-bold text-on-background"
                    >
                      {selectedPokemon.pokemon}
                    </h3>
                    {selectedPokemon.isMegaCaptain && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">
                        <Crown className="h-3 w-3" aria-hidden="true" />
                        Méga Capitaine
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {selectedPokemon.types.map((t) => (
                      <TypeChip key={t} type={t} />
                    ))}
                    <span className="rounded-md bg-surface-elevated px-2 py-0.5 font-mono text-xs font-bold text-primary">
                      {selectedPokemon.cost} pts
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => setSelectedPokemon(null)}
                aria-label="Fermer la fiche détaillée"
                className="rounded-lg border border-outline-subtle bg-surface-elevated p-1.5 text-on-surface-muted hover:text-on-surface"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-on-surface-muted">{fr.pokemon.owner} :</span>
              <Link
                href={`/coachs/${selectedPokemon.coachSlug}`}
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                <span>
                  {selectedPokemon.teamName} ({selectedPokemon.coachName})
                </span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            {/* Match Stats */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: fr.coaches.statsSummary.gp, val: selectedPokemon.gamesPlayed },
                {
                  label: fr.coaches.statsSummary.gw,
                  val: selectedPokemon.gamesWon ?? "—",
                },
                {
                  label: fr.coaches.statsSummary.winRate,
                  val: formatWinRate(
                    selectedPokemon.gamesWon,
                    selectedPokemon.gamesPlayed
                  ),
                },
                { label: fr.coaches.statsSummary.k, val: selectedPokemon.kills },
                { label: fr.coaches.statsSummary.d, val: selectedPokemon.deaths },
                {
                  label: fr.coaches.statsSummary.diff,
                  val:
                    selectedPokemon.diff > 0
                      ? `+${selectedPokemon.diff}`
                      : selectedPokemon.diff,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-outline-subtle bg-surface-muted px-2.5 py-2 text-center"
                >
                  <p className="text-[10px] font-semibold uppercase text-on-surface-muted">
                    {stat.label}
                  </p>
                  <p className="font-mono text-sm font-bold tabular-nums text-on-surface">
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Base Stats */}
            <div className="space-y-2 border-t border-outline-subtle pt-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-on-surface-muted">
                  Statistiques de base
                </h4>
                {selectedPokemon.baseStats && (
                  <span className="font-mono text-xs font-bold tabular-nums text-primary">
                    Total{" "}
                    {selectedPokemon.baseStats.hp +
                      selectedPokemon.baseStats.atk +
                      selectedPokemon.baseStats.def +
                      selectedPokemon.baseStats.spa +
                      selectedPokemon.baseStats.spd +
                      selectedPokemon.baseStats.spe}
                  </span>
                )}
              </div>

              {selectedPokemon.baseStats ? (
                <div className="space-y-1.5">
                  {STAT_ROWS.map(({ key, label }) => {
                    const val = selectedPokemon.baseStats![key];
                    const width = Math.max(4, Math.min(100, Math.round((val / 200) * 100)));
                    return (
                      <div key={key} className="grid grid-cols-[52px_1fr_36px] items-center gap-2 text-xs">
                        <span className="font-medium text-on-surface-muted">
                          {label}
                        </span>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-elevated">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                        <span className="text-right font-mono font-bold tabular-nums text-on-surface">
                          {val}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-on-surface-muted">
                  Statistiques de base indisponibles pour ce Pokémon.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
