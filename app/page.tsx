import Link from "next/link";
import { ArrowRight, ExternalLink, Sparkles, Trophy } from "lucide-react";
import { MatchCard } from "@/components/league/MatchCard";
import { StandingsTable } from "@/components/league/StandingsTable";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

const DISCORD_URL =
  process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "https://discord.gg/mdg-draft-league";

export default async function HomePage() {
  const data = await getLeagueData();
  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));

  const currentMatches = data.matches.filter((m) => m.week === data.currentWeek);
  const top3Rows = (data.weeklyStandings[String(data.currentWeek)] ?? []).slice(0, 3);
  const latestTransactions = data.transactions.slice(-5).reverse();

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-outline-subtle bg-gradient-to-br from-surface-card via-surface-card to-primary-container/35 p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {fr.home.heroEyebrow}
            </span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
              {fr.home.heroTitle}
            </h1>
            <p className="text-sm leading-relaxed text-on-surface-muted sm:text-base">
              {fr.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-transform hover:brightness-105 active:scale-[0.98]"
              >
                <span>{fr.nav.joinDiscord}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/classement"
                className="inline-flex items-center gap-2 rounded-xl border border-outline bg-surface-elevated/60 px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>{fr.nav.standings}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-auto">
            <div className="rounded-xl border border-outline-subtle bg-surface-muted/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase text-on-surface-muted">
                {fr.home.quickStats.coaches}
              </p>
              <p className="font-mono text-lg font-bold text-on-surface">{data.coaches.length}</p>
            </div>
            <div className="rounded-xl border border-outline-subtle bg-surface-muted/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase text-on-surface-muted">
                {fr.home.quickStats.weeks}
              </p>
              <p className="font-mono text-lg font-bold text-on-surface">{data.league.weeks}</p>
            </div>
            <div className="rounded-xl border border-outline-subtle bg-surface-muted/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase text-on-surface-muted">
                {fr.home.quickStats.budget}
              </p>
              <p className="font-mono text-lg font-bold text-primary">
                {data.league.pointsBudget} pts
              </p>
            </div>
            <div className="rounded-xl border border-outline-subtle bg-surface-muted/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase text-on-surface-muted">
                {fr.home.quickStats.mechanic}
              </p>
              <p className="truncate font-display text-sm font-bold text-secondary">
                {data.league.mechanic}
              </p>
            </div>
          </div>
        </div>
      </section>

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
