// Server-only helpers. Never import from client scripts.
import { Redis } from '@upstash/redis';
import { movementIds } from '../data/movements';
import { normaliseEmail } from './email';
import { TIER_SCORES, isTier, tierForMean, type Ranking, type ResultsResponse } from './tiers';

let client: Redis | null = null;

export function redis(): Redis {
  if (client) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Redis is not configured');
  client = new Redis({ url, token });
  return client;
}

export const voteKey = (email: string) => `vote:${email}`;
export const VOTERS_KEY = 'voters';

export function choirEmails(): Set<string> {
  return new Set(
    (process.env.CHOIR_EMAILS ?? '')
      .split(',')
      .map(normaliseEmail)
      .filter(Boolean),
  );
}

export function isChoir(email: string): boolean {
  return choirEmails().has(email);
}

interface VoteRecord {
  name: string;
  ranking: Ranking;
  updatedAt: string;
}

/** Upstash may auto-parse the stored JSON, so accept either form. */
function parseRanking(raw: unknown): Ranking | null {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object') return null;
  const ranking: Ranking = {};
  for (const [id, tier] of Object.entries(value as Record<string, unknown>)) {
    if (isTier(tier)) ranking[id] = tier;
  }
  return ranking;
}

export async function getVote(email: string): Promise<VoteRecord | null> {
  const data = await redis().hgetall<Record<string, unknown>>(voteKey(email));
  if (!data || !data.ranking) return null;
  const ranking = parseRanking(data.ranking);
  if (!ranking) return null;
  return { name: String(data.name ?? ''), ranking, updatedAt: String(data.updatedAt ?? '') };
}

export async function saveVote(email: string, name: string, ranking: Ranking): Promise<void> {
  const r = redis();
  const tx = r.multi();
  tx.hset(voteKey(email), { name, ranking: JSON.stringify(ranking), updatedAt: new Date().toISOString() });
  tx.sadd(VOTERS_KEY, email);
  await tx.exec();
}

/** Creates or renames a voter. Results only count voters who have submitted a ranking. */
export async function saveName(email: string, name: string): Promise<void> {
  await redis().hset(voteKey(email), { name });
}

export async function computeResults(group: 'all' | 'choir'): Promise<ResultsResponse> {
  const r = redis();
  let emails = await r.smembers(VOTERS_KEY);
  if (group === 'choir') {
    const choir = choirEmails();
    emails = emails.filter((e) => choir.has(e));
  }

  const rankings: Ranking[] = [];
  if (emails.length) {
    const pipe = r.pipeline();
    for (const email of emails) pipe.hget(voteKey(email), 'ranking');
    const raws = await pipe.exec<unknown[]>();
    for (const raw of raws) {
      const ranking = parseRanking(raw);
      if (ranking) rankings.push(ranking);
    }
  }

  const movements = movementIds.map((id) => {
    const scores = rankings.map((rk) => rk[id]).filter(isTier).map((t) => TIER_SCORES[t]);
    const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return { id, mean, tier: tierForMean(mean) };
  });

  return { voters: rankings.length, movements };
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
