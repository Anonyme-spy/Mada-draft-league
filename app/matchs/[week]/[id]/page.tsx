import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { TypeChip } from "@/components/league/TypeChip";
import { fr } from "@/lib/i18n/fr";
import { getEffectiveLeagueData } from "@/lib/league/data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ week: string; id: string }>;
}): Promise<Metadata> {
  const { week, id } = await params;
  const data = await getEffectiveLeagueData();
  const match = data.matches.find((m) => m.id === id && String(m.week) === week);
  if (!match) return { title: fr.matches.matchDetailTitle };
  const coachA = data.coaches.find((c) => c.id === match.coachAId);
  const coachB = data.coaches.find((c) => c.id === match.coachBId);
  return {
    title: `${coachA?.teamName ?? "Équipe A"} vs ${coachB?.teamName ?? "Équipe B"} — Semaine ${week}`,
  };
}

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ week: string; id: string }>;
}) {
  const { week, id } = await params;
  const data = await getEffectiveLeagueData();
  const match = data.matches.find((m) => m.id === id && String(m.week) === week);
  if (!match) notFound();

  const coachA = data.coaches.find((c) => c.id === match.coachAId);
  const coachB = data.coaches.find((c) => c.id === match.coachBId);
  if (!coachA || !coachB) notFound();

  const rosterA = data.rosters[String(coachA.id)] ?? [];
  const rosterB = data.rosters[String(coachB.id)] ?? [];

  const detail = data.matchDetails.find(
    (d) =>
      d.week === match.week &&
      ((d.coachAId === coachA.id && d.coachBId === coachB.id) ||
        (d.coachAId === coachB.id && d.coachBId === coachA.id))
  );

  const isPlayed =
    match.status === "played" &&
    match.scoreA !== undefined &&
    match.scoreB !== undefined;

  return (
    <div className="space-y-6">
      <Link
        href={`/matchs?week=${match.week}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-muted hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{fr.matches.backToMatches}</span>
      </Link>

      {/* Scoreboard Header */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <div className="mb-4 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
          <span>{fr.standings.weekN(match.week)}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 ${
              isPlayed
                ? "bg-success-container text-on-success-container"
                : "bg-surface-elevated text-on-surface-muted"
            }`}
          >
            {isPlayed ? fr.matches.played : fr.matches.scheduled}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <Link href={`/coachs/${coachA.slug}`} className="group flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <CoachAvatar id={coachA.id} name={coachA.name} logoUrl={coachA.logoUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold text-on-surface group-hover:text-primary">
                {coachA.teamName}
              </p>
              <p className="text-xs text-on-surface-muted">{coachA.name}</p>
            </div>
          </Link>

          <div className="rounded-2xl border border-outline-subtle bg-surface-muted px-4 py-2 font-mono text-2xl font-bold tabular-nums">
            {isPlayed ? `${match.scoreA} - ${match.scoreB}` : fr.matches.vs}
          </div>

          <Link href={`/coachs/${coachB.slug}`} className="group flex flex-col items-center gap-2 text-center sm:flex-row-reverse sm:text-right">
            <CoachAvatar id={coachB.id} name={coachB.name} logoUrl={coachB.logoUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold text-on-surface group-hover:text-primary">
                {coachB.teamName}
              </p>
              <p className="text-xs text-on-surface-muted">{coachB.name}</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Per-Pokémon Match Stats */}
      {detail ? (
        <section className="grid gap-4 md:grid-cols-2">
          {[
            { coach: coachA, stats: detail.teamAStats },
            { coach: coachB, stats: detail.teamBStats },
          ].map(({ coach, stats }) => (
            <div
              key={coach.id}
              className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                {coach.teamName}
              </h2>
              <div className="divide-y divide-outline-subtle/60">
                {stats.map((s) => (
                  <div key={s.pokemon} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2.5">
                      <PokemonSprite spriteId={s.spriteId} name={s.pokemon} size={40} />
                      <span className="text-sm font-semibold text-on-surface">{s.pokemon}</span>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-on-surface-card">
                      {s.kills} {fr.matches.kills} / {s.deaths} {fr.matches.deaths}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="rounded-2xl border border-outline-subtle bg-surface-card p-4 text-center text-xs text-on-surface-muted">
          {fr.matches.noStatsYet}
        </div>
      )}

      {/* Roster Comparison */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.matches.rosterPreview}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { coach: coachA, roster: rosterA },
            { coach: coachB, roster: rosterB },
          ].map(({ coach, roster }) => (
            <div
              key={coach.id}
              className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <p className="mb-3 font-display text-sm font-bold text-primary">{coach.teamName}</p>
              <div className="grid grid-cols-2 gap-2">
                {roster.map((pick) => (
                  <div
                    key={pick.pokemon.displayName}
                    className="flex items-center gap-2 rounded-xl border border-outline-subtle/70 bg-surface-muted/70 p-2"
                  >
                    <PokemonSprite
                      spriteId={pick.pokemon.spriteId}
                      name={pick.pokemon.displayName}
                      dexId={pick.pokemon.dexId}
                      size={36}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-on-surface">
                        {pick.pokemon.displayName}
                      </p>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {pick.pokemon.types.map((t) => (
                          <TypeChip key={t} type={t} />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
