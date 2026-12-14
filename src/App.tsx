import { useCallback, useEffect, useRef, useState } from 'react';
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
    if (showIntro) {
      dismissSkeletonShell(true);
      return;
    }

    let active = true;
    const ceilingTimer = window.setTimeout(() => dismissSkeletonShell(), 650);
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    fontsReady.then(() => {
      if (!active) return;
      stageReadyRef.current.fontsLoaded = true;
      tryDismissSkeleton();
    });

    return () => {
      active = false;
      window.clearTimeout(ceilingTimer);
    };
  }, [showIntro, tryDismissSkeleton]);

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
    introFlare: showIntro ? 1 : 0,
    introPulse: 0,
    introMeadowHide: showIntro ? 1 : 0,
    introVeilOpaque: showIntro,
  });

  useRimLight(rootRef, motionRef);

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
  const handleOpenResume = useCallback(() => setIsResumeOpen(true), []);

  usePortfolioShortcuts({
    onToggleSearch: handleToggleSearch,
    onOpenResume: handleOpenResume,
    onCopyEmail: handleCopyEmail,
    onCopyPhone: handleCopyPhone,
    onNavigate: scrollToSection,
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
    <div ref={rootRef} className="relative min-h-screen">
      <VortexHorizonCanvas motionRef={motionRef} onFirstFrame={handleFirstFrame} />
      <PoppySeaCanvas motionRef={motionRef} />

      {showIntro && (
        <IntroLoader
          motionRef={motionRef}
          onRevealHero={() => setHeroUiVisible(true)}
          onComplete={() => setShowIntro(false)}
        />
      )}

      <PortfolioNavbar
        activeSection={activeSection}
        uiVisible={heroUiVisible}
        isSearchOpen={isSearchOpen}
        onToggleSearch={handleToggleSearch}
        onCloseSearch={handleCloseSearch}
        onNavigate={scrollToSection}
        onOpenResume={handleOpenResume}
        onCopyEmail={handleCopyEmail}
        onCopyPhone={handleCopyPhone}
      />

      <ChapterProgressRail
        activeSection={activeSection}
        uiVisible={heroUiVisible}
        onNavigate={scrollToSection}
      />

      <main>
        <HeroOverviewSection uiVisible={heroUiVisible} onNavigate={scrollToSection} />
        <FeaturedProjectsOrbit />
        <TechnicalStackSection />
        <ExperienceSection />
        <EducationSection />
        <ContactSection
          onCopyEmail={handleCopyEmail}
          onCopyPhone={handleCopyPhone}
          onMailtoTriggered={() => showToast(`Opening email client for ${PROFILE.email}...`)}
          copiedChannel={copiedChannel}
        />
        <EasterEggFlowers />
      </main>

      <PortfolioFooter
        onOpenResume={handleOpenResume}
        onBackToTop={() => scrollToSection('#hero')}
      />

      <Modals isResumeOpen={isResumeOpen} onCloseResume={() => setIsResumeOpen(false)} />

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
