import type { Metadata } from "next";
import { StandingsTable } from "@/components/league/StandingsTable";
import { WeekSelector } from "@/components/league/WeekSelector";
import { fr } from "@/lib/i18n/fr";
import { getEffectiveLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.standings.title,
  description: fr.standings.subtitle,
};

export default async function StandingsPage({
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
  const rows = data.weeklyStandings[String(selectedWeek)] ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
            {fr.standings.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">{fr.standings.subtitle}</p>
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
            {fr.standings.weekSelectorLabel}
          </p>
          <WeekSelector
            totalWeeks={data.league.weeks}
            selectedWeek={selectedWeek}
            basePath="/classement"
          />
        </div>
      </div>

      <StandingsTable rows={rows} coachMap={coachMap} />

      <p className="text-xs text-on-surface-muted">{fr.standings.tiebreakNote}</p>
    </div>
  );
}
