export const TIERS = ['S', 'A', 'B', 'C', 'D', 'F'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_SCORES: Record<Tier, number> = { S: 10, A: 7, B: 4, C: 2, D: 0, F: -3 };

export function isTier(value: unknown): value is Tier {
  return typeof value === 'string' && (TIERS as readonly string[]).includes(value);
}

/**
 * Consensus cut-offs: the lowest mean score that earns each tier, highest first.
 * Anything below the last cut-off is F.
 */
export const TIER_CUTOFFS: ReadonlyArray<readonly [Tier, number]> = [
  ['S', 7],
  ['A', 5.2],
  ['B', 4],
  ['C', 2.5],
  ['D', 0],
];

/** Consensus tier for a mean score. Pass the unrounded mean, not the one-decimal display value. */
export function tierForMean(mean: number): Tier {
  for (const [tier, min] of TIER_CUTOFFS) if (mean >= min) return tier;
  return 'F';
}

export type Ranking = Record<string, Tier>;

export interface ResultRow {
  id: string;
  mean: number;
  tier: Tier;
}

export interface ResultsResponse {
  voters: number;
  movements: ResultRow[];
}

export interface LookupResponse {
  exists: boolean;
  name: string | null;
  ranking: Ranking | null;
  isChoir: boolean;
}
