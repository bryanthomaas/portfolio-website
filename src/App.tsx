import { memo, startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChapterProgressRail } from './components/ChapterProgressRail';
import { ContactSection } from './components/ContactSection';
import EasterEggFlowers from './components/EasterEggFlowers';
import { EducationSection } from './components/EducationSection';
import { ExperienceSection } from './components/ExperienceSection';
import { FeaturedProjectsOrbit } from './components/FeaturedProjectsOrbit';
import { HeroOverviewSection } from './components/HeroOverviewSection';
import { IntroLoader, shouldRunIntro } from './components/IntroLoader';
import { Modals } from './components/Modals';
import { PortfolioFooter } from './components/PortfolioFooter';
import { PortfolioNavbar, type SectionId } from './components/PortfolioNavbar';
import { PoppySeaCanvas } from './components/stage/PoppySeaCanvas';
import { VortexHorizonCanvas } from './components/stage/VortexHorizonCanvas';
import { TechnicalStackSection } from './components/TechnicalStackSection';
import { PROFILE } from './content';
import { useLenisGsap } from './hooks/useLenisGsap';
import { usePortfolioShortcuts } from './hooks/usePortfolioShortcuts';
import { useRimLight } from './hooks/useRimLight';
import type { StoryMotionRef } from './types/story';

const MemoNavbar = memo(PortfolioNavbar);
const MemoProgressRail = memo(ChapterProgressRail);
const MemoHero = memo(HeroOverviewSection);
const MemoStack = memo(TechnicalStackSection);
const MemoEducation = memo(EducationSection);
const MemoContact = memo(ContactSection);
const MemoFlowers = memo(EasterEggFlowers);
const MemoFooter = memo(PortfolioFooter);

const SECTION_IDS: readonly SectionId[] = [
  'hero',
  'projects',
  'stack',
  'experience',
  'education',
  'contact',
];

function dismissSkeletonShell(immediate = false) {
  const el = document.getElementById('app-skeleton');
  if (!el) return;
  if (immediate) {
    el.remove();
    return;
  }
  if (el.classList.contains('is-ready')) return;
  el.classList.add('is-ready');
  window.setTimeout(() => el.remove(), 280);
}

export function App() {
  const { scrollToSection } = useLenisGsap();
  const rootRef = useRef<HTMLDivElement>(null);

  const initialIntroRef = useRef<boolean | null>(null);
  if (initialIntroRef.current === null) {
    initialIntroRef.current = shouldRunIntro();
  }
  const [showIntro, setShowIntro] = useState<boolean>(initialIntroRef.current);
  const [heroUiVisible, setHeroUiVisible] = useState<boolean>(!initialIntroRef.current);
  // Defer below-the-fold sections out of initial boot while the intro veil plays so the hero reveals on an idle thread
  const [belowFoldStage, setBelowFoldStage] = useState<number>(initialIntroRef.current ? 0 : 4);
  const [activeSection, setActiveSection] = useState<SectionId>('hero');
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [copiedChannel, setCopiedChannel] = useState<'email' | 'phone' | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastExiting, setToastExiting] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const toastExitTimerRef = useRef<number | null>(null);
  const stageReadyRef = useRef({ firstFrame: false, fontsLoaded: false });

  const tryDismissSkeleton = useCallback(() => {
    if (stageReadyRef.current.firstFrame && stageReadyRef.current.fontsLoaded) {
      dismissSkeletonShell();
    }
  }, []);

  const handleFirstFrame = useCallback(() => {
    stageReadyRef.current.firstFrame = true;
    tryDismissSkeleton();
  }, [tryDismissSkeleton]);

  useEffect(() => {
    let active = true;
    let refreshRafId = 0;

    if (initialIntroRef.current) {
      dismissSkeletonShell(true);
    }

    const ceilingTimer = initialIntroRef.current
      ? 0
      : window.setTimeout(() => dismissSkeletonShell(), 650);

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    fontsReady.then(() => {
      if (!active) return;
      stageReadyRef.current.fontsLoaded = true;
      if (!initialIntroRef.current) {
        tryDismissSkeleton();
        refreshRafId = window.requestAnimationFrame(() => {
          if (active) ScrollTrigger.refresh();
        });
      }
    });

    return () => {
      active = false;
      if (ceilingTimer) window.clearTimeout(ceilingTimer);
      if (refreshRafId) window.cancelAnimationFrame(refreshRafId);
    };
  }, [tryDismissSkeleton]);

  // Progressively mount below-the-fold sections in light slices once the intro reveal has settled
  useEffect(() => {
    if (showIntro || belowFoldStage >= 4) return;
    let active = true;
    const t1 = window.setTimeout(() => {
      if (active) startTransition(() => setBelowFoldStage((s) => Math.max(s, 1)));
    }, 80);
    const t2 = window.setTimeout(() => {
      if (active) startTransition(() => setBelowFoldStage((s) => Math.max(s, 2)));
    }, 240);
    const t3 = window.setTimeout(() => {
      if (active) startTransition(() => setBelowFoldStage((s) => Math.max(s, 3)));
    }, 400);
    const t4 = window.setTimeout(() => {
      if (active) startTransition(() => setBelowFoldStage(4));
    }, 560);

    return () => {
      active = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [showIntro, belowFoldStage]);

  // If the visitor begins scrolling right after hero reveal, kick off below-the-fold mount immediately
  useEffect(() => {
    if (!heroUiVisible || belowFoldStage >= 4) return;
    const mountAllEarly = () => {
      startTransition(() => setBelowFoldStage(4));
    };
    window.addEventListener('wheel', mountAllEarly, { passive: true, once: true });
    window.addEventListener('touchstart', mountAllEarly, { passive: true, once: true });
    return () => {
      window.removeEventListener('wheel', mountAllEarly);
      window.removeEventListener('touchstart', mountAllEarly);
    };
  }, [heroUiVisible, belowFoldStage]);

  // Single consolidated ScrollTrigger refresh once all below-the-fold pinned sections are mounted
  useEffect(() => {
    if (!initialIntroRef.current || belowFoldStage < 4) return;
    const rafId = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(rafId);
  }, [belowFoldStage]);

  const showToast = useCallback((msg: string) => {
    setToastExiting(false);
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (toastExitTimerRef.current) window.clearTimeout(toastExitTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastExiting(true);
      toastExitTimerRef.current = window.setTimeout(() => {
        setToastMsg(null);
        setToastExiting(false);
      }, 220);
    }, 2400);
  }, []);

  const motionRef = useRef<StoryMotionRef>({
    scrollProgress: 0,
    pointerX: 0,
    pointerY: 0,
    reducedMotion: false,
    introFlare: initialIntroRef.current ? 1 : 0,
    introPulse: 0,
    introMeadowHide: initialIntroRef.current ? 1 : 0,
    introVeilOpaque: Boolean(initialIntroRef.current),
    stageReady: false,
    meadowReady: false,
    introSettled: !initialIntroRef.current,
  });

  useRimLight(rootRef, motionRef);

  const handleNavigate = useCallback(
    (selectorOrTop: string | number) => {
      if (typeof selectorOrTop === 'string' && selectorOrTop !== '#hero' && belowFoldStage < 4) {
        setBelowFoldStage(4);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => scrollToSection(selectorOrTop));
        });
        return;
      }
      scrollToSection(selectorOrTop);
    },
    [belowFoldStage, scrollToSection]
  );

  const handleCopyEmail = useCallback(() => {
    navigator.clipboard?.writeText(PROFILE.email).then(
      () => showToast(`Copied ${PROFILE.email} to clipboard`),
      () => showToast(`Email: ${PROFILE.email}`)
    );
    setCopiedChannel('email');
    window.setTimeout(() => setCopiedChannel(null), 2200);
  }, [showToast]);

  const handleCopyPhone = useCallback(() => {
    navigator.clipboard?.writeText(PROFILE.phone).then(
      () => showToast(`Copied ${PROFILE.phone} to clipboard`),
      () => showToast(`Phone: ${PROFILE.phone}`)
    );
    setCopiedChannel('phone');
    window.setTimeout(() => setCopiedChannel(null), 2200);
  }, [showToast]);

  const handleToggleSearch = useCallback(() => setIsSearchOpen((prev) => !prev), []);
  const handleCloseSearch = useCallback(() => setIsSearchOpen(false), []);
  const handleOpenResume = useCallback(() => {
    setBelowFoldStage(4);
    setIsResumeOpen(true);
  }, []);
  const handleCloseResume = useCallback(() => setIsResumeOpen(false), []);
  const handleRevealHero = useCallback(() => setHeroUiVisible(true), []);
  const handleIntroComplete = useCallback(() => setShowIntro(false), []);
  const handleBackToTop = useCallback(() => handleNavigate('#hero'), [handleNavigate]);
  const handleMailtoTriggered = useCallback(
    () => showToast(`Opening email client for ${PROFILE.email}...`),
    [showToast]
  );

  usePortfolioShortcuts({
    onToggleSearch: handleToggleSearch,
    onOpenResume: handleOpenResume,
    onCopyEmail: handleCopyEmail,
    onCopyPhone: handleCopyPhone,
    onNavigate: handleNavigate,
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncReduced = () => {
      motionRef.current.reducedMotion = mq.matches;
    };
    syncReduced();
    mq.addEventListener('change', syncReduced);

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      motionRef.current.scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

      const probeY = window.innerHeight * 0.38;
      let detected: SectionId = 'hero';
      for (let i = 0; i < SECTION_IDS.length; i++) {
        const id = SECTION_IDS[i];
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= probeY) detected = id;
      }
      setActiveSection((prev) => (prev === detected ? prev : detected));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (motionRef.current.reducedMotion) return;
      motionRef.current.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      motionRef.current.pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      mq.removeEventListener('change', syncReduced);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (toastExitTimerRef.current) window.clearTimeout(toastExitTimerRef.current);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative min-h-screen ${showIntro ? 'intro-active' : ''}`}>
      <VortexHorizonCanvas motionRef={motionRef} onFirstFrame={handleFirstFrame} />
      <PoppySeaCanvas motionRef={motionRef} />

      {showIntro && (
        <IntroLoader
          motionRef={motionRef}
          onRevealHero={handleRevealHero}
          onComplete={handleIntroComplete}
        />
      )}

      <MemoNavbar
        activeSection={activeSection}
        uiVisible={heroUiVisible}
        isSearchOpen={isSearchOpen}
        onToggleSearch={handleToggleSearch}
        onCloseSearch={handleCloseSearch}
        onNavigate={handleNavigate}
        onOpenResume={handleOpenResume}
        onCopyEmail={handleCopyEmail}
        onCopyPhone={handleCopyPhone}
      />

      <MemoProgressRail
        activeSection={activeSection}
        uiVisible={heroUiVisible}
        onNavigate={handleNavigate}
      />

      <main>
        <MemoHero
          uiVisible={heroUiVisible}
          showSandbox={belowFoldStage >= 1}
          onNavigate={handleNavigate}
        />
        {belowFoldStage >= 2 && <FeaturedProjectsOrbit />}
        {belowFoldStage >= 3 && <MemoStack />}
        {belowFoldStage >= 3 && <ExperienceSection />}
        {belowFoldStage >= 4 && <MemoEducation />}
        {belowFoldStage >= 4 && (
          <MemoContact
            onCopyEmail={handleCopyEmail}
            onCopyPhone={handleCopyPhone}
            onMailtoTriggered={handleMailtoTriggered}
            copiedChannel={copiedChannel}
          />
        )}
        {belowFoldStage >= 4 && <MemoFlowers />}
      </main>

      {belowFoldStage >= 4 && (
        <MemoFooter onOpenResume={handleOpenResume} onBackToTop={handleBackToTop} />
      )}

      {belowFoldStage >= 4 && (
        <Modals isResumeOpen={isResumeOpen} onCloseResume={handleCloseResume} />
      )}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`glass-chrome toast-banner fixed right-4 left-4 z-50 flex items-center justify-center gap-2.5 rounded-full px-4 py-2.5 text-[13px] font-medium sm:right-5 sm:left-auto ${toastExiting ? 'is-exiting' : ''}`}
          style={{
            bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
            color: 'var(--text-primary)',
          }}
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--crimson-400)' }}
          />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
