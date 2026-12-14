import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import gsap from 'gsap';
import { ThinkingOrb } from 'thinking-orbs';
import type { StoryMotionRef } from '../types/story';

interface IntroLoaderProps {
  readonly motionRef: MutableRefObject<StoryMotionRef>;
  readonly onRevealHero: () => void;
  readonly onComplete: () => void;
}

const SESSION_KEY = 'eh_intro_v2_seen';
const MIN_COUNT_MS = 1220;
const MAX_WAIT_MS = 2400;
const SCROLL_KEYS = new Set(['Space', 'PageUp', 'PageDown', 'End', 'Home', 'ArrowUp', 'ArrowDown']);

export function shouldRunIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('intro') === '1') return true;
  if (params.get('intro') === '0') return false;

  const navEntry = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (navEntry?.type === 'reload') return true;

  try {
    return window.sessionStorage.getItem(SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

export function IntroLoader({ motionRef, onRevealHero, onComplete }: IntroLoaderProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const orbWrapRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLDivElement>(null);
  const percentTextRef = useRef<HTMLSpanElement>(null);
  const completedRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const unlockScrollRef = useRef<(() => void) | null>(null);

  const [orbMounted, setOrbMounted] = useState(true);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    unlockScrollRef.current?.();
    unlockScrollRef.current = null;
    motionRef.current.introVeilOpaque = false;
    motionRef.current.introSettled = true;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions.
    }
    onComplete();
  };

  useEffect(() => {
    motionRef.current.introVeilOpaque = true;
    motionRef.current.introSettled = false;

    // Lock scroll via event interception rather than body.style.overflow so reveal never causes a scrollbar reflow
    const blockScroll = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const blockScrollKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    let scrollLocked = true;
    window.addEventListener('wheel', blockScroll, { passive: false, capture: true });
    window.addEventListener('touchmove', blockScroll, { passive: false, capture: true });
    window.addEventListener('keydown', blockScrollKey, { capture: true });

    const unlockScroll = () => {
      if (!scrollLocked) return;
      scrollLocked = false;
      window.removeEventListener('wheel', blockScroll, { capture: true });
      window.removeEventListener('touchmove', blockScroll, { capture: true });
      window.removeEventListener('keydown', blockScrollKey, { capture: true });
    };
    unlockScrollRef.current = unlockScroll;

    let fontsReady = false;
    let disposed = false;
    let countRafId = 0;
    let started = false;

    const fontsPromise = document.fonts?.ready ?? Promise.resolve();
    fontsPromise.then(() => {
      fontsReady = true;
    });

    const launchRevealTimeline = () => {
      if (disposed || tlRef.current || completedRef.current) return;

      const tl = gsap.timeline({
        onComplete: () => {
          finishIntro();
        },
      });
      tlRef.current = tl;

      tl.addLabel('implode', 0.05);

      // Wake WebGL ~220ms before the veil fades so hot GPU frames are already flowing on frame 1 of ignition
      tl.call(
        () => {
          motionRef.current.introVeilOpaque = false;
        },
        undefined,
        'implode'
      );

      if (numberRef.current) {
        tl.to(
          numberRef.current,
          {
            opacity: 0,
            y: 6,
            duration: 0.18,
            ease: 'power2.in',
          },
          'implode'
        );
      }

      if (orbWrapRef.current) {
        tl.to(
          orbWrapRef.current,
          {
            scale: 0.14,
            opacity: 0,
            duration: 0.26,
            ease: 'power3.in',
          },
          'implode'
        );
      }

      tl.addLabel('ignite', 'implode+=0.22');

      if (overlayRef.current) {
        tl.to(
          overlayRef.current,
          {
            opacity: 0,
            duration: 0.22,
            ease: 'power2.out',
            onComplete: () => {
              if (overlayRef.current) {
                overlayRef.current.style.visibility = 'hidden';
                overlayRef.current.style.pointerEvents = 'none';
              }
              setOrbMounted(false);
            },
          },
          'ignite'
        );
      }

      tl.fromTo(
        motionRef.current,
        { introPulse: 0 },
        {
          introPulse: 1,
          duration: 0.92,
          ease: 'power2.out',
          onComplete: () => {
            motionRef.current.introPulse = 0;
          },
        },
        'ignite'
      );

      tl.to(
        motionRef.current,
        {
          introFlare: 0,
          introMeadowHide: 0,
          duration: 1.12,
          ease: 'power3.out',
        },
        'ignite+=0.08'
      );

      tl.call(
        () => {
          unlockScroll();
        },
        undefined,
        'ignite+=0.14'
      );

      tl.call(
        () => {
          onRevealHero();
        },
        undefined,
        'ignite+=0.42'
      );

      // Keep IntroLoader mounted invisibly until hero entrance finishes so React unmount never collides with reveal
      tl.to({}, { duration: 0.25 }, 'ignite+=1.05');
    };

    const startSequence = () => {
      if (started || disposed || completedRef.current) return;
      started = true;

      if (contentRef.current) {
        gsap.fromTo(
          contentRef.current,
          { opacity: 0, scale: 0.92, y: 8 },
          { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power3.out' }
        );
      }

      const startMs = performance.now();
      let lastMs = startMs;
      let displayed = 0;
      let lastShown = -1;

      const stepCount = (now: number) => {
        if (disposed || completedRef.current) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) * 0.001));
        lastMs = now;
        const elapsed = now - startMs;

        const assetsReady =
          motionRef.current.stageReady && motionRef.current.meadowReady && fontsReady;
        const canFinish = assetsReady || elapsed >= MAX_WAIT_MS;

        const norm = Math.min(1, elapsed / MIN_COUNT_MS);
        const eased = norm < 0.5 ? 2 * norm * norm : 1 - Math.pow(-2 * norm + 2, 2) / 2;

        let target: number;
        if (canFinish) {
          target = eased * 100;
        } else {
          const creep = elapsed > MIN_COUNT_MS ? Math.min(4, ((elapsed - MIN_COUNT_MS) / 1000) * 3.5) : 0;
          target = Math.min(97, eased * 94 + creep);
        }

        // Smooth catch-up once assets finish so the number glides to 100 without jumping
        if (target > displayed) {
          const rate = canFinish && elapsed >= MIN_COUNT_MS ? 18 : 26;
          displayed += (target - displayed) * Math.min(1, dt * rate);
          if (canFinish && 100 - displayed < 0.45) displayed = 100;
        }

        const rounded = Math.min(100, Math.round(displayed));
        if (rounded !== lastShown) {
          lastShown = rounded;
          if (percentTextRef.current) {
            percentTextRef.current.textContent = String(rounded);
          }
          if (overlayRef.current) {
            overlayRef.current.setAttribute('aria-label', `Loading portfolio ${rounded}%`);
          }
        }

        if (orbWrapRef.current) {
          const s = 1 + 0.05 * (displayed / 100);
          orbWrapRef.current.style.transform = `scale(${s.toFixed(4)})`;
        }

        if (canFinish && rounded >= 100) {
          launchRevealTimeline();
          return;
        }

        countRafId = window.requestAnimationFrame(stepCount);
      };

      countRafId = window.requestAnimationFrame(stepCount);
    };

    const onVisibility = () => {
      if (!document.hidden) startSequence();
    };

    if (!document.hidden) {
      startSequence();
    } else {
      document.addEventListener('visibilitychange', onVisibility);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(countRafId);
      document.removeEventListener('visibilitychange', onVisibility);
      tlRef.current?.kill();
      tlRef.current = null;
      unlockScroll();
      unlockScrollRef.current = null;
      motionRef.current.introVeilOpaque = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    if (completedRef.current) return;
    tlRef.current?.kill();
    tlRef.current = null;
    unlockScrollRef.current?.();
    unlockScrollRef.current = null;
    if (overlayRef.current) {
      overlayRef.current.style.visibility = 'hidden';
      overlayRef.current.style.pointerEvents = 'none';
    }
    setOrbMounted(false);
    motionRef.current.introVeilOpaque = false;
    motionRef.current.introPulse = 0;
    onRevealHero();
    gsap.to(motionRef.current, {
      introFlare: 0,
      introMeadowHide: 0,
      duration: 0.45,
      ease: 'power3.out',
      onComplete: finishIntro,
    });
  };

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-label="Loading portfolio 0%"
      onClick={handleSkip}
      className="fixed inset-0 z-[9998] flex cursor-pointer flex-col items-center justify-center select-none"
      style={{ backgroundColor: 'var(--bg-void)' }}
    >
      <div ref={contentRef} className="flex flex-col items-center gap-7 will-change-[transform,opacity]">
        <div
          ref={orbWrapRef}
          className="relative flex h-[144px] w-[144px] items-center justify-center will-change-[transform,opacity]"
        >
          {orbMounted && (
            <ThinkingOrb
              state="weaving"
              size={64}
              theme="dark"
              color="#ff2e4c"
              dots={1.55}
              dotSize={1.5}
              speed={1.3}
              style={{ transform: 'scale(2.05)' }}
            />
          )}
        </div>

        <div
          ref={numberRef}
          className="text-[48px] leading-none font-semibold tracking-[-0.04em] tabular-nums will-change-[transform,opacity]"
          style={{ color: 'var(--crimson-400)' }}
        >
          <span ref={percentTextRef}>0</span>
          <span className="ml-0.5 text-[22px] font-medium" style={{ color: 'var(--crimson-300)' }}>
            %
          </span>
        </div>
      </div>

      <span
        className="fixed text-[12.5px] font-medium"
        style={{
          bottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
          color: 'rgba(255, 102, 124, 0.55)',
        }}
      >
        Tap or click anywhere to skip
      </span>
    </div>
  );
}
