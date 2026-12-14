import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollToOptions {
  readonly immediate?: boolean;
}

export function useLenisGsap() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReduced || isCoarsePointer) {
      return;
    }

    // Subtle, snappy smooth scroll (~120ms glide) without heavy drift
    const lenis = new Lenis({
      lerp: 0.165,
      smoothWheel: true,
      wheelMultiplier: 1.0,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToSection = useCallback(
    (selectorOrTop: string | number, options?: ScrollToOptions) => {
      const immediate = Boolean(options?.immediate);
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = immediate || prefersReduced ? 'auto' : 'smooth';

      if (typeof selectorOrTop === 'number') {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(selectorOrTop, {
            immediate,
            duration: immediate ? 0 : 0.9,
          });
        } else {
          window.scrollTo({ top: selectorOrTop, behavior });
        }
        return;
      }

      if (selectorOrTop === '#hero') {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, {
            immediate,
            duration: immediate ? 0 : 0.9,
          });
        } else {
          window.scrollTo({ top: 0, behavior });
        }
        return;
      }

      const el = document.querySelector<HTMLElement>(selectorOrTop);
      if (!el) return;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(el, {
          offset: -84,
          immediate,
          duration: immediate ? 0 : 0.95,
        });
      } else {
        const targetTop = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 84);
        window.scrollTo({ top: targetTop, behavior });
      }
    },
    []
  );

  return { scrollToSection };
}
