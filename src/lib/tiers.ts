export const TIERS = ['S', 'A', 'B', 'C', 'D', 'F'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_SCORES: Record<Tier, number> = { S: 10, A: 7, B: 4, C: 2, D: 0, F: -3 };

export function isTier(value: unknown): value is Tier {
  return typeof value === 'string' && (TIERS as readonly string[]).includes(value);
}

/** Consensus tier for a mean score. */
export function tierForMean(mean: number): Tier {
  if (mean >= 8.5) return 'S';
  if (mean >= 5.5) return 'A';
  if (mean >= 3) return 'B';
  if (mean >= 1) return 'C';
  if (mean >= -1.5) return 'D';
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
