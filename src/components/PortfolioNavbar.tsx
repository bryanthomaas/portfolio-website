import React, { useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { PROFILE } from '../content';
import { BrandLogo } from './BrandLogo';
import { QuickSearchPopover } from './nav/QuickSearchPopover';

export type SectionId = 'hero' | 'projects' | 'stack' | 'education' | 'experience' | 'contact';

interface PortfolioNavbarProps {
  readonly activeSection: SectionId;
  readonly uiVisible: boolean;
  readonly isSearchOpen: boolean;
  readonly onToggleSearch: () => void;
  readonly onCloseSearch: () => void;
  readonly onNavigate: (selector: string) => void;
  readonly onOpenResume: () => void;
  readonly onCopyEmail: () => void;
  readonly onCopyPhone: () => void;
}

const NAV_LINKS: readonly { readonly id: SectionId; readonly label: string; readonly href: string }[] = [
  { id: 'hero', label: 'Overview', href: '#hero' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'stack', label: 'Stack', href: '#stack' },
  { id: 'experience', label: 'Experience', href: '#experience' },
  { id: 'education', label: 'Education', href: '#education' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export function PortfolioNavbar({
  activeSection,
  uiVisible,
  isSearchOpen,
  onToggleSearch,
  onCloseSearch,
  onNavigate,
  onOpenResume,
  onCopyEmail,
  onCopyPhone,
}: PortfolioNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    event.currentTarget.blur();
    setMobileOpen(false);
    onCloseSearch();
    onNavigate(href);
  };

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-4 z-40 px-4 transition-opacity duration-500 sm:top-5 sm:px-6"
      style={{ opacity: uiVisible ? 1 : 0 }}
    >
      <a
        href="#hero"
        onClick={(e) => handleLinkClick(e, '#hero')}
        className="skip-link pointer-events-auto"
      >
        Skip to content
      </a>

      <nav
        aria-label="Primary controls"
        className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3"
      >
        {/* Top-left tucked brand emblem */}
        <a
          href="#hero"
          aria-label={`${PROFILE.name} home`}
          onClick={(e) => handleLinkClick(e, '#hero')}
          className="hud-corner-chip pointer-events-auto flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-full px-2.5 py-1.5 pr-3.5 no-underline"
        >
          <BrandLogo size={30} />
          <span
            className="hidden whitespace-nowrap text-[13.5px] font-semibold tracking-[-0.015em] sm:inline"
            style={{ color: 'var(--text-primary)' }}
          >
            {PROFILE.name}
          </span>
        </a>

        {/* Top-right tucked essential actions */}
        <div className="hud-corner-chip pointer-events-auto flex items-center gap-1.5 rounded-full p-1.5">
          <QuickSearchPopover
            isOpen={isSearchOpen}
            onToggle={onToggleSearch}
            onClose={onCloseSearch}
            onNavigate={onNavigate}
            onOpenResume={onOpenResume}
            onCopyEmail={onCopyEmail}
            onCopyPhone={onCopyPhone}
          />

          <a
            href={PROFILE.resumePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={PROFILE.resumePdfFilename}
            className="btn btn-primary btn-sm"
          >
            <span>Resume ↓</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="btn btn-surface btn-sm lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="pointer-events-auto mt-2.5 flex justify-end lg:hidden">
          <div
            className="glass-chrome drawer-reveal flex w-full max-w-[300px] flex-col gap-1 rounded-2xl p-2.5"
            role="menu"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className="flex min-h-[42px] items-center justify-between rounded-xl px-3.5 text-[14px] font-medium no-underline"
                  style={{
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                  }}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold no-underline"
              style={{
                backgroundColor: 'var(--pill-solid-bg)',
                color: 'var(--pill-solid-text)',
              }}
            >
              <Download className="h-4 w-4" />
              <span>Download Resume ↓</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
