import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { Crown } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { fr } from "@/lib/i18n/fr";
import { getEffectiveLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.coaches.title,
  description: fr.coaches.subtitle,
};

export default async function CoachesPage() {
  const data = await getEffectiveLeagueData();
  const standings = data.weeklyStandings[String(data.currentWeek)] ?? [];
  const standingByCoach = new Map(standings.map((s) => [s.coachId, s]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.coaches.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.coaches.subtitle}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.coaches.map((coach) => {
          const standing = standingByCoach.get(coach.id);
          const roster = data.rosters[String(coach.id)] ?? [];
          const megaCaptain = roster.find((p) => p.isMegaCaptain) ?? roster[0];

          return (
            <Link
              key={coach.id}
              href={`/coachs/${coach.slug}`}
              className="card-interactive flex flex-col justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <CoachAvatar
                    id={coach.id}
                    name={coach.name}
                    logoUrl={coach.logoUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-bold text-on-surface">
                      {coach.teamName}
                    </h2>
                    <p className="truncate text-xs text-on-surface-muted">{coach.name}</p>
                  </div>
                </div>
                {standing && (
                  <span className="rounded-full border border-outline-subtle bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                    #{standing.rank}
                  </span>
                )}
              </div>

              {megaCaptain && (
                <div className="flex items-center gap-3 rounded-xl border border-outline-subtle/70 bg-surface-muted/70 px-3 py-2">
                  <PokemonSprite
                    spriteId={megaCaptain.pokemon.spriteId}
                    name={megaCaptain.pokemon.displayName}
                    dexId={megaCaptain.pokemon.dexId}
                    size={42}
                  />
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                      <Crown className="h-3 w-3" />
                      {megaCaptain.isMegaCaptain ? fr.coaches.megaCaptain : "Leader"}
                    </p>
                    <p className="truncate text-xs font-semibold text-on-surface">
                      {megaCaptain.pokemon.displayName}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-outline-subtle/70 pt-3 text-xs text-on-surface-muted">
                <span className="font-mono font-bold tabular-nums text-on-surface-card">
                  {standing ? `${standing.wins}V - ${standing.losses}D` : "0V - 0D"}
                </span>
                <span>
                  {fr.coaches.faRemaining(
                    coach.faRemaining ?? data.league.freeAgencyLimit,
                    data.league.freeAgencyLimit
                  )}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
