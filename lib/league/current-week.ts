import type { Match } from "@/lib/sheet/schemas";

export type CurrentWeekState = {
  currentWeek: number;
  isBreakWeek: boolean;
};

export function resolveCurrentWeek(
  matches: Match[],
  totalWeeks: number,
  configuredWeek?: number
): CurrentWeekState {
  const firstOpenWeek = matches.find((m) => m.status === "scheduled")?.week;
  let lastPlayedWeek = 0;
  for (const match of matches) {
    if (match.status === "played" && match.week > lastPlayedWeek) {
      lastPlayedWeek = match.week;
    }
  }

  const fallbackWeek =
    configuredWeek && configuredWeek >= 1 && configuredWeek <= totalWeeks
      ? configuredWeek
      : undefined;
  const currentWeek =
    firstOpenWeek ??
    (lastPlayedWeek > 0 ? lastPlayedWeek : (fallbackWeek ?? totalWeeks));
  const isBreakWeek =
    firstOpenWeek === undefined &&
    lastPlayedWeek > 0 &&
    lastPlayedWeek < totalWeeks;

  return { currentWeek, isBreakWeek };
}
