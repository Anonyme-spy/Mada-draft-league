"use client";

import Link from "@/components/layout/NavigationLink";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { proposeTransactionAction } from "@/app/transactions/actions";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { fr } from "@/lib/i18n/fr";
import type {
  TransactionProposal,
  TransactionProposalStatus,
  TransactionProposalType,
} from "@/lib/league/transactions-repo";
import type { Coach, Transaction } from "@/lib/sheet/schemas";
import { formatAntananarivoDisplay } from "@/lib/time/antananarivo";

type FilterTab = "all" | "free_agency" | "trade";

const PROPOSAL_STATUS_META: Record<
  TransactionProposalStatus,
  { label: string; cls: string }
> = {
  pending: {
    label: "En attente",
    cls: "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container",
  },
  approved: {
    label: "Validée",
    cls: "border-success/40 bg-success-container text-on-success-container",
  },
  rejected: {
    label: "Refusée",
    cls: "border-error/40 bg-error-container text-on-error-container",
  },
};

function isOfficialTrade(tx: Transaction): boolean {
  const ev = tx.event.toLowerCase();
  return (
    Boolean(tx.otherCoachId) ||
    ev.includes("trade") ||
    ev.includes("échange") ||
    ev.includes("echange")
  );
}

export function TransactionBoard({
  coaches,
  officialTransactions,
  proposals,
  approvedCoachId,
}: {
  coaches: Coach[];
  officialTransactions: Transaction[];
  proposals: TransactionProposal[];
  approvedCoachId: number | null;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionProposalType>("free_agency");
  const [pokemonOut, setPokemonOut] = useState("");
  const [pokemonIn, setPokemonIn] = useState("");
  const [otherCoachId, setOtherCoachId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const coachMap = useMemo(
    () => new Map(coaches.map((c) => [c.id, c])),
    [coaches]
  );

  const approvedCoach =
    approvedCoachId !== null ? coachMap.get(approvedCoachId) : undefined;

  const otherCoaches = useMemo(
    () => coaches.filter((c) => c.id !== approvedCoachId),
    [coaches, approvedCoachId]
  );

  const filteredProposals = useMemo(() => {
    if (filter === "all") return proposals;
    return proposals.filter((p) => p.type === filter);
  }, [proposals, filter]);

  const filteredOfficial = useMemo(() => {
    if (filter === "all") return officialTransactions;
    if (filter === "trade") {
      return officialTransactions.filter(isOfficialTrade);
    }
    return officialTransactions.filter((tx) => !isOfficialTrade(tx));
  }, [officialTransactions, filter]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const parsedOtherCoachId =
      txType === "trade" && otherCoachId ? Number(otherCoachId) : null;

    startTransition(async () => {
      const result = await proposeTransactionAction({
        type: txType,
        pokemonOut,
        pokemonIn,
        otherCoachId: parsedOtherCoachId,
        notes,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setPokemonOut("");
      setPokemonIn("");
      setOtherCoachId("");
      setNotes("");
      setSuccess(true);
      setFormOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Toolbar: Filter tabs + Propose button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filtrer les transactions"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "all", label: "Toutes" },
              { id: "free_agency", label: "Free Agency" },
              { id: "trade", label: "Échanges" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-on-primary"
                    : "border border-outline-subtle bg-surface-card text-on-surface-muted hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {approvedCoachId !== null && (
          <button
            type="button"
            onClick={() => {
              setFormOpen((v) => !v);
              setError(null);
              setSuccess(false);
            }}
            aria-expanded={formOpen}
            aria-controls="transaction-proposal-form"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-on-primary transition-colors"
          >
            {formOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fermer</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Proposer une transaction</span>
              </>
            )}
          </button>
        )}
      </div>

      {success && (
        <p
          role="status"
          className="rounded-xl border border-success/40 bg-success-container px-4 py-2.5 text-xs font-medium text-on-success-container"
        >
          Proposition envoyée ! Un administrateur va l&apos;examiner.
        </p>
      )}

      {/* Proposal form for approved coaches */}
      {approvedCoachId !== null && formOpen && (
        <form
          id="transaction-proposal-form"
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-subtle/70 pb-3">
            <h2 className="font-display text-base font-bold text-on-background">
              Proposer une transaction
            </h2>
            {approvedCoach && (
              <span className="text-xs text-on-surface-muted">
                {approvedCoach.teamName} ({approvedCoach.name})
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <span
                id="tx-type-label"
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
              >
                Type de mouvement
              </span>
              <div
                role="group"
                aria-labelledby="tx-type-label"
                className="grid grid-cols-2 gap-2"
              >
                {(
                  [
                    { id: "free_agency", label: "Free Agency" },
                    { id: "trade", label: "Échange" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTxType(opt.id)}
                    aria-pressed={txType === opt.id}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      txType === opt.id
                        ? "border-on-primary-container/60 bg-primary/20 text-on-primary-container"
                        : "border-outline-subtle bg-surface-elevated text-on-surface-muted hover:text-on-surface"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tx-pokemon-out"
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
              >
                {txType === "trade" ? "Pokémon cédé" : "Pokémon libéré"}
              </label>
              <input
                id="tx-pokemon-out"
                type="text"
                required
                maxLength={80}
                value={pokemonOut}
                onChange={(e) => setPokemonOut(e.target.value)}
                placeholder="Ex. Gardevoir"
                className="w-full rounded-xl border border-outline-subtle bg-surface-muted px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tx-pokemon-in"
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
              >
                {txType === "trade" ? "Pokémon reçu" : "Pokémon recruté"}
              </label>
              <input
                id="tx-pokemon-in"
                type="text"
                required
                maxLength={80}
                value={pokemonIn}
                onChange={(e) => setPokemonIn(e.target.value)}
                placeholder="Ex. Kingambit"
                className="w-full rounded-xl border border-outline-subtle bg-surface-muted px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary"
              />
            </div>

            {txType === "trade" && (
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="tx-other-coach"
                  className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
                >
                  Coach partenaire
                </label>
                <select
                  id="tx-other-coach"
                  required
                  value={otherCoachId}
                  onChange={(e) => setOtherCoachId(e.target.value)}
                  className="w-full rounded-xl border border-outline-subtle bg-surface-muted px-3 py-2 text-sm text-on-surface focus:border-primary"
                >
                  <option value="">Sélectionner un coach…</option>
                  {otherCoaches.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.teamName} ({c.name})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="tx-notes"
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
              >
                Notes (optionnel)
              </label>
              <textarea
                id="tx-notes"
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Précisions sur les points ou l'accord entre coachs…"
                className="w-full rounded-xl border border-outline-subtle bg-surface-muted px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-outline-subtle bg-surface-elevated px-4 py-2 text-xs font-semibold text-on-surface hover:border-outline"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary disabled:opacity-60"
            >
              {isPending ? "Envoi…" : "Envoyer la proposition"}
            </button>
          </div>
        </form>
      )}

      {/* Neon DB Transaction Proposals */}
      {filteredProposals.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-on-background">
            Propositions soumises
          </h2>
          <div className="space-y-2.5">
            {filteredProposals.map((proposal) => {
              const coach = coachMap.get(proposal.coachId);
              const otherCoach = proposal.otherCoachId
                ? coachMap.get(proposal.otherCoachId)
                : undefined;
              const statusMeta = PROPOSAL_STATUS_META[proposal.status];

              return (
                <div
                  key={`proposal-${proposal.id}`}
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
                          <span className="font-display text-sm font-bold text-on-surface">
                            Coach #{proposal.coachId}
                          </span>
                        )}
                        <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-on-surface-muted">
                          {proposal.type === "trade" ? "Échange" : "Free Agency"}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-lg bg-error-container px-2 py-0.5 font-semibold text-on-error-container">
                          - {proposal.pokemonOut}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-on-surface-muted" />
                        <span className="rounded-lg bg-success-container px-2 py-0.5 font-semibold text-on-success-container">
                          + {proposal.pokemonIn}
                        </span>
                        {otherCoach && (
                          <span className="text-on-surface-muted">
                            (avec {otherCoach.name})
                          </span>
                        )}
                      </div>
                      {proposal.notes && (
                        <p className="mt-1 text-xs text-on-surface-muted">
                          {proposal.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="self-start font-mono text-[11px] tabular-nums text-on-surface-muted sm:self-center">
                    {formatAntananarivoDisplay(proposal.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Google Sheet Transactions */}
      <div className="space-y-3">
        {filteredProposals.length > 0 && (
          <h2 className="font-display text-lg font-bold text-on-background">
            Historique officiel
          </h2>
        )}

        {filteredOfficial.length === 0 ? (
          <div className="rounded-2xl border border-outline-subtle bg-surface-card p-6 text-center text-sm text-on-surface-muted">
            Aucune transaction officielle dans cette catégorie.
          </div>
        ) : (
          filteredOfficial.map((tx) => {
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
                      <p className="mt-1 text-xs text-on-surface-muted">
                        {tx.notes}
                      </p>
                    )}
                  </div>
                </div>

                <span className="self-start rounded-full border border-outline-subtle bg-surface-muted px-2.5 py-1 font-mono text-[11px] text-on-surface-muted sm:self-center">
                  #{tx.n} • {tx.event}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
