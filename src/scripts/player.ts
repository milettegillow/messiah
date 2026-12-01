import { movements } from '../data/movements';

const CLIP_SECONDS = 30;

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

type State = { id: string; playing: boolean } | null;

let player: any = null;
let ready: Promise<any> | null = null;
let current: State = null;
let watch: number | undefined;

const byId = new Map(movements.map((m) => [m.id, m]));

function loadPlayer(): Promise<any> {
  if (ready) return ready;
  ready = new Promise((resolve) => {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText =
      'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0;pointer-events:none;overflow:hidden;';
    const mount = document.createElement('div');
    mount.id = 'yt-player';
    host.appendChild(mount);
    document.body.appendChild(host);

    const create = () => {
      player = new window.YT.Player('yt-player', {
        width: '2',
        height: '2',
        playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0 },
        events: {
          onReady: () => resolve(player),
          onStateChange: (e: any) => {
            if (e.data === window.YT.PlayerState.ENDED) stop();
          },
        },
      });
    };

    if (window.YT?.Player) create();
    else {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        create();
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
  return ready;
}

function render() {
  document.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => {
    const on = current?.id === el.dataset.id;
    el.classList.toggle('is-playing', !!(on && current?.playing));
    el.classList.toggle('is-paused', !!(on && !current?.playing));
  });
}

function startWatch() {
  stopWatch();
  watch = window.setInterval(() => {
    if (!current || !player) return;
    const m = byId.get(current.id);
    if (m && player.getCurrentTime?.() >= m.start + CLIP_SECONDS) stop();
  }, 250);
}

function stopWatch() {
  if (watch) window.clearInterval(watch);
  watch = undefined;
}

export function stop() {
  stopWatch();
  player?.pauseVideo?.();
  current = null;
  render();
}

export function canPlay(id: string): boolean {
  return !!byId.get(id)?.youtubeId;
}

/** Play a movement's clip, resuming if it is the paused one. No-op if already playing. */
export async function play(id: string) {
  const m = byId.get(id);
  if (!m?.youtubeId) return;

  if (current?.id === id) {
    if (!current.playing) {
      player?.playVideo();
      startWatch();
      current = { id, playing: true };
      render();
    }
    return;
  }

  current = { id, playing: true };
  render();
  const p = await loadPlayer();
  if (current?.id !== id) return; // switched while loading
  p.loadVideoById({ videoId: m.youtubeId, startSeconds: m.start, endSeconds: m.start + CLIP_SECONDS });
  startWatch();
}

export function pause() {
  if (!current?.playing) return;
  player?.pauseVideo?.();
  stopWatch();
  current = { id: current.id, playing: false };
  render();
}

/** Toggle playback for a movement: play, pause, resume or switch. */
export function toggle(id: string) {
  if (current?.id === id && current.playing) pause();
  else play(id);
}

/** Preload the API so the first tap starts quickly. */
export function warmUp() {
  if (movements.some((m) => m.youtubeId)) loadPlayer();
}
