import Link from "@/components/layout/NavigationLink";

export function WeekSelector({
  totalWeeks,
  selectedWeek,
  basePath,
  labelPrefix = "Sem.",
}: {
  totalWeeks: number;
  selectedWeek: number;
  basePath: string;
  labelPrefix?: string;
}) {
  const weeks = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Sélection de semaine">
      {weeks.map((week) => {
        const active = week === selectedWeek;
        return (
          <Link
            key={week}
            href={`${basePath}?week=${week}`}
            prefetch={false}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "bg-primary text-on-primary shadow-xs"
                : "border border-outline-subtle bg-surface-card text-on-surface-muted hover:border-primary/40 hover:text-on-surface"
            }`}
          >
            {labelPrefix} {week}
          </Link>
        );
      })}
    </div>
  );
}
