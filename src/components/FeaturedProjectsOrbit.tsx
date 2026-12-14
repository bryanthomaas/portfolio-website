import { memo, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS, type ProjectCategory } from '../content';
import { ProjectOrbitCard } from './projects/ProjectOrbitCard';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type CategoryFilter = 'all' | ProjectCategory;

const CATEGORY_FILTERS: readonly { readonly id: CategoryFilter; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ai-cloud', label: 'AI & Cloud' },
  { id: 'fullstack', label: 'Full-Stack' },
  { id: 'frontend-3d', label: 'Algorithms' },
  { id: 'hardware-rf', label: 'Embedded & RF' },
];

interface FeaturedProjectsOrbitProps {
  readonly onScrollImmediate?: (top: number) => void;
}

export const FeaturedProjectsOrbit = memo(function FeaturedProjectsOrbit({
  onScrollImmediate,
}: FeaturedProjectsOrbitProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const sectionRef = useRef<HTMLElement>(null);
  const pinStageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const pendingAnchorRef = useRef(false);
  const hasMountedRef = useRef(false);

  const visibleProjects = useMemo(() => {
    if (selectedCategory === 'all') return PROJECTS;
    return PROJECTS.filter((p) => p.categories.includes(selectedCategory));
  }, [selectedCategory]);

  const handleSelectCategory = (nextCat: CategoryFilter) => {
    if (nextCat === selectedCategory) return;

    // Re-anchor scroll to the start of #projects before changing pin spacer height so downstream sections never collide
    const st = triggerRef.current;
    const anchorTop =
      st !== null
        ? st.start
        : sectionRef.current
          ? Math.max(0, window.scrollY + sectionRef.current.getBoundingClientRect().top)
          : window.scrollY;

    pendingAnchorRef.current = true;
    if (window.scrollY > anchorTop + 2) {
      if (onScrollImmediate) onScrollImmediate(anchorTop);
      else window.scrollTo({ top: anchorTop, behavior: 'auto' });
    }
    setSelectedCategory(nextCat);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      let cachedCards: HTMLElement[] = [];
      let cachedCenters: number[] = [];
      let cachedVw = window.innerWidth;

      const rebuildCardMetrics = () => {
        if (!railRef.current) return;
        cachedVw = window.innerWidth;
        cachedCards = Array.from(railRef.current.querySelectorAll<HTMLElement>('.project-orbit-card'));
        cachedCenters = cachedCards.map((card) => card.offsetLeft + card.offsetWidth * 0.5);
      };

      const resetCardsFlat = () => {
        if (!railRef.current) return;
        gsap.set(railRef.current, { clearProps: 'transform' });
        const cards = railRef.current.querySelectorAll<HTMLElement>('.project-orbit-card');
        for (let i = 0; i < cards.length; i++) {
          cards[i].style.opacity = '1';
          cards[i].style.transform = 'none';
          cards[i].style.willChange = 'auto';
        }
      };

      const updateSpotlight = () => {
        if (!railRef.current || cachedCards.length === 0) return;
        const vw = cachedVw;
        if (vw < 1024) {
          for (let i = 0; i < cachedCards.length; i++) {
            cachedCards[i].style.opacity = '1';
            cachedCards[i].style.transform = 'none';
          }
          return;
        }

        const railX = Number(gsap.getProperty(railRef.current, 'x')) || 0;
        const viewportCenter = vw * 0.5;
        const innerFocusRadius = vw * 0.19;
        const outerFadeRadius = vw * 0.48;
        const fadeSpan = Math.max(1, outerFadeRadius - innerFocusRadius);

        for (let i = 0; i < cachedCards.length; i++) {
          const cardCenter = cachedCenters[i] + railX;
          const distFromCenter = Math.abs(cardCenter - viewportCenter);
          const norm = Math.max(0, Math.min(1, (distFromCenter - innerFocusRadius) / fadeSpan));
          const eased = 1 - norm * norm * (3 - 2 * norm);
          const alpha = 0.08 + 0.92 * eased;
          const scale = 0.91 + 0.09 * eased;
          cachedCards[i].style.opacity = alpha.toFixed(3);
          cachedCards[i].style.transform = `scale(${scale.toFixed(4)})`;
        }
      };

      triggerRef.current = null;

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

          if (!isDesktop || !noReduced || !pinStageRef.current || !railRef.current) {
            resetCardsFlat();
            return;
          }

          const getHorizontalDistance = () => {
            if (!railRef.current) return 0;
            return Math.max(0, railRef.current.scrollWidth - window.innerWidth);
          };

          if (visibleProjects.length <= 1 || getHorizontalDistance() <= 40) {
            resetCardsFlat();
            return;
          }

          rebuildCardMetrics();

          const tween = gsap.to(railRef.current, {
            x: () => -getHorizontalDistance(),
            ease: 'none',
            scrollTrigger: {
              trigger: pinStageRef.current,
              pin: true,
              start: 'top top',
              end: () => `+=${Math.max(1600, getHorizontalDistance() * 1.4)}`,
              scrub: true,
              refreshPriority: 2,
              invalidateOnRefresh: true,
              onToggle: (self) => {
                const hint = self.isActive ? 'transform, opacity' : 'auto';
                for (let i = 0; i < cachedCards.length; i++) {
                  cachedCards[i].style.willChange = hint;
                }
              },
              onUpdate: updateSpotlight,
              onRefresh: () => {
                rebuildCardMetrics();
                updateSpotlight();
              },
            },
          });

          triggerRef.current = tween.scrollTrigger ?? null;
          window.requestAnimationFrame(updateSpotlight);

          return () => {
            triggerRef.current = null;
          };
        }
      );

      if (hasMountedRef.current) {
        // Sort by refreshPriority (sandbox 3 -> projects 2 -> experience 1) before refreshing downstream pins
        ScrollTrigger.sort();
        ScrollTrigger.refresh(true);
        if (pendingAnchorRef.current && sectionRef.current) {
          pendingAnchorRef.current = false;
          const activeTrigger = triggerRef.current as ScrollTrigger | null;
          const settledTop =
            activeTrigger !== null
              ? activeTrigger.start
              : Math.max(0, window.scrollY + sectionRef.current.getBoundingClientRect().top);
          if (Math.abs(window.scrollY - settledTop) > 4) {
            if (onScrollImmediate) onScrollImmediate(settledTop);
            else window.scrollTo({ top: settledTop, behavior: 'auto' });
          }
          ScrollTrigger.update();
        }
      } else {
        hasMountedRef.current = true;
      }
    },
    { scope: sectionRef, dependencies: [selectedCategory], revertOnUpdate: true }
  );

  const isSingleCard = visibleProjects.length <= 1;

  return (
    <section id="projects" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={pinStageRef}
        className="flex min-h-[100svh] w-full flex-col justify-center py-12 lg:min-h-dvh lg:justify-start lg:pt-[74px] lg:pb-4"
      >
        <div className="mx-auto mb-3.5 flex w-full max-w-[1380px] flex-col justify-between gap-3 px-5 sm:px-10 lg:flex-row lg:items-end">
          <div className="max-w-[700px]">
            <h2
              className="font-editorial text-[44px] leading-[1.02] sm:text-[58px]"
              style={{ textShadow: 'var(--text-halo-strong)' }}
            >
              Featured Projects
            </h2>
            <p
              className="mt-1.5 text-[15.5px] leading-relaxed"
              style={{ color: 'var(--text-secondary)', textShadow: 'var(--text-halo-strong)' }}
            >
              Open-source apps, developer tools, and hardware research from my GitHub.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter projects by category"
            className="flex flex-wrap items-center gap-2"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className="filter-pill"
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-clip">
          <div
            ref={railRef}
            className={
              isSingleCard
                ? 'mx-auto flex w-full max-w-[1380px] flex-col items-center gap-5 px-5 sm:px-10'
                : 'mx-auto flex w-full max-w-[1380px] flex-col gap-5 px-5 sm:px-10 lg:mx-0 lg:w-max lg:max-w-none lg:flex-row lg:items-stretch lg:px-[max(6vw,calc((100vw-880px)/2))]'
            }
          >
            {visibleProjects.map((project) => (
              <ProjectOrbitCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
