import { movements, movementIds } from '../data/movements';
import type { Ranking, ResultsResponse, Tier } from '../lib/tiers';
import { lookup, session } from './session';
import { canPlay, toggle, warmUp } from './player';

type Tab = 'me' | 'everyone' | 'choir';
const TABS: Tab[] = ['me', 'everyone', 'choir'];
const GROUP: Record<Exclude<Tab, 'me'>, 'all' | 'choir'> = { everyone: 'all', choir: 'choir' };

const byId = new Map(movements.map((m) => [m.id, m]));

function cardFor(id: string, mean: number | null): HTMLElement {
  const m = byId.get(id)!;
  const el = document.createElement('div');
  el.className = 'card';
  el.style.cursor = m.youtubeId ? 'pointer' : 'default';
  el.dataset.card = '';
  el.dataset.id = id;
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', mean === null ? `${m.number} ${m.title}` : `${m.number} ${m.title}, ${mean.toFixed(1)}`);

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
  const short = document.createElement('span');
  short.className = 'card-short';
  short.textContent = m.shortTitle;
  text.append(num, title, short);
  el.appendChild(text);

  if (mean !== null) {
    const score = document.createElement('div');
    score.className = 'card-mean';
    score.textContent = mean.toFixed(1);
    el.appendChild(score);
  }
  return el;
}

export async function initResults() {
  const section = document.getElementById('results')!;
  const errorEl = document.getElementById('error')!;
  const votersEl = document.getElementById('voters')!;
  const tabEls = [...document.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const rows = [...document.querySelectorAll<HTMLElement>('[data-result-tier]')];

  const email = session.email();
  if (!email) return window.location.replace('/');

  const cache = new Map<'all' | 'choir', ResultsResponse>();
  let myRanking: Ranking = {};
  let choirAllowed = false;

  async function load(group: 'all' | 'choir'): Promise<ResultsResponse | null> {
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

  function rowFor(tier: Tier) {
    return rows.find((row) => row.dataset.resultTier === tier);
  }

  function renderMine() {
    votersEl.hidden = true;
    for (const row of rows) row.replaceChildren();
    for (const id of movementIds) {
      const tier = myRanking[id];
      if (tier) rowFor(tier)?.appendChild(cardFor(id, null));
    }
  }

  function renderConsensus(data: ResultsResponse) {
    votersEl.hidden = false;
    votersEl.textContent = `${data.voters} ${data.voters === 1 ? 'voter' : 'voters'}`;
    for (const row of rows) row.replaceChildren();
    const sorted = [...data.movements].sort((a, b) => b.mean - a.mean);
    for (const r of sorted) rowFor(r.tier)?.appendChild(cardFor(r.id, r.mean));
  }

  function tabFromHash(): Tab {
    const hash = window.location.hash.slice(1) as Tab;
    if (!TABS.includes(hash)) return 'everyone';
    if (hash === 'choir' && !choirAllowed) return 'everyone';
    return hash;
  }

  let current: Tab | null = null;

  async function select(tab: Tab) {
    current = tab;
    for (const t of tabEls) {
      const on = t.dataset.tab === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    document.getElementById('panel')!.setAttribute('aria-labelledby', `tab-${tab}`);
    errorEl.hidden = true;
    try {
      if (tab === 'me') return renderMine();
      const data = await load(GROUP[tab]);
      if (data && current === tab) renderConsensus(data);
    } catch (err) {
      errorEl.textContent = err instanceof Error ? err.message : 'Could not load results';
      errorEl.hidden = false;
    }
  }

  try {
    const info = await lookup(email);
    if (!info.exists) return window.location.replace('/');
    myRanking = info.ranking ?? {};
    choirAllowed = info.isChoir;
    tabEls.find((t) => t.dataset.tab === 'choir')!.hidden = !choirAllowed;
    await select(tabFromHash());
    section.hidden = false;
    warmUp();
  } catch {
    errorEl.textContent = 'Something went wrong. Please try again.';
    errorEl.hidden = false;
    return;
  }

  for (const t of tabEls) {
    t.addEventListener('click', () => {
      const tab = t.dataset.tab as Tab;
      history.replaceState(null, '', `#${tab}`);
      select(tab);
    });
  }
  window.addEventListener('hashchange', () => select(tabFromHash()));

  // Arrow keys move between visible tabs.
  document.getElementById('tabs')!.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const visible = tabEls.filter((t) => !t.hidden);
    const i = visible.findIndex((t) => t.dataset.tab === current);
    const next = visible[(i + (e.key === 'ArrowRight' ? 1 : visible.length - 1)) % visible.length];
    next.focus();
    next.click();
  });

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
