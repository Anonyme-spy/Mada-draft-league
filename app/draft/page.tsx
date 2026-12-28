import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { Clock, Crown } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";
import { getDraftState, type DraftStatus } from "@/lib/league/draft-state";
import { formatAntananarivoDisplay } from "@/lib/time/antananarivo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.draft.title,
  description: fr.draft.subtitle,
};

const DRAFT_STATUS_META: Record<
  DraftStatus,
  { label: string; badgeClass: string }
> = {
  upcoming: {
    label: "À venir",
    badgeClass:
      "border-outline-subtle bg-surface-elevated text-on-surface-muted",
  },
  live: {
    label: "En direct",
    badgeClass:
      "border-success/40 bg-success-container text-on-success-container",
  },
  paused: {
    label: "En pause",
    badgeClass:
      "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container",
  },
  completed: {
    label: "Terminé",
    badgeClass:
      "border-outline-subtle bg-surface-elevated text-on-surface-card",
  },
};

export default async function DraftPage() {
  const [data, draftState] = await Promise.all([
    getLeagueData(),
    getDraftState(),
  ]);

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const activeCoach =
    draftState.currentCoachId !== null
      ? coachMap.get(draftState.currentCoachId)
      : undefined;
  const statusMeta = DRAFT_STATUS_META[draftState.status];

  const maxRound = Math.max(
    11,
    ...data.picks.map((p) => p.round)
  );
  const rounds = Array.from({ length: maxRound }, (_, idx) => idx + 1);
  const pickByCoachRound = new Map(
    data.picks.map((p) => [`${p.coachId}:${p.round}`, p])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.draft.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.draft.subtitle}</p>
      </div>

      {/* Draft Status Banner */}
      <section
        aria-label="Statut de la draft"
        className="flex flex-col gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          {(draftState.status === "live" || draftState.status === "paused") && (
            <div className="space-y-0.5 text-sm">
              <p className="font-display font-bold text-on-surface">
                Au tour de :{" "}
                {activeCoach
                  ? `${activeCoach.name} — ${activeCoach.teamName}`
                  : draftState.currentCoachId !== null
                    ? `Coach #${draftState.currentCoachId}`
                    : "À déterminer"}
              </p>
              <p className="font-mono text-xs text-on-surface-muted tabular-nums">
                Tour {draftState.currentRound} · Pick {draftState.currentPick}
              </p>
            </div>
          )}
          {draftState.status === "completed" && (
            <p className="font-mono text-sm font-semibold text-on-surface tabular-nums">
              Terminé · {data.picks.length} picks
            </p>
          )}
          {draftState.status === "upcoming" && (
            <p className="text-sm text-on-surface-muted">
              Draft en format serpentin ({data.coaches.length} coachs · {data.league.pointsBudget} pts)
            </p>
          )}
        </div>

        {draftState.pickDeadlineAt &&
          (draftState.status === "live" || draftState.status === "paused") && (
            <p className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-on-surface-muted">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                Échéance : {formatAntananarivoDisplay(draftState.pickDeadlineAt)}
              </span>
            </p>
          )}
      </section>

      {/* Tableau de draft par tour (Serpentin) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-on-background">
            Tableau de draft par tour (Serpentin)
          </h2>
          <p className="text-xs text-on-surface-muted">
            Tours impairs → · Tours pairs ←
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-subtle bg-surface-muted/90 text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
                  <th className="sticky left-0 z-20 min-w-[60px] border-r border-outline-subtle bg-surface-muted px-3 py-2.5 text-center">
                    Tour
                  </th>
                  {data.coaches.map((coach) => (
                    <th
                      key={coach.id}
                      className="min-w-[140px] border-r border-outline-subtle/50 px-2.5 py-2.5 last:border-r-0"
                    >
                      <Link
                        href={`/coachs/${coach.slug}`}
                        className="flex items-center gap-2 text-on-surface hover:text-primary"
                      >
                        <CoachAvatar
                          id={coach.id}
                          name={coach.name}
                          logoUrl={coach.logoUrl}
                          size="sm"
                        />
                        <span className="truncate font-display text-xs font-bold normal-case">
                          {coach.name}
                        </span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-subtle/70">
                {rounds.map((round) => {
                  const isEven = round % 2 === 0;
                  return (
                    <tr key={round} className="hover:bg-surface-elevated/30">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 border-r border-outline-subtle bg-surface-card px-3 py-2 text-center font-mono text-xs font-bold text-primary"
                      >
                        T{round}{" "}
                        <span className="text-[10px] font-normal text-on-surface-muted">
                          {isEven ? "←" : "→"}
                        </span>
                      </th>
                      {data.coaches.map((coach) => {
                        const pick = pickByCoachRound.get(
                          `${coach.id}:${round}`
                        );
                        if (!pick) {
                          return (
                            <td
                              key={coach.id}
                              className="border-r border-outline-subtle/50 px-2.5 py-2 text-center font-mono text-on-surface-muted last:border-r-0"
                            >
                              —
                            </td>
                          );
                        }
                        return (
                          <td
                            key={coach.id}
                            className="border-r border-outline-subtle/50 px-2.5 py-2 last:border-r-0"
                          >
                            <div className="flex items-center gap-1.5">
                              <PokemonSprite
                                spriteId={pick.pokemon.spriteId}
                                name={pick.pokemon.displayName}
                                dexId={pick.pokemon.dexId}
                                size={28}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1">
                                  <span className="truncate font-semibold text-on-surface">
                                    {pick.pokemon.displayName}
                                  </span>
                                  {pick.isMegaCaptain && (
                                    <Crown
                                      className="h-3 w-3 shrink-0 text-primary"
                                      aria-label={fr.coaches.megaCaptain}
                                    />
                                  )}
                                </div>
                                <span className="font-mono text-[10px] tabular-nums text-on-surface-muted">
                                  {pick.cost} pts
                                </span>
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {data.coaches.map((coach) => {
          const coachPicks = data.picks
            .filter((p) => p.coachId === coach.id)
            .sort((a, b) => a.round - b.round);
          const totalCost = coachPicks.reduce((sum, p) => sum + p.cost, 0);

          return (
            <section
              key={coach.id}
              className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
            >
              <div className="mb-3 flex items-center justify-between border-b border-outline-subtle/70 pb-3">
                <Link href={`/coachs/${coach.slug}`} className="group flex items-center gap-2.5">
                  <CoachAvatar id={coach.id} name={coach.name} logoUrl={coach.logoUrl} size="sm" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-on-surface group-hover:text-primary">
                      {coach.teamName}
                    </h2>
                    <p className="text-xs text-on-surface-muted">
                      #{coach.id} • {coach.name}
                    </p>
                  </div>
                </Link>
                <span className="rounded-lg bg-surface-elevated px-2.5 py-1 font-mono text-xs font-bold text-primary">
                  {totalCost} / {data.league.pointsBudget} pts
                </span>
              </div>

              <div className="space-y-1.5">
                {coachPicks.map((pick) => (
                  <div
                    key={`${coach.id}-${pick.round}-${pick.pokemon.displayName}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-surface-muted/60 px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-6 font-mono text-[11px] text-on-surface-muted">
                        R{pick.round}
                      </span>
                      <PokemonSprite
                        spriteId={pick.pokemon.spriteId}
                        name={pick.pokemon.displayName}
                        dexId={pick.pokemon.dexId}
                        size={30}
                      />
                      <span className="truncate text-xs font-semibold text-on-surface">
                        {pick.pokemon.displayName}
                      </span>
                      {pick.isMegaCaptain && (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-primary" aria-label={fr.coaches.megaCaptain} />
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-on-surface-card">
                      {pick.cost}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
