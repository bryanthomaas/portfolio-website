import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { PROFILE } from '../content';
import { renderHighlightedCopy } from '../lib/highlightMetrics';
import AlgoSandbox3D from './AlgoSandbox3D';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HERO_NAME_WORDS = PROFILE.name.split(/\s+/);
const HERO_BIO_NODES = renderHighlightedCopy(PROFILE.bio);

interface HeroOverviewSectionProps {
  readonly uiVisible: boolean;
  readonly onNavigate: (selector: string) => void;
}

export function HeroOverviewSection({ uiVisible, onNavigate }: HeroOverviewSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLButtonElement>(null);
  const sandboxPinRef = useRef<HTMLDivElement>(null);
  const dwellFillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lastScrolled = false;
    const onScroll = () => {
      const scrolled = window.scrollY > 40;
      if (scrolled === lastScrolled) return;
      lastScrolled = scrolled;
      scrollCueRef.current?.classList.toggle('is-hidden', scrolled);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Choreographed non-uniform Hero entrance once the intro veil lifts
  useGSAP(
    () => {
      if (!heroCopyRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const rule = heroCopyRef.current.querySelector<HTMLElement>('.hero-kicker-rule');
      const kickerLabel = heroCopyRef.current.querySelector<HTMLElement>('.hero-kicker-label');
      const titleWords = gsap.utils.toArray<HTMLElement>('.hero-title-word', heroCopyRef.current);
      const headline = heroCopyRef.current.querySelector<HTMLElement>('.hero-headline');
      const bio = heroCopyRef.current.querySelector<HTMLElement>('.hero-bio');
      const ctas = gsap.utils.toArray<HTMLElement>('.hero-cta-btn', heroCopyRef.current);
      const cue = heroCopyRef.current.querySelector<HTMLElement>('.scroll-cue-btn');
      const animTargets = [
        kickerLabel,
        ...titleWords,
        headline,
        bio,
        ...ctas,
      ].filter(Boolean) as HTMLElement[];

      if (!uiVisible) {
        // Keep opacity at 0.001 (invisible in 8-bit) behind the intro veil so Chrome pre-rasterizes
        // the display heading, shadows, and button surfaces before the reveal frame.
        gsap.set(heroCopyRef.current, { opacity: 1, pointerEvents: 'none' });
        gsap.set(animTargets, { opacity: 0.001, willChange: 'transform, opacity' });
        if (kickerLabel) gsap.set(kickerLabel, { y: 10 });
        if (titleWords.length) gsap.set(titleWords, { y: 32 });
        if (headline) gsap.set(headline, { y: 22 });
        if (bio) gsap.set(bio, { y: 16 });
        if (ctas.length) gsap.set(ctas, { y: 12 });
        if (rule) gsap.set(rule, { scaleX: 0.001, transformOrigin: 'center center', willChange: 'transform' });
        if (cue) gsap.set(cue, { opacity: 0.001 });
        return;
      }

      if (reduced) {
        gsap.set(heroCopyRef.current, { opacity: 1, pointerEvents: 'auto' });
        gsap.set(animTargets, { opacity: 1, y: 0, clearProps: 'willChange' });
        if (cue) gsap.set(cue, { opacity: 1 });
        if (rule) gsap.set(rule, { scaleX: 1, transformOrigin: 'center center', clearProps: 'willChange' });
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
        tl.to(rule, { scaleX: 1, duration: 0.44, ease: 'power3.out' }, 0);
      }
      if (kickerLabel) {
        tl.to(kickerLabel, { y: 0, opacity: 1, duration: 0.44, ease: 'power3.out' }, 0);
      }
      if (titleWords[0]) {
        tl.to(titleWords[0], { y: 0, opacity: 1, duration: 0.62, ease: 'power3.out' }, 0.08);
      }
      if (titleWords[1]) {
        tl.to(titleWords[1], { y: 0, opacity: 1, duration: 0.62, ease: 'power3.out' }, 0.165);
      }
      if (titleWords.length > 2) {
        tl.to(titleWords.slice(2), { y: 0, opacity: 1, duration: 0.62, stagger: 0.085, ease: 'power3.out' }, 0.25);
      }
      if (headline) {
        tl.to(headline, { y: 0, opacity: 1, duration: 0.54, ease: 'power3.out' }, 0.28);
      }
      if (bio) {
        tl.to(bio, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }, 0.37);
      }
      if (ctas.length) {
        tl.to(ctas, { y: 0, opacity: 1, duration: 0.44, stagger: 0.045, ease: 'power2.out' }, 0.45);
      }
      if (cue) {
        tl.to(cue, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.59);
      }
    },
    { scope: sectionRef, dependencies: [uiVisible] }
  );

  // Gentle GSAP pin dwell (~650px) so visitors naturally pause and interact with the 3D Sandbox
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
          if (!isDesktop || !noReduced || !sandboxPinRef.current) return;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sandboxPinRef.current,
              pin: true,
              start: 'center center',
              end: '+=650',
              scrub: true,
              refreshPriority: 3,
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
    { scope: sectionRef }
  );

  return (
    <section id="hero" ref={sectionRef} className="relative z-10 w-full">
      <div
        ref={heroCopyRef}
        className="relative mx-auto flex min-h-[100svh] w-full max-w-[1180px] flex-col items-center justify-center px-5 pt-22 pb-[16svh] text-center sm:pt-24 sm:pb-[18svh]"
      >
        <div className="flex flex-col items-center">
          <div className="hero-kicker flex flex-col items-center gap-2.5">
            <span className="hero-kicker-rule" aria-hidden="true" />
            <span
              className="hero-kicker-label text-[14px] font-medium tracking-[0.01em] sm:text-[15.5px]"
              style={{
                color: 'var(--ice-100)',
                textShadow: 'var(--text-halo-meta)',
              }}
            >
              {PROFILE.roleSubtitle}
            </span>
          </div>

          <h1
            className="font-editorial mt-4 flex flex-wrap items-baseline justify-center gap-x-[0.26em] text-[60px] leading-[0.94] tracking-[-0.03em] sm:mt-5 sm:text-[108px] md:text-[132px] lg:text-[156px]"
            style={{
              color: 'var(--text-primary)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {HERO_NAME_WORDS.map((word, index) => (
              <span
                key={`${word}-${index}`}
                className="inline-block overflow-hidden py-[0.08em] -my-[0.08em] px-[0.04em] -mx-[0.04em]"
              >
                <span className="hero-title-word inline-block">{word}</span>
              </span>
            ))}
          </h1>

          <h2
            className="hero-headline mt-4 max-w-[960px] text-[22px] leading-[1.24] font-semibold tracking-[-0.022em] sm:mt-5 sm:text-[32px] lg:text-[38px]"
            style={{
              color: 'var(--text-primary)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {PROFILE.headline}
          </h2>

          <p
            className="hero-bio mt-4 max-w-[760px] text-[16px] leading-[1.68] sm:mt-5 sm:text-[18.5px] lg:text-[19.5px]"
            style={{
              color: 'var(--text-body)',
              textShadow: 'var(--text-halo-strong)',
            }}
          >
            {HERO_BIO_NODES}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:mt-8 sm:gap-3">
            <a
              href="#projects"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#projects');
              }}
              className="hero-cta-btn btn btn-primary"
            >
              View Projects
            </a>

            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={PROFILE.resumePdfFilename}
              className="hero-cta-btn btn btn-surface"
            >
              Download Resume ↓
            </a>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="hero-cta-btn btn btn-surface"
            >
              GitHub
            </a>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              className="hero-cta-btn btn btn-surface"
            >
              LinkedIn
            </a>
          </div>
        </div>

        <button
          ref={scrollCueRef}
          type="button"
          onClick={() => onNavigate('#sandbox')}
          aria-label="Scroll down to explore"
          className="scroll-cue-btn"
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

      {/* Full-width, compact-height 3D Pathfinding Sandbox with gentle GSAP pin dwell */}
      <div id="sandbox" className="mx-auto w-full max-w-[1380px] px-3.5 py-5 sm:px-8 sm:py-6 lg:py-8">
        <div ref={sandboxPinRef} className="w-full">
          <div className="glass-panel p-3.5 sm:p-5">
            <AlgoSandbox3D />

            <div
              className="mt-3 hidden items-center justify-between gap-4 pt-2.5 lg:flex"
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
    </section>
  );
}
