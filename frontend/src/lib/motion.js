import { useLayoutEffect } from "react";
import { gsap } from "gsap";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * GSAP entrance animation scoped to a ref. Animates elements matching
 * `selector` inside the scope with a soft rise + fade stagger.
 * Transform/opacity only, and a no-op for reduced-motion users.
 * Re-runs when `deps` change (e.g. language switch re-renders content).
 */
export function useGsapEntrance(scopeRef, selector = "[data-animate]", deps = []) {
  useLayoutEffect(() => {
    if (!scopeRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const targets = gsap.utils.toArray(selector);
      if (!targets.length) return;
      gsap.fromTo(
        targets,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.07,
          clearProps: "transform,opacity",
        }
      );
    }, scopeRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Animated number counter driven by GSAP; returns nothing, writes text. */
export function animateCounter(el, target, format) {
  if (!el) return;
  if (prefersReducedMotion() || !Number.isFinite(target)) {
    el.textContent = format(target);
    return;
  }
  const state = { value: 0 };
  gsap.to(state, {
    value: target,
    duration: 0.9,
    ease: "power2.out",
    onUpdate: () => {
      el.textContent = format(state.value);
    },
  });
}

export { gsap };
