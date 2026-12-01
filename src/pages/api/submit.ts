import type { APIRoute } from 'astro';
import { movementIds } from '../../data/movements';
import { normaliseEmail, isValidEmail } from '../../lib/email';
import { json, readJson, saveVote } from '../../lib/server';
import { isTier, type Ranking } from '../../lib/tiers';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await readJson(request);
  const email = normaliseEmail(body?.email);
  if (!isValidEmail(email)) return json({ error: 'Invalid email' }, 400);

  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 100) : '';
  if (!name) return json({ error: 'Name is required' }, 400);

  const input = body?.ranking;
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return json({ error: 'Ranking is required' }, 400);
  }
  const entries = input as Record<string, unknown>;
  const known = new Set(movementIds);
  if (Object.keys(entries).some((id) => !known.has(id))) {
    return json({ error: 'Unknown movement' }, 400);
  }

  const ranking: Ranking = {};
  for (const id of movementIds) {
    const tier = entries[id];
    if (!isTier(tier)) return json({ error: 'Every movement must be placed in a valid tier' }, 400);
    ranking[id] = tier;
  }

  await saveVote(email, name, ranking);
  return json({ ok: true });
};
