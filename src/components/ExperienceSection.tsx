import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EXPERIENCE } from '../content';
import { renderHighlightedCopy } from '../lib/highlightMetrics';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function ExperienceSection() {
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
          const rolodex = { pos: 0 };

          // Flat reading plateau around each role so small scroll ticks never tilt or blur the active card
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

          const applyRolodex = (rawPos: number) => {
            const pos = plateauPos(rawPos);
            cards.forEach((card, idx) => {
              const delta = idx - pos; // -1 = above card receding, 0 = focused center, +1 = below card rising
              const absD = Math.abs(delta);
              const clamped = Math.max(-1.85, Math.min(1.85, delta));

              const y = clamped * 295;
              const rotateX = -clamped * 24;
              const scale = Math.max(0.78, 1 - absD * 0.14);
              const opacity =
                absD <= 1
                  ? 1 - Math.pow(absD, 1.35) * 0.72
                  : Math.max(0, 0.28 * (1 - (absD - 1) / 0.5));
              const blur = absD < 0.12 ? 0 : Math.min(2.0, (absD - 0.12) * 1.2);

              gsap.set(card, {
                y,
                rotateX,
                scale,
                opacity,
                zIndex: Math.round(20 - absD * 6),
                filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none',
                pointerEvents: absD < 1.25 ? 'auto' : 'none',
              });
            });
          };

          applyRolodex(0);

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stageRef.current,
              pin: true,
              start: 'top top',
              end: () => `+=${totalSteps * 540}`,
              scrub: 0.55,
              snap: {
                snapTo: 1 / totalSteps,
                duration: { min: 0.18, max: 0.4 },
                delay: 0.14,
                ease: 'power2.out',
              },
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const idx = Math.min(
                  cards.length - 1,
                  Math.max(0, Math.round(self.progress * totalSteps))
                );
                setActiveIndex((prev) => (prev === idx ? prev : idx));
              },
            },
          });

          triggerRef.current = tl.scrollTrigger ?? null;

          tl.to(
            rolodex,
            {
              pos: totalSteps,
              duration: totalSteps,
              ease: 'none',
              onUpdate: () => applyRolodex(rolodex.pos),
            },
            0
          );

          if (spineFillRef.current) {
            tl.fromTo(
              spineFillRef.current,
              { scaleY: 0 },
              { scaleY: 1, duration: totalSteps, ease: 'none', transformOrigin: 'top center' },
              0
            );
          }
        }
      );

      window.requestAnimationFrame(() => ScrollTrigger.refresh());
    },
    { scope: sectionRef }
  );

  const jumpToRole = (idx: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const totalSteps = Math.max(1, EXPERIENCE.length - 1);
    const targetScroll = st.start + (st.end - st.start) * (idx / totalSteps);
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const activeNum = String(activeIndex + 1).padStart(2, '0');
  const totalNum = String(EXPERIENCE.length).padStart(2, '0');

  return (
    <section id="experience" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={stageRef}
        className="mx-auto flex w-full max-w-[1320px] flex-col justify-center px-5 py-20 sm:px-10 lg:min-h-dvh lg:justify-center lg:py-8"
      >
        <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[640px]">
            <h2
              className="font-editorial text-[42px] leading-[1.04] sm:text-[54px]"
              style={{ textShadow: 'var(--text-halo-strong)' }}
            >
              Professional Experience
            </h2>
            <p
              className="mt-1.5 text-[15px] leading-relaxed"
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
        <div className="hidden grid-cols-[235px_minmax(0,1fr)] items-center gap-7 lg:grid">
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
                      className="absolute top-1/2 -left-[22px] h-2.5 w-2.5 -translate-y-1/2 rounded-full border"
                      style={{
                        backgroundColor: isActive ? 'var(--crimson-400)' : 'var(--obsidian-900)',
                        borderColor: isActive ? 'var(--ice-pure)' : 'var(--border-glass-default)',
                        boxShadow: isActive ? '0 0 12px var(--crimson-400)' : 'none',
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
            className="vertical-deck-fade relative flex h-[660px] w-full items-center overflow-hidden"
            style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
          >
            {EXPERIENCE.map((item, idx) => {
              const isCurrent = idx === 0;
              const isFocused = idx === activeIndex;
              return (
                <div
                  key={item.code}
                  onClick={() => {
                    if (!isFocused) jumpToRole(idx);
                  }}
                  className={`exp-deck-card absolute inset-x-0 px-1 will-change-[transform,opacity] ${
                    isFocused ? '' : 'cursor-pointer'
                  }`}
                >
                  <article
                    className={`glass-panel rolodex-card-surface w-full rounded-2xl p-9 ${isCurrent ? 'experience-card-current' : ''}`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3.5">
                        <h3 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">
                          {item.role}
                        </h3>
                        {isCurrent && (
                          <span
                            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold"
                            style={{ color: 'var(--crimson-300)' }}
                          >
                            <span
                              aria-hidden="true"
                              className="current-dot-ping h-2 w-2 rounded-full"
                              style={{ backgroundColor: 'var(--crimson-400)' }}
                            />
                            <span>Current Role</span>
                          </span>
                        )}
                      </div>

                      <span
                        className="shrink-0 text-[15px] font-medium tabular-nums"
                        style={{ color: isCurrent ? 'var(--ice-pure)' : 'var(--text-secondary)' }}
                      >
                        {item.period}
                      </span>
                    </div>

                    <p
                      className="mt-2 text-[16px] font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.org} ·{' '}
                      <span style={{ color: 'var(--text-eyebrow)' }}>{item.location}</span>
                    </p>

                    <ul
                      className="mt-6 flex list-disc flex-col gap-3 pl-5 text-[16.5px] leading-[1.72]"
                      style={{ color: 'var(--text-body)' }}
                    >
                      {item.points.map((pt) => (
                        <li key={pt}>{renderHighlightedCopy(pt)}</li>
                      ))}
                    </ul>
                  </article>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile & Reduced-Motion Full Vertical Stack Fallback */}
        <div className="relative flex flex-col gap-5 pl-6 lg:hidden">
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
                  className="absolute top-8 -left-[22px] h-3.5 w-3.5 rounded-full border"
                  style={{
                    backgroundColor: isCurrent ? 'var(--crimson-400)' : 'var(--obsidian-800)',
                    borderColor: 'var(--ice-pure)',
                    boxShadow: isCurrent ? '0 0 12px var(--crimson-400)' : 'none',
                  }}
                />
                <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-baseline">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-[20px] font-bold tracking-[-0.015em]">{item.role}</h3>
                    {isCurrent && (
                      <span
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold"
                        style={{ color: 'var(--crimson-300)' }}
                      >
                        <span
                          aria-hidden="true"
                          className="current-dot-ping h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--crimson-400)' }}
                        />
                        <span>Current Role</span>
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
}
