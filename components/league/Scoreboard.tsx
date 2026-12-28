import Link from "@/components/layout/NavigationLink";
import type { Coach, Match } from "@/lib/sheet/schemas";

export function Scoreboard({ week, weeks, matches, coachMap, isBreakWeek = false }: {
  week: number;
  weeks: number;
  matches: Match[];
  coachMap: Map<Coach["id"], Coach>;
  isBreakWeek?: boolean;
}) {
  const played = matches.filter((m) => m.status === "played").length;
  const next = matches.find((m) => m.status !== "played");
  const a = next && coachMap.get(next.coachAId);
  const b = next && coachMap.get(next.coachBId);

  return (
    <section aria-label="Table de marque" className="scoreboard flex flex-col gap-4 border-y-2 border-primary bg-surface-card p-4 md:flex-row md:items-center md:justify-between md:px-6">
      <p className="font-display text-3xl font-bold uppercase leading-none">
        {isBreakWeek ? (
          "Semaine de pause"
        ) : (
          <>Journée {week} <span className="text-on-surface-muted">/ {weeks}</span></>
        )}
      </p>
      {next && a && b ? (
        <Link href={`/matchs/${next.week}/${next.id}`} className="min-w-0 font-display text-xl font-semibold hover:underline">
          À jouer : {a.teamName} <span className="text-primary">vs</span> {b.teamName}
        </Link>
      ) : (
        <p className="font-display text-xl font-semibold">
          {isBreakWeek
            ? "Aucun match cette semaine"
            : matches.length
              ? "Tous les matchs de la journée sont joués"
              : "Calendrier à venir"}
        </p>
      )}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-on-surface-muted">
          {isBreakWeek && <span className="mr-1">Dernière journée :</span>}
          <span className="font-mono text-2xl text-on-surface">{played}/{matches.length}</span> joués
        </p>
        <Link href="/pronostics" className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary">
          Faire mes pronostics
        </Link>
      </div>
    </section>
  );
}
