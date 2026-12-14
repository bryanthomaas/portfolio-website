import { useEffect } from 'react';
import type { MutableRefObject } from 'react';
import { computeCardRimGlow, computeVortexUniforms } from '../lib/storyMath';
import type { StoryMotionRef } from '../types/story';

export function useRimLight(
  scopeRef: MutableRefObject<HTMLElement | null>,
  motionRef: MutableRefObject<StoryMotionRef>
) {
  useEffect(() => {
    // Skip dynamic rim-light writes on touch devices and reduced motion
    if (
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let lastScroll = -1;
    let lastPtrX = Number.NaN;
    let lastPtrY = Number.NaN;
    let lastW = 0;
    let lastH = 0;

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) return;

      const state = motionRef.current;
      if (state.introVeilOpaque || state.introMeadowHide > 0.5) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (
        Math.abs(state.scrollProgress - lastScroll) < 0.0004 &&
        Math.abs(state.pointerX - lastPtrX) < 0.002 &&
        Math.abs(state.pointerY - lastPtrY) < 0.002 &&
        vw === lastW &&
        vh === lastH
      ) {
        return;
      }

      lastScroll = state.scrollProgress;
      lastPtrX = state.pointerX;
      lastPtrY = state.pointerY;
      lastW = vw;
      lastH = vh;

      const root = scopeRef.current;
      if (!root) return;

      const u = computeVortexUniforms(state.scrollProgress, state.pointerX, state.pointerY);
      const vortexPxX = u.centerX * vw;
      const vortexPxY = (1 - u.centerY) * vh;

      // Batch all DOM measurements before any style writes to avoid layout thrashing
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

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scopeRef, motionRef]);
}
