import Link from "@/components/layout/NavigationLink";
import { ArrowRight, Megaphone, Sparkles, Trophy } from "lucide-react";
import { MatchCard } from "@/components/league/MatchCard";
import { StandingsTable } from "@/components/league/StandingsTable";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { Scoreboard } from "@/components/league/Scoreboard";
import { fr } from "@/lib/i18n/fr";
import {
  listAnnouncements,
  type AnnouncementCategory,
} from "@/lib/league/announcements";
import { getEffectiveLeagueData } from "@/lib/league/data";
import { getDraftState, type DraftStatus } from "@/lib/league/draft-state";
import { getPredictionState } from "@/lib/league/predictions";
import { listKickoffs } from "@/lib/predictions/repository";
import { formatAntananarivoDisplay } from "@/lib/time/antananarivo";

export const revalidate = false;

const DRAFT_STATUS_LABELS: Record<DraftStatus, string> = {
  upcoming: "À venir",
  live: "En direct",
  paused: "En pause",
  completed: "Terminé",
};

const DRAFT_STATUS_BADGE: Record<DraftStatus, string> = {
  upcoming: "border-outline-subtle bg-surface-elevated text-on-surface-muted",
  live: "border-success/40 bg-success-container text-on-success-container",
  paused:
    "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container",
  completed: "border-outline-subtle bg-surface-elevated text-on-surface-card",
};

const ANNOUNCEMENT_CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; cls: string }
> = {
  info: {
    label: "Info",
    cls: "border-outline-subtle bg-surface-elevated text-on-surface-muted",
  },
  urgent: {
    label: "Urgent",
    cls: "border-error/40 bg-error-container text-on-error-container",
  },
  draft: {
    label: "Draft",
    cls: "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container",
  },
  match: {
    label: "Match",
    cls: "border-success/40 bg-success-container text-on-success-container",
  },
};

export default async function HomePage() {
  const [data, announcements, draftState, kickoffs] =
    await Promise.all([
      getEffectiveLeagueData(),
      listAnnouncements(3),
      getDraftState(),
      listKickoffs(),
    ]);

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const matches = data.matches;
  const currentMatches = matches.filter((m) => m.week === data.currentWeek);
  const weeklyStandings = data.weeklyStandings;
  const top5Rows = (weeklyStandings[String(data.currentWeek)] ?? []).slice(0, 5);
  const latestTransactions = data.transactions.slice(-5).reverse();

  const now = new Date();
  const openMatchesCount = currentMatches.filter(
    (m) =>
      coachMap.has(m.coachAId) &&
      coachMap.has(m.coachBId) &&
      getPredictionState(m, kickoffs.get(m.id) ?? null, now) === "open"
  ).length;
  const activeDraftCoach =
    draftState.currentCoachId !== null
      ? coachMap.get(draftState.currentCoachId)
      : undefined;

  return (
    <div className="space-y-8">
      <h1 className="sr-only">{fr.home.heroTitle}</h1>
      <Scoreboard
        week={data.currentWeek}
        weeks={data.league.weeks}
        matches={currentMatches}
        coachMap={coachMap}
        isBreakWeek={data.isBreakWeek}
      />

      {/* Statut du Draft & Pronostics */}
      <section aria-label="Statut du Draft et Pronostics" className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/draft"
          className="card-interactive flex items-center justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="font-display text-sm font-bold uppercase tracking-wide text-on-surface">
                Statut du Draft
              </span>
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${DRAFT_STATUS_BADGE[draftState.status]}`}
              >
                {DRAFT_STATUS_LABELS[draftState.status]}
              </span>
            </div>
            <p className="truncate text-xs text-on-surface-muted">
              {draftState.status === "live" || draftState.status === "paused"
                ? `Round ${draftState.currentRound} · Pick ${draftState.currentPick}${activeDraftCoach ? ` — ${activeDraftCoach.name}` : ""}`
                : draftState.status === "completed"
                  ? `${data.picks.length} picks enregistrés`
                  : "En attente du lancement du draft"}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
        </Link>

        <Link
          href="/pronostics"
          className="card-interactive flex items-center justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="font-display text-sm font-bold uppercase tracking-wide text-on-surface">
                {data.isBreakWeek
                  ? "Pronostics · Semaine de pause"
                  : `Pronostics · Semaine ${data.currentWeek}`}
              </span>
            </div>
            <p className="truncate text-xs text-on-surface-muted">
              {data.isBreakWeek
                ? "Aucun match prévu cette semaine"
                : openMatchesCount > 0
                  ? `${openMatchesCount} ${openMatchesCount > 1 ? "matchs ouverts" : "match ouvert"} aux pronostics`
                  : "Aucun match ouvert cette semaine"}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
        </Link>
      </section>

      {/* Current Week Matches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-on-background">
              {fr.home.upcomingMatches}
            </h2>
            <p className="text-xs font-medium text-primary">
              {data.isBreakWeek
                ? fr.home.breakWeek
                : fr.home.currentWeek(data.currentWeek, data.league.weeks)}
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

        {data.isBreakWeek ? (
          <div className="rounded-2xl border border-outline-subtle bg-surface-card p-8 text-center text-sm text-on-surface-muted">
            {fr.home.breakWeekEmpty}
          </div>
        ) : (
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
        )}
      </section>

      {/* Top 5 Standings + Latest Transactions */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-on-background">
              Classement — Top 5
            </h2>
            <Link
              href="/classement"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>{fr.home.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <StandingsTable rows={top5Rows} coachMap={coachMap} compact />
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

      {/* Annonces de la ligue */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-on-background">
            Annonces de la ligue
          </h2>
        </div>

        {announcements.length === 0 ? (
          <div className="rounded-2xl border border-outline-subtle bg-surface-card p-5 text-sm text-on-surface-muted">
            Aucune annonce publiée pour le moment.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {announcements.map((announcement) => {
              const cat =
                ANNOUNCEMENT_CATEGORY_META[announcement.category] ??
                ANNOUNCEMENT_CATEGORY_META.info;
              return (
                <article
                  key={announcement.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cat.cls}`}
                      >
                        {cat.label}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-on-surface-muted">
                        {formatAntananarivoDisplay(announcement.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-on-surface">
                      {announcement.title}
                    </h3>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-on-surface-muted">
                      {announcement.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
