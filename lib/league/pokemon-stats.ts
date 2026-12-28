export function formatWinRate(
  gamesWon: number | undefined,
  gamesPlayed: number
): string {
  if (gamesPlayed <= 0 || gamesWon === undefined) return "—";
  return `${Math.round((gamesWon / gamesPlayed) * 100)}%`;
}
