import type { APIRoute } from 'astro';
import { normaliseEmail, isValidEmail } from '../../lib/email';
import { getVote, isChoir, json, readJson } from '../../lib/server';
import type { LookupResponse } from '../../lib/tiers';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await readJson(request);
  const email = normaliseEmail(body?.email);
  if (!isValidEmail(email)) return json({ error: 'Invalid email' }, 400);

  const vote = await getVote(email);
  const response: LookupResponse = {
    exists: !!vote,
    name: vote?.name ?? null,
    ranking: vote?.ranking ?? null,
    isChoir: isChoir(email),
  };
  return json(response);
};
