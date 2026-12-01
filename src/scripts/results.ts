import { movements } from '../data/movements';
import type { ResultsResponse } from '../lib/tiers';
import { lookup, session } from './session';
import { canPlay, toggle, warmUp } from './player';

type Group = 'all' | 'choir';

const byId = new Map(movements.map((m) => [m.id, m]));

function cardFor(id: string, mean: number): HTMLElement {
  const m = byId.get(id)!;
  const el = document.createElement('div');
  el.className = 'card';
  if (m.youtubeId) el.classList.add('cursor-pointer');
  else el.style.cursor = 'default';
  el.dataset.card = '';
  el.dataset.id = id;
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `${m.number} ${m.title}, ${mean.toFixed(1)}`);

  const img = document.createElement('img');
  img.src = m.image;
  img.alt = '';
  img.decoding = 'async';
  el.appendChild(img);

  const text = document.createElement('div');
  text.className = 'card-text';
  const num = document.createElement('span');
  num.className = 'card-number';
  num.textContent = m.number;
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = m.title;
  const score = document.createElement('div');
  score.className = 'card-mean';
  score.textContent = mean.toFixed(1);
  text.append(num, title);
  el.append(text, score);
  return el;
}

export async function initResults() {
  const section = document.getElementById('results')!;
  const errorEl = document.getElementById('error')!;
  const votersEl = document.getElementById('voters')!;
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-group]')];
  const rows = [...document.querySelectorAll<HTMLElement>('[data-result-tier]')];

  const email = session.email();
  if (!email) return window.location.replace('/');

  const cache = new Map<Group, ResultsResponse>();

  async function load(group: Group): Promise<ResultsResponse | null> {
    if (cache.has(group)) return cache.get(group)!;
    const res = await fetch(`/api/results?email=${encodeURIComponent(email!)}&group=${group}`);
    if (res.status === 403) {
      window.location.replace('/');
      return null;
    }
    if (!res.ok) throw new Error('Could not load results');
    const data: ResultsResponse = await res.json();
    cache.set(group, data);
    return data;
  }

  function render(data: ResultsResponse) {
    votersEl.textContent = `${data.voters} ${data.voters === 1 ? 'voter' : 'voters'}`;
    for (const row of rows) row.replaceChildren();
    const sorted = [...data.movements].sort((a, b) => b.mean - a.mean);
    for (const r of sorted) {
      rows.find((row) => row.dataset.resultTier === r.tier)?.appendChild(cardFor(r.id, r.mean));
    }
  }

  async function select(group: Group) {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.group === group));
    try {
      const data = await load(group);
      if (data) render(data);
    } catch (err) {
      errorEl.textContent = err instanceof Error ? err.message : 'Could not load results';
      errorEl.hidden = false;
    }
  }

  try {
    const info = await lookup(email);
    if (!info.exists) return window.location.replace('/');
    tabs.find((t) => t.dataset.group === 'choir')!.hidden = !info.isChoir;
    const data = await load('all');
    if (!data) return;
    render(data);
    section.hidden = false;
    warmUp();
  } catch {
    errorEl.textContent = 'Something went wrong. Please try again.';
    errorEl.hidden = false;
    return;
  }

  for (const t of tabs) t.addEventListener('click', () => select(t.dataset.group as Group));

  section.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (card && canPlay(card.dataset.id!)) toggle(card.dataset.id!);
  });
  section.addEventListener('keydown', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (card && (e.key === 'Enter' || e.key === ' ') && canPlay(card.dataset.id!)) {
      e.preventDefault();
      toggle(card.dataset.id!);
    }
  });
}
