import { normaliseEmail } from '../lib/email';
import type { LookupResponse } from '../lib/tiers';

const EMAIL_KEY = 'messiah:email';
const NAME_KEY = 'messiah:name';

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function set(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

export const session = {
  email: () => normaliseEmail(get(EMAIL_KEY)) || null,
  setEmail: (email: string) => set(EMAIL_KEY, normaliseEmail(email)),
  name: () => get(NAME_KEY),
  setName: (name: string) => set(NAME_KEY, name),
  signOut() {
    set(EMAIL_KEY, null);
    set(NAME_KEY, null);
  },
};

/** Pass a name to record it (sign-in); omit it to just read. */
export async function lookup(email: string, name?: string): Promise<LookupResponse> {
  const res = await fetch('/api/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(name ? { email, name } : { email }),
  });
  if (!res.ok) throw new Error(`Lookup failed (${res.status})`);
  return res.json();
}
