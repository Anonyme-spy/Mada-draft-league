import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.transactions.title,
  description: fr.transactions.subtitle,
};

export default async function TransactionsPage() {
  const data = await getLeagueData();
  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const reversed = [...data.transactions].reverse();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.transactions.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.transactions.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Feed */}
        <section className="space-y-3 lg:col-span-2">
          {reversed.map((tx) => {
            const coach = coachMap.get(tx.coachId);
            const otherCoach = tx.otherCoachId
              ? coachMap.get(tx.otherCoachId)
              : undefined;

            return (
              <div
                key={tx.n}
                className="flex flex-col gap-3 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  {coach && (
                    <CoachAvatar
                      id={coach.id}
                      name={coach.name}
                      logoUrl={coach.logoUrl}
                      size="md"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {coach ? (
                        <Link
                          href={`/coachs/${coach.slug}`}
                          className="font-display text-sm font-bold text-on-surface hover:text-primary"
                        >
                          {coach.teamName} ({coach.name})
                        </Link>
                      ) : (
                        <span className="font-display text-sm font-bold">
                          Coach #{tx.coachId}
                        </span>
                      )}
                      <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-on-surface-muted">
                        {fr.transactions.weekLabel(tx.week)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      {tx.pokemonOut && (
                        <span className="rounded-lg bg-error-container px-2 py-0.5 font-semibold text-on-error-container">
                          - {tx.pokemonOut}
                        </span>
                      )}
                      {tx.pokemonOut && tx.pokemonIn && (
                        <ArrowRight className="h-3.5 w-3.5 text-on-surface-muted" />
                      )}
                      {tx.pokemonIn && (
                        <span className="rounded-lg bg-success-container px-2 py-0.5 font-semibold text-on-success-container">
                          + {tx.pokemonIn}
                        </span>
                      )}
                      {otherCoach && (
                        <span className="text-on-surface-muted">
                          (avec {otherCoach.name})
                        </span>
                      )}
                    </div>
                    {tx.notes && (
                      <p className="mt-1 text-xs text-on-surface-muted">{tx.notes}</p>
                    )}
                  </div>
                </div>

                <span className="self-start rounded-full border border-outline-subtle bg-surface-muted px-2.5 py-1 font-mono text-[11px] text-on-surface-muted sm:self-center">
                  #{tx.n} • {tx.event}
                </span>
              </div>
            );
          })}
        </section>

        {/* Remaining F/A */}
        <aside className="space-y-3">
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.transactions.remainingTitle}
          </h2>
          <div className="divide-y divide-outline-subtle/70 rounded-2xl border border-outline-subtle bg-surface-card">
            {data.coaches.map((coach) => {
              const rem = coach.faRemaining ?? data.league.freeAgencyLimit;
              return (
                <Link
                  key={coach.id}
                  href={`/coachs/${coach.slug}`}
                  className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-surface-elevated/40"
                >
                  <span className="font-semibold text-on-surface">{coach.name}</span>
                  <span className="font-mono font-bold text-primary">
                    {rem} / {data.league.freeAgencyLimit}
                  </span>
                </Link>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
