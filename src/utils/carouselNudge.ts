export const NUDGE_RESET_MS = 24 * 60 * 60 * 1000; // 24 timer
export const NUDGE_INITIAL_DELAY_MS = 1100; // 1.1s pause før nudge
export const NUDGE_DURATION_MS = 1260;

export const NUDGE_KEYS = {
  workCarousel: 'st_work_carousel_nudge_seen_at',
  projectHeroCarousel: 'st_project_carousel_nudge_seen_at',
  projectInlineCarousel: 'st_project_inline_carousel_nudge_seen_at',
} as const;

export function hasSeenNudgeRecently(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return false;
    return Date.now() - timestamp < NUDGE_RESET_MS;
  } catch {
    return false;
  }
}

export function markNudgeSeen(key: string): void {
  try {
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    // ignorer lagringsfeil
  }
}

/**
 * Spiller en identisk, myk nudge-animasjon oppover på et karusell-wrapper-element
 * via Web Animations API (0px -> -42px opp -> kort pause -> 0px).
 */
export function playCarouselNudge(wrapper: HTMLElement): Animation | null {
  if (typeof wrapper.animate !== 'function') return null;
  return wrapper.animate(
    [
      {
        transform: 'translate3d(0px, 0px, 0)',
        offset: 0,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      {
        transform: 'translate3d(0px, -42px, 0)',
        offset: 0.38,
        easing: 'linear',
      },
      {
        transform: 'translate3d(0px, -42px, 0)',
        offset: 0.49,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      {
        transform: 'translate3d(0px, 0px, 0)',
        offset: 1,
      },
    ],
    {
      duration: NUDGE_DURATION_MS,
      fill: 'none',
    }
  );
}
