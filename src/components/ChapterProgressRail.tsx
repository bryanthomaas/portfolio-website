import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowUp } from 'lucide-react';
import type { SectionId } from './PortfolioNavbar';

gsap.registerPlugin(useGSAP);

interface ChapterProgressRailProps {
  readonly activeSection: SectionId;
  readonly uiVisible: boolean;
  readonly onNavigate: (selector: string) => void;
}

const CHAPTERS: readonly { readonly id: SectionId; readonly num: string; readonly label: string }[] = [
  { id: 'hero', num: '01', label: 'Overview' },
  { id: 'projects', num: '02', label: 'Projects' },
  { id: 'stack', num: '03', label: 'Stack' },
  { id: 'experience', num: '04', label: 'Experience' },
  { id: 'education', num: '05', label: 'Education' },
  { id: 'contact', num: '06', label: 'Contact' },
];

export function ChapterProgressRail({ activeSection, uiVisible, onNavigate }: ChapterProgressRailProps) {
  const rootRef = useRef<HTMLElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const activeDotRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const drawerTlRef = useRef<gsap.core.Timeline | null>(null);
  const quickFillRef = useRef<((value: number) => void) | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const activeIdx = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.id === activeSection)
  );

  // Build GSAP quickTo for the full-page progress beam + hover drawer timeline
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          noReduced: '(prefers-reduced-motion: no-preference)',
          reduced: '(prefers-reduced-motion: reduce)',
        },
        (ctx) => {
          const { reduced } = ctx.conditions as { noReduced: boolean; reduced: boolean };

          if (fillRef.current) {
            gsap.set(fillRef.current, { scaleY: 0, transformOrigin: 'top center' });
            quickFillRef.current = reduced
              ? (val: number) => {
                  if (fillRef.current) fillRef.current.style.transform = `scaleY(${val})`;
                }
              : gsap.quickTo(fillRef.current, 'scaleY', {
                  duration: 0.22,
                  ease: 'power2.out',
                });
          }

          if (panelRef.current) {
            const items = gsap.utils.toArray<HTMLElement>('.chapter-drawer-item', panelRef.current);
            gsap.set(panelRef.current, {
              autoAlpha: 0,
              x: reduced ? 0 : 14,
              scale: reduced ? 1 : 0.96,
              transformOrigin: 'right center',
            });
            gsap.set(items, {
              opacity: 0,
              x: reduced ? 0 : 8,
            });

            const tl = gsap.timeline({ paused: true });
            tl.to(panelRef.current, {
              autoAlpha: 1,
              x: 0,
              scale: 1,
              duration: reduced ? 0.14 : 0.26,
              ease: 'power3.out',
            }).to(
              items,
              {
                opacity: 1,
                x: 0,
                duration: reduced ? 0.1 : 0.2,
                stagger: reduced ? 0 : 0.032,
                ease: 'power2.out',
              },
              reduced ? 0 : '-=0.16'
            );

            drawerTlRef.current = tl;
          }
        }
      );

      return () => {
        drawerTlRef.current = null;
        quickFillRef.current = null;
      };
    },
    { scope: rootRef }
  );

  // Keep both scroll percentage and vertical progress beam strictly synced to full pinned scrollHeight
  useEffect(() => {
    const syncScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const frac = gsap.utils.clamp(0, 1, window.scrollY / max);
      quickFillRef.current?.(frac);
      const pct = Math.round(frac * 100);
      setScrollPct((prev) => (prev === pct ? prev : pct));
    };

    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, []);

  // Smooth GSAP glide of the active crimson marker dot along the slim spine
  useGSAP(
    () => {
      if (!activeDotRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetY = activeIdx * 24;
      gsap.to(activeDotRef.current, {
        y: targetY,
        duration: reduced ? 0 : 0.34,
        ease: 'power3.out',
      });
    },
    { scope: rootRef, dependencies: [activeIdx] }
  );

  useEffect(() => {
    const tl = drawerTlRef.current;
    if (!tl) return;
    if (isExpanded) {
      tl.timeScale(1).play();
    } else {
      tl.timeScale(1.35).reverse();
    }
  }, [isExpanded]);

  const handleSelect = (id: SectionId) => {
    onNavigate(`#${id}`);
    setIsExpanded(false);
  };

  return (
    <aside
      ref={rootRef}
      aria-label="Section navigator"
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      onFocus={() => setIsExpanded(true)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) {
          setIsExpanded(false);
        }
      }}
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 items-center transition-opacity duration-500 lg:flex"
      style={{
        opacity: uiVisible ? 1 : 0,
        visibility: uiVisible ? 'visible' : 'hidden',
        pointerEvents: uiVisible ? 'auto' : 'none',
        willChange: uiVisible ? 'auto' : 'opacity',
      }}
    >
      <div
        ref={panelRef}
        className="chapter-drawer mr-3 w-[196px] rounded-2xl p-2.5"
        aria-hidden={!isExpanded}
      >
        <div
          className="mb-1.5 flex items-center justify-between px-2.5 pb-1.5 text-[12.5px] font-medium"
          style={{
            borderBottom: '1px solid var(--border-glass-subtle)',
            color: 'var(--text-eyebrow)',
          }}
        >
          <span>Sections</span>
          <span className="font-semibold tabular-nums" style={{ color: 'var(--ice-100)' }}>
            {scrollPct}%
          </span>
        </div>

        <nav aria-label="Jump to section" className="flex flex-col gap-0.5">
          {CHAPTERS.map((item) => {
            const isCurrent = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => handleSelect(item.id)}
                aria-current={isCurrent ? 'location' : undefined}
                className={`chapter-drawer-item flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 text-left text-[13px] font-medium ${isCurrent ? 'is-active' : ''}`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="text-[12px] font-medium tabular-nums"
                    style={{ color: isCurrent ? 'var(--crimson-300)' : 'var(--text-subtle)' }}
                  >
                    {item.num}
                  </span>
                  <span style={{ color: isCurrent ? 'var(--ice-pure)' : 'var(--text-secondary)' }}>
                    {item.label}
                  </span>
                </span>
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--crimson-400)',
                      boxShadow: '0 0 8px var(--crimson-400)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {scrollPct > 12 && (
          <button
            type="button"
            tabIndex={isExpanded ? 0 : -1}
            onClick={() => handleSelect('hero')}
            className="mt-1.5 flex min-h-[32px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-[12px] font-medium"
            style={{
              borderColor: 'var(--border-glass-subtle)',
              backgroundColor: 'rgba(233, 241, 252, 0.06)',
              color: 'var(--text-secondary)',
            }}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        )}
      </div>

      <button
        type="button"
        aria-label="Open section navigator"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="chapter-spine-trigger flex cursor-pointer flex-col items-center gap-2.5 rounded-full px-2 py-3"
      >
        <span
          className="text-[11px] font-semibold tabular-nums"
          style={{ color: 'var(--crimson-300)' }}
        >
          {CHAPTERS[activeIdx]?.num ?? '01'}
        </span>

        <div className="relative flex flex-col items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[6px] bottom-[6px] left-1/2 w-[2px] -translate-x-1/2 overflow-hidden rounded-full"
            style={{ backgroundColor: 'rgba(233, 241, 252, 0.16)' }}
          >
            <div
              ref={fillRef}
              className="h-full w-full rounded-full"
              style={{
                transform: 'scaleY(0)',
                background:
                  'linear-gradient(180deg, var(--crimson-400) 0%, var(--ice-pure) 100%)',
              }}
            />
          </div>

          <span
            ref={activeDotRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[7px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full"
            style={{
              backgroundColor: 'var(--crimson-400)',
              boxShadow: '0 0 12px var(--crimson-400), 0 0 0 3px rgba(255, 46, 76, 0.24)',
            }}
          />

          {CHAPTERS.map((item) => (
            <span
              key={item.id}
              aria-hidden="true"
              className="relative z-[1] flex h-[24px] w-4 items-center justify-center"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    activeSection === item.id ? 'var(--ice-pure)' : 'rgba(233, 241, 252, 0.36)',
                }}
              />
            </span>
          ))}
        </div>

        <span
          className="text-[11px] font-medium tabular-nums"
          style={{ color: 'var(--text-eyebrow)' }}
        >
          {scrollPct}%
        </span>
      </button>
    </aside>
  );
}
