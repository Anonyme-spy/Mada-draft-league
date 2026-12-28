import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { notFound } from "next/navigation";
import { ArrowLeft, Crown } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { MatchCard } from "@/components/league/MatchCard";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { TypeChip } from "@/components/league/TypeChip";
import { fr } from "@/lib/i18n/fr";
import { getEffectiveLeagueData, getLeagueData } from "@/lib/league/data";
import { orientMatchForCoach } from "@/lib/league/match-orientation";
import { formatWinRate } from "@/lib/league/pokemon-stats";

export async function generateStaticParams() {
  const data = await getLeagueData();
  return data.coaches.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getEffectiveLeagueData();
  const coach = data.coaches.find((c) => c.slug === slug);
  if (!coach) return { title: "Coach" };
  return {
    title: `${coach.teamName} (${coach.name})`,
    description: `Effectif, calendrier et statistiques de ${coach.teamName} (${coach.name}) dans la MDG Draft League Saison 3.`,
  };
}

export default async function CoachProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getEffectiveLeagueData();
  const coach = data.coaches.find((c) => c.slug === slug);
  if (!coach) notFound();

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const standings = data.weeklyStandings[String(data.currentWeek)] ?? [];
  const standing = standings.find((s) => s.coachId === coach.id);
  const roster = data.rosters[String(coach.id)] ?? [];
  const dropped = data.droppedByCoach[String(coach.id)] ?? [];
  const coachMatches = data.matches.filter(
    (m) => m.coachAId === coach.id || m.coachBId === coach.id
  );
  const coachTransactions = data.transactions.filter(
    (tx) => tx.coachId === coach.id || tx.otherCoachId === coach.id
  );
  const statsByPoke = new Map(
    data.pokemonStats
      .filter((s) => s.coachId === coach.id)
      .map((s) => [s.pokemon.toLowerCase(), s])
  );
  const totalCost = roster.reduce((acc, p) => acc + p.cost, 0);

  return (
    <div className="space-y-8">
      <Link
        href="/coachs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-muted hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{fr.coaches.title}</span>
      </Link>

      {/* Profile Header */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <CoachAvatar id={coach.id} name={coach.name} logoUrl={coach.logoUrl} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
                  {coach.teamName}
                </h1>
                {standing && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 font-mono text-xs font-bold text-on-primary">
                    #{standing.rank}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-on-surface-muted">
                Coach : <span className="font-semibold text-on-surface">{coach.name}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:gap-3">
            <div className="rounded-xl border border-outline-subtle bg-surface-muted px-3.5 py-2 text-center">
              <p className="text-[11px] uppercase text-on-surface-muted">{fr.standings.columns.record}</p>
              <p className="font-mono text-base font-bold tabular-nums text-on-surface">
                {standing ? `${standing.wins}-${standing.losses}` : "0-0"}
              </p>
            </div>
            <div className="rounded-xl border border-outline-subtle bg-surface-muted px-3.5 py-2 text-center">
              <p className="text-[11px] uppercase text-on-surface-muted">{fr.standings.columns.diff}</p>
              <p className="font-mono text-base font-bold tabular-nums text-primary">
                {standing ? (standing.diff > 0 ? `+${standing.diff}` : standing.diff) : "0"}
              </p>
            </div>
            <div className="rounded-xl border border-outline-subtle bg-surface-muted px-3.5 py-2 text-center">
              <p className="text-[11px] uppercase text-on-surface-muted">{fr.draft.totalCost}</p>
              <p className="font-mono text-base font-bold tabular-nums text-on-surface">
                {totalCost}/{data.league.pointsBudget}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Roster */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-on-background">
            {fr.coaches.rosterTitle(roster.length)}
          </h2>
          <span className="rounded-full border border-outline-subtle bg-surface-card px-3 py-1 text-xs font-semibold text-on-surface-muted">
            {fr.coaches.faRemaining(
              coach.faRemaining ?? data.league.freeAgencyLimit,
              data.league.freeAgencyLimit
            )}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {roster.map((pick) => {
            const stat = statsByPoke.get(pick.pokemon.displayName.toLowerCase());
            const gamesPlayed = stat?.gamesPlayed ?? 0;
            const gamesWon = stat?.gamesWon;
            const kills = stat?.kills ?? 0;
            const deaths = stat?.deaths ?? 0;
            return (
              <div
                key={pick.pokemon.displayName}
                className={`rounded-2xl border p-4 ${
                  pick.isMegaCaptain
                    ? "border-primary/50 bg-surface-card"
                    : "border-outline-subtle bg-surface-card"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PokemonSprite
                      spriteId={pick.pokemon.spriteId}
                      name={pick.pokemon.displayName}
                      dexId={pick.pokemon.dexId}
                      size={56}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-display text-base font-bold text-on-surface">
                          {pick.pokemon.displayName}
                        </h3>
                        {pick.isMegaCaptain && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">
                            <Crown className="h-3 w-3" />
                            M
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {pick.pokemon.types.map((t) => (
                          <TypeChip key={t} type={t} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-lg bg-surface-elevated px-2 py-1 font-mono text-xs font-bold text-primary">
                    {fr.coaches.costLabel(pick.cost)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-outline-subtle/70 pt-2.5 text-xs text-on-surface-muted">
                  <span className="font-mono tabular-nums">
                    {`${gamesPlayed} ${fr.coaches.statsSummary.gp} • ${gamesWon ?? "—"} ${fr.coaches.statsSummary.gw} • ${kills}${fr.coaches.statsSummary.k}/${deaths}${fr.coaches.statsSummary.d} • ${fr.coaches.statsSummary.winRate} ${formatWinRate(stat?.gamesWon, gamesPlayed)}`}
                  </span>
                  {pick.pokemon.baseStats && (
                    <span className="font-mono text-[11px] tabular-nums text-on-surface-card">
                      {fr.coaches.baseStats.spe} {pick.pokemon.baseStats.spe}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Schedule */}
      {coachMatches.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-on-background">
            {fr.coaches.scheduleTitle}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {coachMatches.map((m) => {
              const oriented = orientMatchForCoach(m, coach.id);
              return (
                <MatchCard
                  key={m.id}
                  match={oriented}
                  coachA={coachMap.get(oriented.coachAId)}
                  coachB={coachMap.get(oriented.coachBId)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Dropped & Transactions */}
      {(dropped.length > 0 || coachTransactions.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {dropped.length > 0 && (
            <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                {fr.coaches.droppedTitle}
              </h2>
              <div className="flex flex-wrap gap-2">
                {dropped.map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-error/35 bg-error-container/50 px-3 py-1 text-xs font-semibold text-on-error-container"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </section>
          )}

          {coachTransactions.length > 0 && (
            <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                {fr.coaches.transactionsTitle}
              </h2>
              <ul className="space-y-2 text-xs">
                {coachTransactions.map((tx) => (
                  <li key={tx.n} className="flex items-center justify-between gap-2 text-on-surface-card">
                    <span>
                      {tx.pokemonOut && <span className="text-error">-{tx.pokemonOut}</span>}
                      {tx.pokemonOut && tx.pokemonIn && " → "}
                      {tx.pokemonIn && <span className="text-success">+{tx.pokemonIn}</span>}
                    </span>
                    <span className="text-on-surface-muted">{fr.transactions.weekLabel(tx.week)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
