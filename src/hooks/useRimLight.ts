import { useEffect } from 'react';
import type { MutableRefObject } from 'react';
import { computeCardRimGlow, computeVortexUniforms } from '../lib/storyMath';
import type { StoryMotionRef } from '../types/story';

export function useRimLight(
  scopeRef: MutableRefObject<HTMLElement | null>,
  motionRef: MutableRefObject<StoryMotionRef>
) {
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) return;
      const root = scopeRef.current;
      if (!root) return;

      const state = motionRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const u = computeVortexUniforms(state.scrollProgress, state.pointerX, state.pointerY);
      const vortexPxX = u.centerX * vw;
      const vortexPxY = (1 - u.centerY) * vh;

      const panels = root.querySelectorAll<HTMLElement>('.glass-panel');
      for (let i = 0; i < panels.length; i++) {
        const el = panels[i];
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60 || rect.right < -60 || rect.left > vw + 60) {
          continue;
        }
        const glow = computeCardRimGlow(rect, vortexPxX, vortexPxY, vw);
        el.style.setProperty('--rim-x', `${glow.rimXPercent.toFixed(1)}%`);
        el.style.setProperty('--rim-y', `${glow.rimYPercent.toFixed(1)}%`);
        el.style.setProperty('--rim-alpha', `${glow.rimAlpha}`);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scopeRef, motionRef]);
}
