import Sortable from 'sortablejs';
import { movementIds } from '../data/movements';
import { normaliseEmail, isValidEmail } from '../lib/email';
import { isTier, type Ranking } from '../lib/tiers';
import { lookup, session } from './session';
import { canPlay, play, pause, stop, warmUp } from './player';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const order = new Map(movementIds.map((id, i) => [id, i]));
const TOTAL = movementIds.length;

export function initRanking() {
  const stepSignin = $('step-signin');
  const stepBoard = $('step-board');
  const errorEl = $('error');
  const pool = $('pool');
  const submitBtn = $<HTMLButtonElement>('submit');
  const statusEl = $('status');
  const resultsLink = $('results-link');
  const nameInput = $<HTMLInputElement>('name');
  const emailInput = $<HTMLInputElement>('email');

  let email = '';
  let name = '';

  function show(step: HTMLElement) {
    for (const s of [stepSignin, stepBoard]) s.hidden = s !== step;
    errorEl.hidden = true;
    if (step === stepSignin) (nameInput.value ? emailInput : nameInput).focus();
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

  const unplaced = () => [...pool.querySelectorAll<HTMLElement>('[data-card]')];
  let saving = false;

  function updateSubmit() {
    const left = unplaced().length;
    const complete = left === 0;
    // Stays clickable while incomplete so a tap can point at the unplaced cards.
    submitBtn.setAttribute('aria-disabled', String(!complete || saving));
    submitBtn.textContent = complete ? 'Submit' : `${TOTAL - left} of ${TOTAL} placed`;
    pool.classList.toggle('is-empty', complete); // phone: strip collapses, tiers expand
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

  /** Flash the cards still to place and bring the first into view. */
  function nudgeUnplaced() {
    const left = unplaced();
    if (!left.length) return;
    for (const card of left) {
      card.classList.remove('is-nudged');
      void card.offsetWidth; // restart the animation
      card.classList.add('is-nudged');
      card.addEventListener('animationend', () => card.classList.remove('is-nudged'), { once: true });
    }
    const first = left[0];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pool.scrollTo({
      left: first.offsetLeft - pool.offsetLeft - 4,
      top: first.offsetTop - pool.offsetTop - 8,
      behavior: reduce ? 'auto' : 'smooth',
    });
  }

  // ---- Selection (tap to place) ----

  let selected: HTMLElement | null = null;

  function select(card: HTMLElement | null) {
    selected?.classList.remove('is-selected');
    selected = card;
    selected?.classList.add('is-selected');
    stepBoard.classList.toggle('placing', !!selected);
    // The pool is only a target for cards that are already in a tier.
    stepBoard.classList.toggle('placing-from-tier', !!selected && selected.parentElement !== pool);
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

  // Last pointer position during a drag, so a drop on a tier letter can count for its row.
  let pointer = { x: 0, y: 0 };
  let labelRow: HTMLElement | null = null;

  function rowLabelAt(x: number, y: number): HTMLElement | null {
    const el = document.elementFromPoint(x, y);
    return el?.closest<HTMLElement>('.tier-label')?.closest<HTMLElement>('[data-tier-row]') ?? null;
  }

  function trackPointer(x: number, y: number) {
    pointer = { x, y };
    const row = rowLabelAt(x, y);
    if (row === labelRow) return;
    labelRow?.classList.remove('is-drop-target');
    labelRow = row;
    labelRow?.classList.add('is-drop-target');
  }

  const onPointerMove = (e: PointerEvent) => trackPointer(e.clientX, e.clientY);
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) trackPointer(t.clientX, t.clientY);
  };

  const sortableOptions: Sortable.Options = {
    group: 'tiers',
    animation: 150,
    delay: 180,
    delayOnTouchOnly: true,
    touchStartThreshold: 4,
    forceFallback: true,
    fallbackTolerance: 3,
    fallbackOnBody: true,
    emptyInsertThreshold: 20,
    scroll: true,
    scrollSensitivity: 80,
    scrollSpeed: 15,
    bubbleScroll: true,
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    fallbackClass: 'sortable-fallback',
    onChoose: (evt) => {
      // Picked up: on touch this fires only after the hold delay.
      if ((evt as Sortable.SortableEvent & { originalEvent?: Event }).originalEvent?.type !== 'mousedown') {
        navigator.vibrate?.(10);
      }
    },
    onStart: () => {
      dragging = true;
      select(null);
      document.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('touchmove', onTouchMove, { passive: true });
    },
    onEnd: (evt) => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('touchmove', onTouchMove);
      const row = rowLabelAt(pointer.x, pointer.y) ?? labelRow;
      labelRow?.classList.remove('is-drop-target');
      labelRow = null;
      if (row) row.querySelector<HTMLElement>('[data-tier]')!.appendChild(evt.item);
      if (evt.from === pool && evt.item.parentElement === pool) sortPool();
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
    // The whole row counts, tier letter included.
    const row = target.closest<HTMLElement>('[data-tier-row]');
    if (row) return place(row.querySelector<HTMLElement>('[data-tier]')!);
    if (target.closest('#pool') && selected.parentElement !== pool) place(pool);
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

  submitBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (saving) return;
    const ranking = currentRanking();
    if (Object.keys(ranking).length !== TOTAL) return nudgeUnplaced();
    saving = true;
    updateSubmit();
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
      saving = false;
      updateSubmit();
    }
  });

  // ---- Sign-in ----

  async function begin(candidate: string, typedName?: string) {
    email = candidate;
    try {
      const info = await lookup(email, typedName);
      name = typedName || info.name || session.name() || '';
      if (!name) {
        // Remembered email but no name on record: ask for both.
        emailInput.value = email;
        return show(stepSignin);
      }
      session.setEmail(email);
      session.setName(name);
      openBoard(info.ranking, info.exists);
    } catch {
      show(stepSignin);
      showError('Something went wrong. Please try again.');
    }
  }

  $('signin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const typedName = nameInput.value.trim();
    const value = normaliseEmail(emailInput.value);
    if (!typedName) {
      nameInput.focus();
      return showError('Please enter your name.');
    }
    if (!isValidEmail(value)) {
      emailInput.focus();
      return showError('Please enter a valid email.');
    }
    errorEl.hidden = true;
    begin(value, typedName);
  });

  $('sign-out').addEventListener('click', (e) => {
    e.preventDefault();
    stop();
    session.signOut();
    email = '';
    name = '';
    applyRanking(null);
    nameInput.value = '';
    emailInput.value = '';
    show(stepSignin);
  });

  const stored = session.email();
  if (stored) begin(stored);
  else show(stepSignin);
}
