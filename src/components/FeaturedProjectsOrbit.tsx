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

export const FeaturedProjectsOrbit = memo(function FeaturedProjectsOrbit() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const sectionRef = useRef<HTMLElement>(null);
  const pinStageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);

  const visibleProjects = useMemo(() => {
    if (selectedCategory === 'all') return PROJECTS;
    return PROJECTS.filter((p) => p.categories.includes(selectedCategory));
  }, [selectedCategory]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      const updateSpotlight = () => {
        if (!railRef.current) return;
        const vw = window.innerWidth;
        const cards = railRef.current.querySelectorAll<HTMLElement>('.project-orbit-card');
        if (vw < 1024) {
          for (let i = 0; i < cards.length; i++) {
            cards[i].style.opacity = '1';
            cards[i].style.transform = 'none';
          }
          return;
        }

        const viewportCenter = vw * 0.5;
        const innerFocusRadius = vw * 0.19;
        const outerFadeRadius = vw * 0.48;
        const fadeSpan = Math.max(1, outerFadeRadius - innerFocusRadius);

        // Batch reads before writes so ScrollTrigger ticks never thrash layout
        const rects = Array.from(cards, (card) => card.getBoundingClientRect());
        for (let i = 0; i < cards.length; i++) {
          const rect = rects[i];
          const cardCenter = rect.left + rect.width * 0.5;
          const distFromCenter = Math.abs(cardCenter - viewportCenter);
          const norm = Math.max(0, Math.min(1, (distFromCenter - innerFocusRadius) / fadeSpan));
          const eased = 1 - norm * norm * (3 - 2 * norm);
          const alpha = 0.08 + 0.92 * eased;
          const scale = 0.91 + 0.09 * eased;
          cards[i].style.opacity = alpha.toFixed(3);
          cards[i].style.transform = `scale(${scale.toFixed(4)})`;
        }
      };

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
            if (railRef.current) {
              gsap.set(railRef.current, { clearProps: 'transform' });
              const cards = railRef.current.querySelectorAll<HTMLElement>('.project-orbit-card');
              for (let i = 0; i < cards.length; i++) {
                cards[i].style.opacity = '1';
                cards[i].style.transform = 'none';
              }
            }
            return;
          }

          const getHorizontalDistance = () => {
            if (!railRef.current) return 0;
            return Math.max(0, railRef.current.scrollWidth - window.innerWidth);
          };

          if (getHorizontalDistance() <= 40) {
            gsap.set(railRef.current, { x: 0 });
            updateSpotlight();
            return;
          }

          gsap.to(railRef.current, {
            x: () => -getHorizontalDistance(),
            ease: 'none',
            scrollTrigger: {
              trigger: pinStageRef.current,
              pin: true,
              start: 'top top',
              end: () => `+=${Math.max(1600, getHorizontalDistance() * 1.4)}`,
              scrub: 0.75,
              invalidateOnRefresh: true,
              onUpdate: updateSpotlight,
              onRefresh: updateSpotlight,
            },
          });

          window.requestAnimationFrame(updateSpotlight);
        }
      );

      if (hasMountedRef.current) {
        window.requestAnimationFrame(() => ScrollTrigger.refresh());
      } else {
        hasMountedRef.current = true;
      }
    },
    { scope: sectionRef, dependencies: [selectedCategory], revertOnUpdate: true }
  );

  return (
    <section id="projects" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={pinStageRef}
        className="flex min-h-[100svh] w-full flex-col justify-center py-16 lg:min-h-dvh lg:justify-start lg:pt-[84px] lg:pb-4"
      >
        <div className="mx-auto mb-3.5 flex w-full max-w-[1220px] flex-col justify-between gap-3 px-5 sm:px-10 lg:flex-row lg:items-end">
          <div className="max-w-[640px]">
            <h2
              className="font-editorial text-[40px] leading-[1.02] sm:text-[48px]"
              style={{ textShadow: 'var(--text-halo-strong)' }}
            >
              Featured Projects
            </h2>
            <p
              className="mt-1 text-[14.5px] leading-relaxed"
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
                onClick={() => setSelectedCategory(cat.id)}
                className="filter-pill"
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="horizontal-edge-fade w-full">
          <div
            ref={railRef}
            className="mx-auto flex w-full max-w-[1220px] flex-col gap-6 px-5 sm:px-10 lg:mx-0 lg:w-max lg:max-w-none lg:flex-row lg:items-stretch lg:px-[max(8vw,calc((100vw-760px)/2))]"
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
