import Sortable from 'sortablejs';
import { movementIds } from '../data/movements';
import { normaliseEmail, isValidEmail } from '../lib/email';
import { isTier, type Ranking } from '../lib/tiers';
import { lookup, session } from './session';
import { canPlay, play, pause, stop, warmUp } from './player';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const order = new Map(movementIds.map((id, i) => [id, i]));

export function initRanking() {
  const stepEmail = $('step-email');
  const stepName = $('step-name');
  const stepBoard = $('step-board');
  const errorEl = $('error');
  const pool = $('pool');
  const submitBtn = $<HTMLButtonElement>('submit');
  const statusEl = $('status');
  const resultsLink = $('results-link');

  let email = '';
  let name = '';

  function show(step: HTMLElement) {
    for (const s of [stepEmail, stepName, stepBoard]) s.hidden = s !== step;
    errorEl.hidden = true;
    if (step === stepEmail) $<HTMLInputElement>('email').focus();
    if (step === stepName) $<HTMLInputElement>('name').focus();
  }

  function showError(message: string) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  // ---- Board ----

  const cards = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => cards.set(el.dataset.id!, el));
  const tierLists = [...document.querySelectorAll<HTMLElement>('[data-tier]')];

  function sortPool() {
    const items = [...pool.children] as HTMLElement[];
    items.sort((a, b) => order.get(a.dataset.id!)! - order.get(b.dataset.id!)!);
    items.forEach((el) => pool.appendChild(el));
  }

  function updateSubmit() {
    const empty = pool.querySelectorAll('[data-card]').length === 0;
    submitBtn.disabled = !empty;
    pool.classList.toggle('is-empty', empty); // phone: strip collapses, tiers expand
  }

  function applyRanking(ranking: Ranking | null) {
    select(null);
    for (const id of movementIds) {
      const tier = ranking?.[id];
      const target = tier && isTier(tier) ? tierLists.find((l) => l.dataset.tier === tier) : pool;
      target?.appendChild(cards.get(id)!);
    }
    updateSubmit();
  }

  function currentRanking(): Ranking {
    const ranking: Ranking = {};
    for (const list of tierLists) {
      const tier = list.dataset.tier!;
      if (!isTier(tier)) continue;
      list.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => (ranking[el.dataset.id!] = tier));
    }
    return ranking;
  }

  // ---- Selection (tap to place) ----

  let selected: HTMLElement | null = null;

  function select(card: HTMLElement | null) {
    selected?.classList.remove('is-selected');
    selected = card;
    selected?.classList.add('is-selected');
    stepBoard.classList.toggle('placing', !!selected);
  }

  function place(target: HTMLElement) {
    if (!selected) return;
    target.appendChild(selected);
    if (target === pool) sortPool();
    select(null); // audio keeps playing
    statusEl.textContent = '';
    updateSubmit();
  }

  // ---- Drag and drop ----

  let dragging = false;
  let lastDragEnd = 0;
  const recentlyDragged = () => dragging || Date.now() - lastDragEnd < 400;

  const sortableOptions: Sortable.Options = {
    group: 'tiers',
    animation: 150,
    delay: 180,
    delayOnTouchOnly: true,
    touchStartThreshold: 5,
    emptyInsertThreshold: 20,
    scroll: true,
    scrollSensitivity: 80,
    scrollSpeed: 15,
    bubbleScroll: true,
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    onStart: () => {
      dragging = true;
    },
    onEnd: () => {
      dragging = false;
      lastDragEnd = Date.now();
      statusEl.textContent = '';
      updateSubmit();
    },
  };

  for (const list of tierLists) Sortable.create(list, sortableOptions);
  Sortable.create(pool, { ...sortableOptions, sort: false, onAdd: sortPool });

  // ---- Taps ----

  function tapCard(card: HTMLElement) {
    const id = card.dataset.id!;
    if (selected === card) {
      pause();
      select(null);
    } else {
      select(card);
      if (canPlay(id)) play(id);
    }
  }

  function tap(target: HTMLElement) {
    if (recentlyDragged()) return;
    const card = target.closest<HTMLElement>('[data-card]');
    if (card) return tapCard(card);
    if (!selected) return;
    const row = target.closest<HTMLElement>('[data-tier-row]');
    if (row) return place(row.querySelector<HTMLElement>('[data-tier]')!);
    if (target.closest('#pool')) place(pool);
  }

  stepBoard.addEventListener('click', (e) => tap(e.target as HTMLElement));
  stepBoard.addEventListener('keydown', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (card && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      tapCard(card);
    }
  });

  function openBoard(ranking: Ranking | null, submitted: boolean) {
    $('who').textContent = email;
    resultsLink.hidden = !submitted;
    applyRanking(ranking);
    show(stepBoard);
    warmUp();
  }

  submitBtn.addEventListener('click', async () => {
    const ranking = currentRanking();
    if (Object.keys(ranking).length !== movementIds.length) return;
    submitBtn.disabled = true;
    statusEl.textContent = 'Saving…';
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, ranking }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Could not save');
      stop();
      window.location.href = '/results';
    } catch (err) {
      statusEl.textContent = err instanceof Error ? err.message : 'Could not save';
      updateSubmit();
    }
  });

  // ---- Sign-in ----

  async function begin(candidate: string) {
    email = candidate;
    try {
      const info = await lookup(email);
      session.setEmail(email);
      if (info.exists) {
        name = info.name ?? '';
        session.setName(name);
        openBoard(info.ranking, true);
      } else {
        const saved = session.name();
        if (saved) {
          name = saved;
          openBoard(null, false);
        } else show(stepName);
      }
    } catch {
      show(stepEmail);
      showError('Something went wrong. Please try again.');
    }
  }

  $('email-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const value = normaliseEmail($<HTMLInputElement>('email').value);
    if (!isValidEmail(value)) return showError('Please enter a valid email.');
    session.setName('');
    begin(value);
  });

  $('name-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const value = $<HTMLInputElement>('name').value.trim();
    if (!value) return;
    name = value;
    session.setName(name);
    openBoard(null, false);
  });

  $('sign-out').addEventListener('click', (e) => {
    e.preventDefault();
    stop();
    session.signOut();
    email = '';
    name = '';
    applyRanking(null);
    $<HTMLInputElement>('email').value = '';
    $<HTMLInputElement>('name').value = '';
    show(stepEmail);
  });

  const stored = session.email();
  if (stored) begin(stored);
  else show(stepEmail);
}
