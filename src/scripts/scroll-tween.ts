// Programmatic horizontal scrolling for scroll-snap containers.
//
// Native `scrollTo({ behavior: "smooth" })` silently no-ops on containers
// with `scroll-snap-type: mandatory` in Chrome, so instead the snap is
// briefly disabled and scrollLeft is tweened by hand — which also gives all
// carousels/lightboxes on the site the same easing.

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

const activeTweens = new WeakMap<HTMLElement, number>();

/**
 * True while a tween is driving this element's scrollLeft. Lets scroll
 * listeners tell the tween's own scroll events apart from the user's, so they
 * don't read a half-finished position as the settled one.
 */
export function isScrollTweening(el: HTMLElement) {
  return activeTweens.has(el);
}

// Stop the animation without touching scroll-snap-type. Chaining tweens must
// not pass through a snap-enabled state: re-enabling mandatory snap mid-flight
// lets the browser teleport the container to the nearest snap point at the
// next style recalc, which reads as a jump between two key presses.
function stopTween(el: HTMLElement) {
  const frame = activeTweens.get(el);
  if (frame === undefined) return;
  cancelAnimationFrame(frame);
  activeTweens.delete(el);
}

/** Cancel a running tween (e.g. when the user starts scrolling themselves). */
export function cancelScrollTween(el: HTMLElement) {
  if (!activeTweens.has(el)) return;
  stopTween(el);
  el.style.scrollSnapType = "";
}

/** Tween el.scrollLeft to `to`. Jumps instantly under prefers-reduced-motion.
 * `onSettle` runs once the tween lands, and is dropped if it is cancelled or
 * replaced first. */
export function tweenScrollLeft(el: HTMLElement, to: number, duration = 600, onSettle?: () => void) {
  stopTween(el);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.style.scrollSnapType = "";
    el.scrollLeft = to;
    onSettle?.();
    return;
  }

  // Disable snap before reading scrollLeft: the read forces a style recalc,
  // and it must not happen while mandatory snap could still move the
  // container under us.
  el.style.scrollSnapType = "none";
  const from = el.scrollLeft;
  let last = performance.now();
  let elapsed = 0;

  const step = (now: number) => {
    // Advance by clamped frame deltas rather than wall-clock time: a stalled
    // main thread (image decode, layout) then pauses the animation instead of
    // leaping it most of the way to the target in one frame.
    elapsed += Math.min(now - last, 1000 / 30);
    last = now;
    const progress = Math.min(1, elapsed / duration);
    el.scrollLeft = from + (to - from) * easeOutCubic(progress);
    if (progress < 1) {
      activeTweens.set(el, requestAnimationFrame(step));
    } else {
      activeTweens.delete(el);
      // Restore snap a frame after the final position has been committed, so
      // re-enabling it finds the container already on a snap point and has
      // nothing to correct. Skipped if a new tween has started meanwhile.
      requestAnimationFrame(() => {
        if (activeTweens.has(el)) return;
        el.style.scrollSnapType = "";
        onSettle?.();
      });
    }
  };
  activeTweens.set(el, requestAnimationFrame(step));
}
