import type { APIRoute } from 'astro';
import { normaliseEmail, isValidEmail } from '../../lib/email';
import { computeResults, getVote, isChoir, json } from '../../lib/server';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const email = normaliseEmail(url.searchParams.get('email'));
  const group = url.searchParams.get('group') === 'choir' ? 'choir' : 'all';

  if (!isValidEmail(email)) return json({ error: 'Forbidden' }, 403);
  if (!(await getVote(email))) return json({ error: 'Forbidden' }, 403);
  if (group === 'choir' && !isChoir(email)) return json({ error: 'Forbidden' }, 403);

  return json(await computeResults(group));
};
