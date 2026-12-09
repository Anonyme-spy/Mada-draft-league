import type { Metadata } from "next";
import Link from "next/link";
import { Crown } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PokemonSprite } from "@/components/league/PokemonSprite";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.draft.title,
  description: fr.draft.subtitle,
};

export default async function DraftPage() {
  const data = await getLeagueData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.draft.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.draft.subtitle}</p>
      </div>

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
