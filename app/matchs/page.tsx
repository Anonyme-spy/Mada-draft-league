import type { Metadata } from "next";
import { MatchCard } from "@/components/league/MatchCard";
import { WeekSelector } from "@/components/league/WeekSelector";
import { fr } from "@/lib/i18n/fr";
import { getEffectiveLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.matches.title,
  description: fr.matches.subtitle,
};

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { week: weekParam } = await searchParams;
  const data = await getEffectiveLeagueData();
  const parsedWeek = Number.parseInt(weekParam ?? "", 10);
  const selectedWeek =
    Number.isFinite(parsedWeek) &&
    parsedWeek >= 1 &&
    parsedWeek <= data.league.weeks
      ? parsedWeek
      : data.currentWeek;

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const weekMatches = data.matches.filter((m) => m.week === selectedWeek);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
            {fr.matches.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">{fr.matches.subtitle}</p>
        </div>
        <WeekSelector
          totalWeeks={data.league.weeks}
          selectedWeek={selectedWeek}
          basePath="/matchs"
        />
      </div>

      {weekMatches.length === 0 ? (
        <div className="rounded-2xl border border-outline-subtle bg-surface-card p-8 text-center text-sm text-on-surface-muted">
          Aucun match planifié pour la {fr.standings.weekN(selectedWeek)} pour le moment.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {weekMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              coachA={coachMap.get(match.coachAId)}
              coachB={coachMap.get(match.coachBId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
