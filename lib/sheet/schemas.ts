import { z } from "zod";

export const LeagueSchema = z.object({
  season: z.number().int().positive(),
  name: z.string().min(1),
  weeks: z.number().int().positive(),
  pointsBudget: z.number().int().positive(),
  mechanic: z.string().min(1),
  freeAgencyLimit: z.number().int().nonnegative(),
  forfeitWinDiff: z.number().int().default(4),
});

export const CoachSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  teamName: z.string().min(1),
  logoUrl: z.string().optional(),
  discordId: z.string().optional(),
  faRemaining: z.number().int().nonnegative().optional(),
});

export const DraftPoolEntrySchema = z.object({
  pokemon: z.string().min(1),
  cost: z.number().int().nonnegative(),
});

export const BaseStatsSchema = z.object({
  hp: z.number().int().nonnegative(),
  atk: z.number().int().nonnegative(),
  def: z.number().int().nonnegative(),
  spa: z.number().int().nonnegative(),
  spd: z.number().int().nonnegative(),
  spe: z.number().int().nonnegative(),
});

export const PokemonRefSchema = z.object({
  displayName: z.string().min(1),
  spriteId: z.string().min(1),
  dexId: z.string().optional(),
  types: z.array(z.string()),
  baseStats: BaseStatsSchema.optional(),
});

export const PickSchema = z.object({
  coachId: z.number().int().positive(),
  round: z.number().int().positive(),
  cost: z.number().int().nonnegative(),
  pokemon: PokemonRefSchema,
  isMegaCaptain: z.boolean().default(false),
});

export const MatchSchema = z.object({
  id: z.string().min(1),
  week: z.number().int().positive(),
  coachAId: z.number().int().positive(),
  coachBId: z.number().int().positive(),
  scoreA: z.number().int().nonnegative().optional(),
  scoreB: z.number().int().nonnegative().optional(),
  diffA: z.number().int().optional(),
  diffB: z.number().int().optional(),
  status: z.enum(["scheduled", "played"]),
});

export const TransactionSchema = z.object({
  n: z.number().int().positive(),
  week: z.number().int().nonnegative(),
  event: z.string().min(1),
  coachId: z.number().int().positive(),
  pokemonOut: z.string().optional(),
  pokemonIn: z.string().optional(),
  otherCoachId: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

export const PokemonStatSchema = z.object({
  coachId: z.number().int().positive(),
  pokemon: z.string().min(1),
  spriteId: z.string().min(1),
  cost: z.number().int().nonnegative().optional(),
  types: z.array(z.string()).default([]),
  gamesPlayed: z.number().int().nonnegative(),
  gamesWon: z.number().int().nonnegative().default(0),
  kills: z.number().int().nonnegative(),
  deaths: z.number().int().nonnegative(),
  diff: z.number().int(),
});

export const MatchPokemonPerfSchema = z.object({
  pokemon: z.string().min(1),
  spriteId: z.string().min(1),
  kills: z.number().int().nonnegative(),
  deaths: z.number().int().nonnegative(),
});

export const MatchDetailSchema = z.object({
  week: z.number().int().positive(),
  coachAId: z.number().int().positive(),
  coachBId: z.number().int().positive(),
  teamAStats: z.array(MatchPokemonPerfSchema),
  teamBStats: z.array(MatchPokemonPerfSchema),
});

export const StandingRowSchema = z.object({
  rank: z.number().int().positive(),
  coachId: z.number().int().positive(),
  points: z.number().int().nonnegative().default(0),
  wins: z.number().int().nonnegative(),
  losses: z.number().int().nonnegative(),
  gamesWon: z.number().int().nonnegative().default(0),
  gamesLost: z.number().int().nonnegative().default(0),
  diff: z.number().int(),
  sos: z.number().nonnegative().default(0),
  streak: z.string(),
});

export const LeagueDataSchema = z.object({
  league: LeagueSchema,
  currentWeek: z.number().int().positive(),
  isBreakWeek: z.boolean().default(false),
  coaches: z.array(CoachSchema).min(1),
  draftPool: z.array(DraftPoolEntrySchema).default([]),
  picks: z.array(PickSchema),
  rosters: z.record(z.string(), z.array(PickSchema)),
  droppedByCoach: z.record(z.string(), z.array(z.string())),
  matches: z.array(MatchSchema),
  transactions: z.array(TransactionSchema),
  pokemonStats: z.array(PokemonStatSchema),
  matchDetails: z.array(MatchDetailSchema),
  weeklyStandings: z.record(z.string(), z.array(StandingRowSchema)),
  source: z.enum(["google-sheets", "fixture"]),
  updatedAt: z.string(),
});

export type League = z.infer<typeof LeagueSchema>;
export type Coach = z.infer<typeof CoachSchema>;
export type DraftPoolEntry = z.infer<typeof DraftPoolEntrySchema>;
export type BaseStats = z.infer<typeof BaseStatsSchema>;
export type PokemonRef = z.infer<typeof PokemonRefSchema>;
export type Pick = z.infer<typeof PickSchema>;
export type Match = z.infer<typeof MatchSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type PokemonStat = z.infer<typeof PokemonStatSchema>;
export type MatchPokemonPerf = z.infer<typeof MatchPokemonPerfSchema>;
export type MatchDetail = z.infer<typeof MatchDetailSchema>;
export type StandingRow = z.infer<typeof StandingRowSchema>;
export type WeeklyStandings = Record<number, StandingRow[]>;
export type LeagueData = z.infer<typeof LeagueDataSchema>;
