import type { APIRoute } from 'astro';
import { normaliseEmail, isValidEmail } from '../../lib/email';
import { getVote, isChoir, json, readJson, saveName } from '../../lib/server';
import type { LookupResponse } from '../../lib/tiers';

export const prerender = false;

/**
 * Returns the voter's saved ranking. When a name is sent (the sign-in form), it also
 * records that name: an existing voter's name is updated, a new voter is created.
 */
export const POST: APIRoute = async ({ request }) => {
  const body = await readJson(request);
  const email = normaliseEmail(body?.email);
  if (!isValidEmail(email)) return json({ error: 'Invalid email' }, 400);

  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 100) : '';
  if (name) await saveName(email, name);

  const vote = await getVote(email);
  const response: LookupResponse = {
    exists: !!vote,
    name: name || vote?.name || null,
    ranking: vote?.ranking ?? null,
    isChoir: isChoir(email),
  };
  return json(response);
};
