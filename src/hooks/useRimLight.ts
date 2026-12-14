import { useEffect } from 'react';
import type { MutableRefObject } from 'react';
import { computeCardRimGlow, computeVortexUniforms } from '../lib/storyMath';
import type { StoryMotionRef } from '../types/story';

export function useRimLight(
  scopeRef: MutableRefObject<HTMLElement | null>,
  motionRef: MutableRefObject<StoryMotionRef>
) {
  useEffect(() => {
    if (
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;

    const flush = () => {
      rafId = 0;
      if (document.hidden) return;
      const state = motionRef.current;
      if (!state.introSettled) return;

      const root = scopeRef.current;
      if (!root) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const u = computeVortexUniforms(state.scrollProgress, state.pointerX, state.pointerY);
      const vortexPxX = u.centerX * vw;
      const vortexPxY = (1 - u.centerY) * vh;

      const panels = root.querySelectorAll<HTMLElement>('.glass-panel');
      const updates: { el: HTMLElement; x: string; y: string; a: string }[] = [];

      for (let i = 0; i < panels.length; i++) {
        const el = panels[i];
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60 || rect.right < -60 || rect.left > vw + 60) {
          continue;
        }
        const glow = computeCardRimGlow(rect, vortexPxX, vortexPxY, vw);
        updates.push({
          el,
          x: `${glow.rimXPercent.toFixed(1)}%`,
          y: `${glow.rimYPercent.toFixed(1)}%`,
          a: `${glow.rimAlpha}`,
        });
      }

      for (let i = 0; i < updates.length; i++) {
        const item = updates[i];
        item.el.style.setProperty('--rim-x', item.x);
        item.el.style.setProperty('--rim-y', item.y);
        item.el.style.setProperty('--rim-alpha', item.a);
      }
    };

    // Event-driven rAF coalescing so idle CPU cost is zero when the visitor is not scrolling or moving the pointer
    const schedule = () => {
      if (rafId !== 0 || !motionRef.current.introSettled) return;
      rafId = window.requestAnimationFrame(flush);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pointermove', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pointermove', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [scopeRef, motionRef]);
}
