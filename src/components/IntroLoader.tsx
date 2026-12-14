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

export function shouldRunIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('intro') === '1') return true;
  if (params.get('intro') === '0') return false;

  // Replay on explicit browser reload so visitors/previewers always see it when refreshing,
  // while avoiding replays on back/forward history restores.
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

  const [veilDismissed, setVeilDismissed] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    motionRef.current.introVeilOpaque = false;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions.
    }
    onComplete();
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    motionRef.current.introVeilOpaque = true;

    const startSequence = () => {
      if (tlRef.current || completedRef.current) return;

      const counter = { value: 0 };
      let lastShown = 0;
      const tl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = prevOverflow;
          finishIntro();
        },
      });
      tlRef.current = tl;

      if (contentRef.current) {
        tl.fromTo(
          contentRef.current,
          { opacity: 0, scale: 0.92, y: 8 },
          { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: 'power3.out' },
          0
        );
      }

      // Direct DOM text mutation keeps the 0 -> 100 count at zero React re-renders
      tl.to(
        counter,
        {
          value: 100,
          duration: 1.45,
          ease: 'power2.inOut',
          onUpdate: () => {
            const rounded = Math.round(counter.value);
            if (rounded !== lastShown) {
              lastShown = rounded;
              if (percentTextRef.current) {
                percentTextRef.current.textContent = String(rounded);
              }
              if (overlayRef.current) {
                overlayRef.current.setAttribute('aria-label', `Loading portfolio ${rounded}%`);
              }
            }
          },
        },
        0.06
      );

      if (orbWrapRef.current) {
        tl.to(
          orbWrapRef.current,
          {
            scale: 1.05,
            duration: 1.45,
            ease: 'sine.inOut',
          },
          0.06
        );
      }

      tl.addLabel('implode', '+=0.05');

      // Wake WebGL right as implosion begins so frame 1 of ignition is ready before veil fades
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

      tl.addLabel('ignite', 'implode+=0.20');

      if (overlayRef.current) {
        tl.to(
          overlayRef.current,
          {
            opacity: 0,
            duration: 0.22,
            ease: 'power2.out',
            onComplete: () => setVeilDismissed(true),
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
          document.body.style.overflow = prevOverflow;
          onRevealHero();
        },
        undefined,
        'ignite+=0.48'
      );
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
      document.removeEventListener('visibilitychange', onVisibility);
      tlRef.current?.kill();
      tlRef.current = null;
      motionRef.current.introVeilOpaque = false;
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    if (completedRef.current) return;
    tlRef.current?.kill();
    tlRef.current = null;
    setVeilDismissed(true);
    document.body.style.overflow = '';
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

  if (veilDismissed) return null;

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
