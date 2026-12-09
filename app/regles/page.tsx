import type { Metadata } from "next";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import { getLeagueData } from "@/lib/league/data";

export const metadata: Metadata = {
  title: fr.rules.title,
  description: fr.rules.subtitle,
};

const SHEET_ID =
  process.env.GOOGLE_SHEET_ID?.trim() ||
  "17-Q9kYxMa-xF2IPt7tyrMU-Bxg-Ua_yXSdg00nx4Vic";

function RulesCard({
  title,
  items,
  note,
}: {
  title: string;
  items: readonly string[];
  note?: string;
}) {
  return (
    <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
      <h2 className="mb-3 font-display text-lg font-bold text-primary">{title}</h2>
      <ul className="space-y-2.5 text-sm leading-relaxed text-on-surface-card">
        {items.map((text) => (
          <li key={text}>• {text}</li>
        ))}
      </ul>
      {note && (
        <p className="mt-4 rounded-xl border border-outline-subtle bg-surface-muted/70 p-3 text-xs leading-relaxed text-on-surface-muted">
          {note}
        </p>
      )}
    </section>
  );
}

export default async function RulesPage() {
  const data = await getLeagueData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.rules.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">{fr.rules.subtitle}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-primary">
            {fr.rules.settingsTitle}
          </h2>
          <dl className="divide-y divide-outline-subtle/70 text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Ligue</dt>
              <dd className="font-semibold text-on-surface">{data.league.name}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Participants</dt>
              <dd className="font-mono font-bold text-on-surface">{data.coaches.length} coachs</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Durée de la saison régulière</dt>
              <dd className="font-mono font-bold text-on-surface">{data.league.weeks} semaines</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Budget Draft</dt>
              <dd className="font-mono font-bold text-primary">{data.league.pointsBudget} pts</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Mécanique spéciale</dt>
              <dd className="font-semibold text-on-background">{data.league.mechanic}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Limite Free Agency</dt>
              <dd className="font-mono font-bold text-on-surface">
                {data.league.freeAgencyLimit} mouvements
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-on-surface-muted">Forfait (+/-)</dt>
              <dd className="font-mono font-bold text-on-surface">
                +{data.league.forfeitWinDiff} / -{data.league.forfeitWinDiff}
              </dd>
            </div>
          </dl>
        </section>

        <RulesCard title={fr.rules.combatTitle} items={fr.rules.combat} note={fr.rules.regNote} />

        <RulesCard title={fr.rules.structureTitle} items={fr.rules.structure} />

        <RulesCard title={fr.rules.draftTitle} items={fr.rules.draft} />

        <RulesCard title={fr.rules.playoffsTitle} items={fr.rules.playoffs} />

        <RulesCard title={fr.rules.forfeitTitle} items={fr.rules.forfeit} />
      </div>

      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
        <h2 className="mb-3 font-display text-lg font-bold text-on-surface">
          {fr.rules.linksTitle}
        </h2>
        <a
          href={`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-outline bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-primary hover:border-primary/60"
        >
          <span>{fr.rules.officialSheet}</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </section>

      <section className="rounded-2xl border border-outline-subtle bg-surface-muted/70 p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-display text-sm font-bold text-on-surface">
              {fr.rules.disclaimerTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-on-surface-muted">
              {fr.rules.disclaimerBody}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
