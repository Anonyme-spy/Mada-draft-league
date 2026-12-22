import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MatchCard } from "@/components/league/MatchCard";
import { StandingsTable } from "@/components/league/StandingsTable";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { Scoreboard } from "@/components/league/Scoreboard";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

export default async function HomePage() {
  const data = await getLeagueData();
  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));

  const currentMatches = data.matches.filter((m) => m.week === data.currentWeek);
  const top3Rows = (data.weeklyStandings[String(data.currentWeek)] ?? []).slice(0, 3);
  const latestTransactions = data.transactions.slice(-5).reverse();

  return (
    <div className="space-y-8">
      <h1 className="sr-only">{fr.home.heroTitle}</h1>
      <Scoreboard
        week={data.currentWeek}
        weeks={data.league.weeks}
        matches={currentMatches}
        coachMap={coachMap}
      />

      {/* Current Week Matches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-on-background">
              {fr.home.upcomingMatches}
            </h2>
            <p className="text-xs font-medium text-primary">
              {fr.home.currentWeek(data.currentWeek, data.league.weeks)}
            </p>
          </div>
          <Link
            href={`/matchs?week=${data.currentWeek}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>{fr.home.viewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {currentMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              coachA={coachMap.get(match.coachAId)}
              coachB={coachMap.get(match.coachBId)}
            />
          ))}
        </div>
      </section>

      {/* Top 3 Standings + Latest Transactions */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-on-background">
              {fr.home.top3Title}
            </h2>
            <Link
              href="/classement"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>{fr.home.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <StandingsTable rows={top3Rows} coachMap={coachMap} compact />
        </section>

        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-on-background">
              {fr.home.latestTransactions}
            </h2>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>{fr.home.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-outline-subtle/70 rounded-2xl border border-outline-subtle bg-surface-card">
            {latestTransactions.length === 0 ? (
              <p className="p-4 text-sm text-on-surface-muted">{fr.home.noTransactions}</p>
            ) : (
              latestTransactions.map((tx) => {
                const coach = coachMap.get(tx.coachId);
                return (
                  <div key={tx.n} className="flex items-center gap-3 p-3.5">
                    {coach && (
                      <CoachAvatar
                        id={coach.id}
                        name={coach.name}
                        logoUrl={coach.logoUrl}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-semibold text-on-surface">
                        {coach?.name ?? `Coach #${tx.coachId}`}
                        <span className="ml-2 rounded-full bg-surface-elevated px-2 py-0.5 text-[10px] text-on-surface-muted">
                          {fr.transactions.weekLabel(tx.week)}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-on-surface-muted">
                        {tx.pokemonOut && (
                          <span className="text-error">-{tx.pokemonOut}</span>
                        )}
                        {tx.pokemonOut && tx.pokemonIn && " → "}
                        {tx.pokemonIn && (
                          <span className="text-success">+{tx.pokemonIn}</span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
