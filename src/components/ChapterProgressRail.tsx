import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp } from 'lucide-react';
import type { SectionId } from './PortfolioNavbar';

gsap.registerPlugin(useGSAP, ScrollTrigger);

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
  const panelRef = useRef<HTMLDivElement>(null);
  const drawerTlRef = useRef<gsap.core.Timeline | null>(null);
  const segmentFillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillPctRef = useRef<HTMLSpanElement>(null);
  const drawerPctRef = useRef<HTMLSpanElement>(null);
  const stopsRef = useRef<number[]>([0, 1, 2, 3, 4, 5]);
  const maxScrollRef = useRef<number>(1);
  const lastPctRef = useRef<number>(-1);

  const [isExpanded, setIsExpanded] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const activeIdx = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.id === activeSection)
  );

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
              duration: reduced ? 0.14 : 0.24,
              ease: 'power3.out',
            }).to(
              items,
              {
                opacity: 1,
                x: 0,
                duration: reduced ? 0.1 : 0.18,
                stagger: reduced ? 0 : 0.03,
                ease: 'power2.out',
              },
              reduced ? 0 : '-=0.14'
            );

            drawerTlRef.current = tl;
          }
        }
      );

      return () => {
        drawerTlRef.current = null;
      };
    },
    { scope: rootRef }
  );

  useEffect(() => {
    const rebuildStops = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      maxScrollRef.current = maxScroll;
      const probeOffset = window.innerHeight * 0.38;

      const nextStops: number[] = [];
      for (let i = 0; i < CHAPTERS.length; i++) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (i === 0 || !el) {
          nextStops.push(i === 0 ? 0 : (nextStops[i - 1] ?? 0) + 1);
          continue;
        }
        const rawStart = Math.max(0, scrollY + el.getBoundingClientRect().top - probeOffset);
        const prev = nextStops[i - 1] ?? 0;
        nextStops.push(Math.max(prev + 1, Math.min(maxScroll, rawStart)));
      }
      stopsRef.current = nextStops;
    };

    const syncScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = maxScrollRef.current;
      const stops = stopsRef.current;
      const globalPct = Math.round(gsap.utils.clamp(0, 1, scrollY / maxScroll) * 100);

      if (globalPct !== lastPctRef.current) {
        lastPctRef.current = globalPct;
        const pctLabel = `${globalPct}%`;
        if (pillPctRef.current) pillPctRef.current.textContent = pctLabel;
        if (drawerPctRef.current) drawerPctRef.current.textContent = pctLabel;
        const shouldShowTop = globalPct > 12;
        setShowBackToTop((prev) => (prev === shouldShowTop ? prev : shouldShowTop));
      }

      // Compute exact chapter-local fill (0..1) per vertical segment with zero DOM reads
      const lastIdx = CHAPTERS.length - 1;
      for (let i = 0; i < CHAPTERS.length; i++) {
        const fillEl = segmentFillRefs.current[i];
        if (!fillEl) continue;
        const start = stops[i] ?? 0;
        const end = i < lastIdx ? (stops[i + 1] ?? maxScroll) : maxScroll;
        let fill: number;
        if (scrollY >= end) {
          fill = 1;
        } else if (scrollY <= start) {
          fill = i === 0 ? Math.max(0.18, gsap.utils.clamp(0, 1, scrollY / Math.max(1, end))) : 0;
        } else {
          const local = (scrollY - start) / Math.max(1, end - start);
          fill = Math.max(0.18, Math.min(1, local));
        }
        fillEl.style.transform = `scaleY(${fill.toFixed(4)})`;
      }
    };

    const onRefresh = () => {
      rebuildStops();
      syncScroll();
    };

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        syncScroll();
      });
    };

    rebuildStops();
    syncScroll();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onRefresh, { passive: true });
    ScrollTrigger.addEventListener('refresh', onRefresh);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onRefresh);
      ScrollTrigger.removeEventListener('refresh', onRefresh);
    };
  }, []);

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
          <span
            ref={drawerPctRef}
            className="font-semibold tabular-nums"
            style={{ color: 'var(--ice-100)' }}
          >
            0%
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
                style={
                  isCurrent
                    ? { boxShadow: 'inset 2px 0 0 var(--crimson-400)' }
                    : undefined
                }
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
              </button>
            );
          })}
        </nav>

        {showBackToTop && (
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
        className="chapter-spine-trigger flex cursor-pointer flex-col items-center gap-2.5 rounded-full px-2.5 py-3"
      >
        <span
          className="text-[11px] font-semibold tabular-nums"
          style={{ color: 'var(--crimson-300)' }}
        >
          {CHAPTERS[activeIdx]?.num ?? '01'}
        </span>

        {/* 6-segment vertical chapter bar spine: each chapter owns its own vertical bar */}
        <div className="flex flex-col items-center gap-[6px] py-0.5" aria-hidden="true">
          {CHAPTERS.map((item, idx) => {
            const isCurrent = activeSection === item.id;
            return (
              <span
                key={item.id}
                className="relative overflow-hidden rounded-full transition-[width,height,box-shadow] duration-200"
                style={{
                  width: isCurrent ? '4px' : '3px',
                  height: isCurrent ? '22px' : '15px',
                  backgroundColor: 'rgba(233, 241, 252, 0.16)',
                  boxShadow: isCurrent ? '0 0 10px rgba(255, 46, 76, 0.5)' : 'none',
                }}
              >
                <div
                  ref={(el) => {
                    segmentFillRefs.current[idx] = el;
                  }}
                  className="h-full w-full rounded-full"
                  style={{
                    transform: idx === 0 ? 'scaleY(0.18)' : 'scaleY(0)',
                    transformOrigin: 'top center',
                    background:
                      'linear-gradient(180deg, var(--crimson-400) 0%, var(--ice-pure) 100%)',
                  }}
                />
              </span>
            );
          })}
        </div>

        <span
          ref={pillPctRef}
          className="text-[11px] font-medium tabular-nums"
          style={{ color: 'var(--text-eyebrow)' }}
        >
          0%
        </span>
      </button>
    </aside>
  );
}
