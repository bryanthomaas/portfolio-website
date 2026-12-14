import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { PROFILE } from '../content';
import { renderHighlightedCopy } from '../lib/highlightMetrics';
import AlgoSandbox3D from './AlgoSandbox3D';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroOverviewSectionProps {
  readonly uiVisible: boolean;
  readonly showSandbox?: boolean;
  readonly onNavigate: (selector: string) => void;
}

export function HeroOverviewSection({
  uiVisible,
  showSandbox = true,
  onNavigate,
}: HeroOverviewSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const sandboxPinRef = useRef<HTMLDivElement>(null);
  const dwellFillRef = useRef<HTMLDivElement>(null);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 40;
      setHasScrolled((prev) => (prev === scrolled ? prev : scrolled));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth Hero entrance choreography once the blazing black-hole intro finishes
  useGSAP(
    () => {
      if (!heroCopyRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const rule = heroCopyRef.current.querySelector<HTMLElement>('.hero-kicker-rule');
      const title = heroCopyRef.current.querySelector<HTMLElement>('.hero-reveal-line');
      const items = gsap.utils.toArray<HTMLElement>('.hero-fade-item', heroCopyRef.current);
      const cue = heroCopyRef.current.querySelector<HTMLElement>('.scroll-cue-btn');
      const animTargets = [title, ...items].filter(Boolean) as HTMLElement[];

      if (!uiVisible) {
        // Keep opacity at 0.001 (invisible in 8-bit) while behind the black intro veil so Chrome pre-rasterizes
        // the 132px display heading, shadows, and button backdrop layers before the reveal frame.
        gsap.set(heroCopyRef.current, { opacity: 1, pointerEvents: 'none' });
        gsap.set(animTargets, { opacity: 0.001, willChange: 'transform, opacity' });
        if (title) gsap.set(title, { y: 26 });
        gsap.set(items, { y: 16 });
        if (rule) gsap.set(rule, { scaleX: 0.001, transformOrigin: 'center center', willChange: 'transform' });
        if (cue) gsap.set(cue, { opacity: 0.001 });
        return;
      }

      if (reduced) {
        gsap.set(heroCopyRef.current, { opacity: 1, pointerEvents: 'auto' });
        gsap.set(animTargets, { opacity: 1, y: 0, clearProps: 'willChange' });
        if (cue) gsap.set(cue, { opacity: 1 });
        if (rule) gsap.set(rule, { scaleX: 1, transformOrigin: 'center center' });
        return;
      }

      gsap.set(heroCopyRef.current, { opacity: 1, pointerEvents: 'auto' });
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(animTargets, { clearProps: 'willChange,transform' });
          if (rule) gsap.set(rule, { clearProps: 'willChange' });
          if (cue) gsap.set(cue, { clearProps: 'opacity' });
        },
      });
      if (rule) {
        tl.to(rule, { scaleX: 1, duration: 0.52, ease: 'power3.out' }, 0);
      }
      if (title) {
        tl.to(title, { y: 0, opacity: 1, duration: 0.68, ease: 'power3.out' }, 0.06);
      }
      tl.to(items, { y: 0, opacity: 1, duration: 0.56, stagger: 0.07, ease: 'power2.out' }, 0.14);
      if (cue) {
        tl.to(cue, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0.34);
      }
    },
    { scope: sectionRef, dependencies: [uiVisible] }
  );

  // Gentle GSAP pin dwell (~650px) so visitors naturally pause and interact with the 3D Sandbox
  useGSAP(
    () => {
      if (!showSandbox) return;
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
          if (!isDesktop || !noReduced || !sandboxPinRef.current) return;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sandboxPinRef.current,
              pin: true,
              start: 'center center',
              end: '+=650',
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          });

          if (dwellFillRef.current) {
            tl.fromTo(
              dwellFillRef.current,
              { scaleX: 0 },
              { scaleX: 1, ease: 'none', transformOrigin: 'left center' }
            );
          }
        }
      );
    },
    { scope: sectionRef, dependencies: [showSandbox], revertOnUpdate: true }
  );

  return (
    <section id="hero" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={heroCopyRef}
        className="relative mx-auto flex min-h-[100svh] w-full max-w-[1040px] flex-col items-center justify-center px-5 pt-24 pb-[19svh] text-center sm:pt-28 sm:pb-[22svh]"
      >
        <div className="flex flex-col items-center">
          <div className="hero-fade-item hero-kicker flex flex-col items-center gap-2.5">
            <span className="hero-kicker-rule" aria-hidden="true" />
            <span
              className="text-[13px] font-medium tracking-[0.01em] sm:text-[13.5px]"
              style={{
                color: 'var(--ice-100)',
                textShadow: 'var(--text-halo-meta)',
              }}
            >
              {PROFILE.roleSubtitle}
            </span>
          </div>

          <h1
            className="hero-reveal-line font-editorial mt-4 text-[54px] leading-[0.96] tracking-[-0.03em] sm:mt-5 sm:text-[96px] md:text-[116px] lg:text-[132px]"
            style={{
              color: 'var(--text-primary)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {PROFILE.name}
          </h1>

          <h2
            className="hero-fade-item mt-4 max-w-[840px] text-[19px] leading-[1.3] font-semibold tracking-[-0.02em] sm:mt-5 sm:text-[28px] lg:text-[32px]"
            style={{
              color: 'var(--text-primary)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {PROFILE.headline}
          </h2>

          <p
            className="hero-fade-item mt-4 max-w-[660px] text-[15px] leading-[1.66] sm:mt-5 sm:text-[17px] sm:leading-[1.7]"
            style={{
              color: 'var(--text-body)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {renderHighlightedCopy(PROFILE.bio)}
          </p>

          <div className="hero-fade-item mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:mt-9 sm:gap-3">
            <a
              href="#projects"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#projects');
              }}
              className="btn btn-primary"
            >
              View Projects
            </a>

            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={PROFILE.resumePdfFilename}
              className="btn btn-surface"
            >
              Download Resume ↓
            </a>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="btn btn-surface"
            >
              GitHub
            </a>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              className="btn btn-surface"
            >
              LinkedIn
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('#sandbox')}
          aria-label="Scroll down to explore"
          className={`scroll-cue-btn ${hasScrolled ? 'is-hidden' : ''}`}
        >
          <span className="scroll-cue-pill">
            <span>Scroll to explore</span>
            <ChevronDown className="scroll-cue-arrow h-4 w-4" aria-hidden="true" />
          </span>
          <span className="scroll-cue-track" aria-hidden="true">
            <span className="scroll-cue-drop" />
          </span>
        </button>
      </div>

      {/* Enlarged 3D Pathfinding Sandbox with gentle GSAP pin dwell */}
      {showSandbox && (
        <div id="sandbox" className="mx-auto w-full max-w-[1260px] px-3.5 py-8 sm:px-8 sm:py-10 lg:py-16">
          <div ref={sandboxPinRef} className="w-full">
            <div className="glass-panel p-4 sm:p-8">
              <AlgoSandbox3D />

              <div
                className="mt-5 hidden items-center justify-between gap-4 pt-3.5 lg:flex"
                style={{ borderTop: '1px solid var(--border-glass-subtle)' }}
              >
                <div className="flex flex-1 items-center gap-3">
                  <span className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                    Try painting obstacles, or keep scrolling
                  </span>
                  <div
                    aria-hidden="true"
                    className="h-[3px] max-w-[200px] flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: 'rgba(233, 241, 252, 0.14)' }}
                  >
                    <div
                      ref={dwellFillRef}
                      className="h-full w-full rounded-full"
                      style={{
                        transform: 'scaleX(0)',
                        background: 'linear-gradient(90deg, var(--crimson-500) 0%, var(--ice-pure) 100%)',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('#projects')}
                  className="btn btn-ghost btn-sm"
                >
                  <span>Skip to Projects</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
