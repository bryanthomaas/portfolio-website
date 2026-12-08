import { useEffect, useRef } from 'react';
import { PROFILE } from '../content';

interface PortfolioShortcutHandlers {
  readonly onToggleSearch: () => void;
  readonly onOpenResume: () => void;
  readonly onCopyEmail: () => void;
  readonly onCopyPhone: () => void;
  readonly onNavigate: (selector: string) => void;
}

const SECTION_CHORDS: Readonly<Record<string, string>> = {
  h: '#hero',
  p: '#projects',
  s: '#stack',
  e: '#education',
  x: '#experience',
  c: '#contact',
};

export function usePortfolioShortcuts({
  onToggleSearch,
  onOpenResume,
  onCopyEmail,
  onCopyPhone,
  onNavigate,
}: PortfolioShortcutHandlers) {
  const gChordActiveRef = useRef(false);
  const gChordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === 'k') {
        e.preventDefault();
        onToggleSearch();
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable ||
        document.querySelector('dialog[open]')
      ) {
        return;
      }

      if (gChordActiveRef.current) {
        gChordActiveRef.current = false;
        if (gChordTimerRef.current) window.clearTimeout(gChordTimerRef.current);
        const dest = SECTION_CHORDS[key];
        if (dest) {
          e.preventDefault();
          onNavigate(dest);
        }
        return;
      }

      if (key === 'g') {
        gChordActiveRef.current = true;
        if (gChordTimerRef.current) window.clearTimeout(gChordTimerRef.current);
        gChordTimerRef.current = window.setTimeout(() => {
          gChordActiveRef.current = false;
        }, 900);
      } else if (key === 'r') {
        e.preventDefault();
        onOpenResume();
      } else if (key === 'd') {
        e.preventDefault();
        const link = document.createElement('a');
        link.href = PROFILE.resumePdfUrl;
        link.download = PROFILE.resumePdfFilename;
        link.target = '_blank';
        link.click();
      } else if (key === 'c') {
        e.preventDefault();
        onCopyEmail();
      } else if (key === 'p') {
        e.preventDefault();
        onCopyPhone();
      } else if (key === 'v') {
        e.preventDefault();
        window.open(PROFILE.ceDiplomaUrl, '_blank', 'noopener,noreferrer');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (gChordTimerRef.current) window.clearTimeout(gChordTimerRef.current);
    };
  }, [onCopyEmail, onCopyPhone, onNavigate, onOpenResume, onToggleSearch]);
}
