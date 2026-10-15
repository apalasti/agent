import { useLayoutEffect, useRef, type RefObject } from "react";

const USER_SCROLL_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
const GIVE_UP_MS = 5000;

/**
 * Scrolls `scroller` to `target` and holds it there while patches load in and the content grows
 * tall enough, until it gets there, the user scrolls, or it gives up. The returned ref is true meanwhile.
 */
export function useRestoredScroll(scroller: RefObject<HTMLElement | null>, target: number): RefObject<boolean> {
  const restoring = useRef(target > 0);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null || !restoring.current) return;
    const observer = new ResizeObserver(() => apply());
    const timer = setTimeout(() => stop(), GIVE_UP_MS);
    function stop() {
      restoring.current = false;
      observer.disconnect();
      clearTimeout(timer);
      for (const name of USER_SCROLL_EVENTS) element!.removeEventListener(name, stop);
    }
    function apply() {
      element!.scrollTop = target;
      if (Math.abs(element!.scrollTop - target) < 1) stop();
    }
    for (const name of USER_SCROLL_EVENTS) element.addEventListener(name, stop, { passive: true });
    for (const child of Array.from(element.children)) observer.observe(child);
    apply();
    return stop;
    // Once, on mount: a later `target` is this panel's own save, not a place to go back to.
  }, []);
  return restoring;
}
