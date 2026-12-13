import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Reveal an animated element immediately if a keyboard user focuses it or a descendant. */
export function attachFocusReveal(root: HTMLElement | null) {
  if (!root) return () => {};
  const onFocusIn = (e: FocusEvent) => {
    const target = e.target as HTMLElement | null;
    const revealEl = target?.closest<HTMLElement>('[data-reveal], [data-hero-line], [data-hero-card]');
    if (revealEl && parseFloat(getComputedStyle(revealEl).opacity) < 1) {
      gsap.set(revealEl, { opacity: 1, y: 0, clearProps: 'transform' });
    }
  };
  root.addEventListener('focusin', onFocusIn);
  return () => root.removeEventListener('focusin', onFocusIn);
}

export { gsap, ScrollTrigger };
