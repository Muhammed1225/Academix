import { useEffect, type RefObject } from 'react';

import { sendReadingTime } from './contentService';

const MIN_SECONDS = 3;
/** Someone who stopped scrolling this long ago has probably left the screen. */
const MAX_SECONDS = 600;

/**
 * Measures how long a post is really in view (at least half of it, or filling half of the screen, in a visible tab)
 * and reports it when the reader moves on. The feed learns interests from it.
 */
export function useReadingTime(ref: RefObject<HTMLElement>, postId: string, enabled: boolean) {
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || !('IntersectionObserver' in window)) return undefined;
    let total = 0;
    let reported = 0;
    let startedAt: number | null = null;
    let inView = false;

    const pause = () => {
      if (startedAt === null) return;
      total += (performance.now() - startedAt) / 1000;
      startedAt = null;
      const seconds = Math.min(MAX_SECONDS, Math.floor(total));
      if (seconds >= MIN_SECONDS && seconds > reported) {
        reported = seconds;
        sendReadingTime(postId, seconds);
      }
    };
    const update = () => {
      if (inView && document.visibilityState === 'visible') startedAt ??= performance.now();
      else pause();
    };
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      const screen = entry.rootBounds?.height ?? window.innerHeight;
      inView = entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= screen / 2;
      update();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1] });

    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pagehide', pause);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pagehide', pause);
      pause();
    };
  }, [ref, postId, enabled]);
}
