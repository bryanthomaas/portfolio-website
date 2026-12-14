import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function useLenisGsap() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    // Let touch devices use native hardware-composited momentum scrolling
    if (prefersReduced || isCoarsePointer) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.092,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToSection = useCallback((selectorOrTop: string | number) => {
    if (typeof selectorOrTop === 'number') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(selectorOrTop, { duration: 1.25 });
      } else {
        window.scrollTo({ top: selectorOrTop, behavior: 'smooth' });
      }
      return;
    }

    if (selectorOrTop === '#hero') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.25 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const el = document.querySelector<HTMLElement>(selectorOrTop);
    if (!el) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -88, duration: 1.3 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return { scrollToSection };
}
