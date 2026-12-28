import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { TransactionBoard } from "@/components/transactions/TransactionBoard";
import { getSessionUser } from "@/lib/auth/session";
import { listCoachLinksForUser } from "@/lib/coach-links/repository";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";
import { listTransactionProposals } from "@/lib/league/transactions-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.transactions.title,
  description: fr.transactions.subtitle,
};

export default async function TransactionsPage() {
  const [data, proposals, user] = await Promise.all([
    getLeagueData(),
    listTransactionProposals(),
    getSessionUser(),
  ]);

  const links = user ? await listCoachLinksForUser(user.id) : [];
  const approvedCoachId =
    links.find((l) => l.status === "approved")?.coachId ?? null;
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
        <section className="lg:col-span-2">
          <TransactionBoard
            coaches={data.coaches}
            officialTransactions={reversed}
            proposals={proposals}
            approvedCoachId={approvedCoachId}
          />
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
