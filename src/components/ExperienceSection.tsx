import { memo, useCallback, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EXPERIENCE } from '../content';
import { renderHighlightedCopy } from '../lib/highlightMetrics';

type ExperienceItem = (typeof EXPERIENCE)[number];

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ExperienceRolodexCardProps {
  readonly item: ExperienceItem;
  readonly idx: number;
  readonly isCurrent: boolean;
  readonly isFocused: boolean;
  readonly onSelect: (idx: number) => void;
}

const ExperienceRolodexCard = memo(function ExperienceRolodexCard({
  item,
  idx,
  isCurrent,
  isFocused,
  onSelect,
}: ExperienceRolodexCardProps) {
  return (
    <div
      onClick={() => {
        if (!isFocused) onSelect(idx);
      }}
      className={`exp-deck-card absolute inset-x-0 px-1 ${isFocused ? '' : 'cursor-pointer'}`}
    >
      <article
        className={`glass-panel rolodex-card-surface flex min-h-[420px] w-full flex-col justify-between rounded-2xl p-10 lg:p-12 xl:min-h-[460px] ${isCurrent ? 'experience-card-current' : ''}`}
      >
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3.5">
              <h3 className="text-[32px] leading-tight font-bold tracking-[-0.022em] lg:text-[36px]">
                {item.role}
              </h3>
              {isCurrent && (
                <span
                  className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--crimson-300)',
                  }}
                >
                  Current Role
                </span>
              )}
            </div>

            <span
              className="shrink-0 text-[16px] font-medium tabular-nums"
              style={{ color: isCurrent ? 'var(--ice-pure)' : 'var(--text-secondary)' }}
            >
              {item.period}
            </span>
          </div>

          <p className="mt-2.5 text-[17.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {item.org} · <span style={{ color: 'var(--text-eyebrow)' }}>{item.location}</span>
          </p>

          <ul
            className="mt-7 flex list-disc flex-col gap-4 pl-5 text-[17.5px] leading-[1.72] lg:text-[18.5px]"
            style={{ color: 'var(--text-body)' }}
          >
            {item.points.map((pt) => (
              <li key={pt}>{renderHighlightedCopy(pt)}</li>
            ))}
          </ul>
        </div>
      </article>
    </div>
  );
});

interface ExperienceSectionProps {
  readonly onScrollToPosition?: (top: number) => void;
}

export const ExperienceSection = memo(function ExperienceSection({
  onScrollToPosition,
}: ExperienceSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const spineFillRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 1024px)',
          noReduced: '(prefers-reduced-motion: no-preference)',
        },
        (ctx) => {
          const { isDesktop, noReduced } = ctx.conditions as {
            isDesktop: boolean;
            noReduced: boolean;
          };

          if (!isDesktop || !noReduced || !stageRef.current || !deckRef.current) {
            triggerRef.current = null;
            return;
          }

          const cards = gsap.utils.toArray<HTMLElement>('.exp-deck-card', deckRef.current);
          if (cards.length < 2) return;

          const totalSteps = cards.length - 1;

          // Flat reading plateau around each role so small scroll ticks keep the active card crisp
          const plateauPos = (raw: number): number => {
            const clamped = Math.max(0, Math.min(totalSteps, raw));
            const base = Math.floor(clamped);
            if (base >= totalSteps) return totalSteps;
            const frac = clamped - base;
            const dwell = 0.28;
            if (frac <= dwell) return base;
            if (frac >= 1 - dwell) return base + 1;
            const t = (frac - dwell) / (1 - dwell * 2);
            return base + t * t * (3 - 2 * t);
          };

          const prevHidden = cards.map(() => false);
          const prevZ = cards.map(() => '');
          const prevPtr = cards.map(() => '');

          const applyRolodex = (progress: number) => {
            const clampedProgress = Math.max(0, Math.min(1, progress));
            const pos = plateauPos(clampedProgress * totalSteps);

            if (spineFillRef.current) {
              spineFillRef.current.style.transform = `scaleY(${clampedProgress.toFixed(4)})`;
            }

            for (let idx = 0; idx < cards.length; idx++) {
              const card = cards[idx];
              const delta = idx - pos;
              const absD = Math.abs(delta);

              if (absD > 1.65) {
                if (!prevHidden[idx]) {
                  prevHidden[idx] = true;
                  prevPtr[idx] = 'none';
                  card.style.opacity = '0';
                  card.style.visibility = 'hidden';
                  card.style.pointerEvents = 'none';
                }
                continue;
              }

              const clamped = Math.max(-1.65, Math.min(1.65, delta));
              const y = clamped * 380;
              const rotateX = -clamped * 22;
              const scale = Math.max(0.82, 1 - absD * 0.13);
              const opacity =
                absD <= 1
                  ? 1 - Math.pow(absD, 1.35) * 0.72
                  : Math.max(0, 0.28 * (1 - (absD - 1) / 0.55));

              if (prevHidden[idx]) {
                prevHidden[idx] = false;
                card.style.visibility = 'visible';
              }
              const nextZ = String(Math.round(20 - absD * 6));
              if (prevZ[idx] !== nextZ) {
                prevZ[idx] = nextZ;
                card.style.zIndex = nextZ;
              }
              const nextPtr = absD < 1.25 ? 'auto' : 'none';
              if (prevPtr[idx] !== nextPtr) {
                prevPtr[idx] = nextPtr;
                card.style.pointerEvents = nextPtr;
              }
              card.style.opacity = opacity.toFixed(4);
              card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
            }

            const nextIdx = Math.min(
              cards.length - 1,
              Math.max(0, Math.round(clampedProgress * totalSteps))
            );
            setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
          };

          applyRolodex(0);

          const st = ScrollTrigger.create({
            trigger: stageRef.current,
            pin: true,
            start: 'top top',
            end: () => `+=${totalSteps * 520}`,
            anticipatePin: 1,
            refreshPriority: 1,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              const hint = self.isActive ? 'transform, opacity' : 'auto';
              for (let i = 0; i < cards.length; i++) {
                cards[i].style.willChange = hint;
              }
            },
            onUpdate: (self) => applyRolodex(self.progress),
            onEnter: (self) => applyRolodex(self.progress),
            onEnterBack: (self) => applyRolodex(self.progress),
            onLeave: () => applyRolodex(1),
            onLeaveBack: () => applyRolodex(0),
            onRefresh: (self) => applyRolodex(self.progress),
          });

          triggerRef.current = st;

          return () => {
            triggerRef.current = null;
            st.kill();
            for (let i = 0; i < cards.length; i++) {
              cards[i].style.willChange = 'auto';
              cards[i].style.transform = '';
              cards[i].style.opacity = '';
              cards[i].style.visibility = '';
              cards[i].style.pointerEvents = '';
              cards[i].style.zIndex = '';
            }
          };
        }
      );
    },
    { scope: sectionRef }
  );

  const jumpToRole = useCallback(
    (idx: number) => {
      const st = triggerRef.current;
      if (!st) return;
      const totalSteps = Math.max(1, EXPERIENCE.length - 1);
      const targetScroll = st.start + (st.end - st.start) * (idx / totalSteps);
      if (onScrollToPosition) {
        onScrollToPosition(targetScroll);
      } else {
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
    },
    [onScrollToPosition]
  );

  const activeNum = String(activeIndex + 1).padStart(2, '0');
  const totalNum = String(EXPERIENCE.length).padStart(2, '0');

  return (
    <section id="experience" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={stageRef}
        className="mx-auto flex w-full max-w-[1440px] flex-col justify-center px-5 py-14 sm:px-8 lg:min-h-dvh lg:justify-center lg:py-4"
      >
        <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[660px]">
            <h2
              className="font-editorial text-[44px] leading-[1.03] sm:text-[58px]"
              style={{ textShadow: 'var(--text-halo-strong)' }}
            >
              Professional Experience
            </h2>
            <p
              className="mt-1.5 text-[15.5px] leading-relaxed"
              style={{ color: 'var(--text-secondary)', textShadow: 'var(--text-halo-strong)' }}
            >
              Full-time roles, engineering co-ops, and university work experience.
            </p>
          </div>

          <div
            className="hidden items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium tabular-nums lg:inline-flex"
            style={{
              backgroundColor: 'var(--surface-chip)',
              borderColor: 'var(--border-glass-default)',
              color: 'var(--ice-pure)',
            }}
          >
            <span style={{ color: 'var(--crimson-300)' }}>{activeNum}</span>
            <span style={{ color: 'var(--text-subtle)' }}>/</span>
            <span>{totalNum}</span>
          </div>
        </div>

        {/* Desktop Pinned 3D Rolodex Deck + Interactive Timeline Spine */}
        <div className="hidden grid-cols-[240px_minmax(0,1fr)] items-center gap-6 lg:grid">
          <div className="relative pl-6">
            <div
              aria-hidden="true"
              className="absolute top-3 bottom-3 left-2 w-[2px] rounded-full"
              style={{ backgroundColor: 'var(--border-glass-subtle)' }}
            >
              <div
                ref={spineFillRef}
                className="h-full w-full rounded-full"
                style={{
                  transform: 'scaleY(0)',
                  transformOrigin: 'top center',
                  background:
                    'linear-gradient(180deg, var(--crimson-400) 0%, var(--ice-pure) 55%, var(--crimson-500) 100%)',
                  boxShadow: '0 0 12px rgba(255, 46, 76, 0.5)',
                }}
              />
            </div>

            <nav aria-label="Experience timeline" className="flex flex-col gap-1.5">
              {EXPERIENCE.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => jumpToRole(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className="group relative flex w-full cursor-pointer flex-col rounded-xl px-3 py-2 text-left transition-colors duration-150"
                    style={{
                      backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                      border: isActive
                        ? '1px solid var(--accent-border)'
                        : '1px solid transparent',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 -left-[22px] h-[2px] -translate-y-1/2 rounded-[1px] transition-[width,background-color] duration-150"
                      style={{
                        width: isActive ? '14px' : '9px',
                        backgroundColor: isActive ? 'var(--crimson-400)' : 'var(--border-glass-strong)',
                        boxShadow: isActive ? '0 0 8px rgba(255, 46, 76, 0.5)' : 'none',
                      }}
                    />
                    <span
                      className="truncate text-[13.5px] font-semibold"
                      style={{ color: isActive ? 'var(--ice-pure)' : 'var(--text-secondary)' }}
                    >
                      {item.org}
                    </span>
                    <span
                      className="text-[12px] tabular-nums"
                      style={{ color: isActive ? 'var(--crimson-300)' : 'var(--text-subtle)' }}
                    >
                      {item.period}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div
            ref={deckRef}
            className="relative flex h-[740px] w-full items-center overflow-hidden"
            style={{ perspective: '1200px' }}
          >
            {EXPERIENCE.map((item, idx) => (
              <ExperienceRolodexCard
                key={item.code}
                item={item}
                idx={idx}
                isCurrent={idx === 0}
                isFocused={idx === activeIndex}
                onSelect={jumpToRole}
              />
            ))}
          </div>
        </div>

        {/* Mobile & Reduced-Motion Full Vertical Stack Fallback */}
        <div className="relative flex flex-col gap-4 pl-6 lg:hidden">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-2 w-[2px] rounded-full"
            style={{
              background:
                'linear-gradient(180deg, var(--crimson-400) 0%, var(--ice-pure) 55%, var(--crimson-500) 100%)',
            }}
          />

          {EXPERIENCE.map((item, idx) => {
            const isCurrent = idx === 0;
            return (
              <article
                key={item.code}
                className={`glass-card relative rounded-2xl p-6 ${isCurrent ? 'experience-card-current' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute top-8 -left-[22px] h-[2px] rounded-[1px]"
                  style={{
                    width: isCurrent ? '14px' : '9px',
                    backgroundColor: isCurrent ? 'var(--crimson-400)' : 'var(--ice-pure)',
                  }}
                />
                <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-baseline">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-[20px] font-bold tracking-[-0.015em]">{item.role}</h3>
                    {isCurrent && (
                      <span
                        className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11.5px] font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-subtle)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--crimson-300)',
                        }}
                      >
                        Current Role
                      </span>
                    )}
                  </div>
                  <span
                    className="text-[13.5px] font-medium tabular-nums"
                    style={{ color: isCurrent ? 'var(--ice-pure)' : 'var(--text-secondary)' }}
                  >
                    {item.period}
                  </span>
                </div>
                <p className="mt-1 text-[14.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {item.org} · <span style={{ color: 'var(--text-eyebrow)' }}>{item.location}</span>
                </p>
                <ul
                  className="mt-4 flex list-disc flex-col gap-2 pl-4 text-[14.5px] leading-[1.64]"
                  style={{ color: 'var(--text-body)' }}
                >
                  {item.points.map((pt) => (
                    <li key={pt}>{renderHighlightedCopy(pt)}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
});
