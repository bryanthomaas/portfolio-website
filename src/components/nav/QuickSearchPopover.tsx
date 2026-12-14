import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search } from 'lucide-react';
import { PROFILE, PROJECTS, SKILLS } from '../../content';

interface QuickSearchPopoverProps {
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  readonly onClose: () => void;
  readonly onNavigate: (selector: string) => void;
  readonly onOpenResume: () => void;
  readonly onCopyEmail: () => void;
  readonly onCopyPhone: () => void;
}

const COMMAND_ITEMS = [
  { group: 'Navigation', label: 'Overview & 3D A* Sandbox', keyHint: 'G H', scroll: '#hero' },
  { group: 'Navigation', label: `Featured Projects (${PROJECTS.length})`, keyHint: 'G P', scroll: '#projects' },
  { group: 'Navigation', label: `Technical Stack (${SKILLS.length})`, keyHint: 'G S', scroll: '#stack' },
  { group: 'Navigation', label: 'Professional Experience', keyHint: 'G X', scroll: '#experience' },
  { group: 'Navigation', label: 'Education Credentials', keyHint: 'G E', scroll: '#education' },
  { group: 'Navigation', label: 'Contact & Direct Channels', keyHint: 'G C', scroll: '#contact' },
  { group: 'Actions', label: 'Download Official Resume PDF (146 KB)', keyHint: 'D', action: 'download-pdf' },
  { group: 'Actions', label: 'Open Printable Engineering Resume', keyHint: 'R', action: 'resume' },
  { group: 'Actions', label: `Copy Email (${PROFILE.email})`, keyHint: 'C', action: 'copy-email' },
  { group: 'Actions', label: `Copy Phone (${PROFILE.phone})`, keyHint: 'P', action: 'copy-phone' },
  { group: 'Actions', label: `Verify UC CeDiploma (CeDiD: ${PROFILE.credentialId})`, keyHint: 'V', action: 'verify-cediploma' },
  { group: 'Actions', label: 'Open GitHub (@bryanthomaas)', keyHint: '↗', action: 'github' },
  { group: 'Actions', label: 'Open LinkedIn (in/bryanthomas543)', keyHint: '↗', action: 'linkedin' },
] as const;

export function QuickSearchPopover({
  isOpen,
  onToggle,
  onClose,
  onNavigate,
  onOpenResume,
  onCopyEmail,
  onCopyPhone,
}: QuickSearchPopoverProps) {
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const inTrigger = wrapRef.current?.contains(target) ?? false;
      const inDialog = dialogRef.current?.contains(target) ?? false;
      if (!inTrigger && !inDialog) {
        onClose();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const filteredItems = COMMAND_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleSelect = (item: (typeof COMMAND_ITEMS)[number]) => {
    onClose();
    if ('scroll' in item && item.scroll) {
      onNavigate(item.scroll);
      return;
    }

    if (!('action' in item)) return;
    if (item.action === 'resume') {
      onOpenResume();
    } else if (item.action === 'download-pdf') {
      const link = document.createElement('a');
      link.href = PROFILE.resumePdfUrl;
      link.download = PROFILE.resumePdfFilename;
      link.target = '_blank';
      link.click();
    } else if (item.action === 'copy-email') {
      onCopyEmail();
    } else if (item.action === 'copy-phone') {
      onCopyPhone();
    } else if (item.action === 'verify-cediploma') {
      window.open(PROFILE.ceDiplomaUrl, '_blank', 'noopener,noreferrer');
    } else if (item.action === 'github') {
      window.open(PROFILE.githubUrl, '_blank', 'noopener,noreferrer');
    } else if (item.action === 'linkedin') {
      window.open(PROFILE.linkedinUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="btn btn-surface btn-sm"
        aria-label="Search commands (Command K)"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
        <kbd
          className="font-telemetry hidden rounded px-1.5 py-0.5 text-[10.5px] sm:inline-block"
          style={{
            backgroundColor: 'rgba(230, 238, 248, 0.12)',
            color: 'var(--ice-100)',
          }}
        >
          ⌘K
        </kbd>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="false"
            aria-label="Quick navigation and actions"
            className="fixed inset-x-4 z-50 overflow-hidden rounded-[22px] border sm:left-auto sm:right-6 sm:w-[376px]"
            style={{
              top: 'calc(4.6rem + env(safe-area-inset-top, 0px))',
              backgroundColor: 'rgba(7, 11, 22, 0.97)',
              borderColor: 'var(--border-glass-default)',
              boxShadow: '0 18px 42px rgba(2, 5, 12, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
            }}
          >
            <div
              className="px-4 pt-3 pb-2"
              style={{ borderBottom: '1px solid var(--border-glass-subtle)' }}
            >
              <div className="text-[13.5px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--text-primary)' }}>
                Quick Search
              </div>
              <p className="mt-0.5 text-[12px]" style={{ color: 'var(--text-eyebrow)' }}>
                Jump to a section, open the resume, or copy contact details.
              </p>
            </div>

            <div
              className="flex items-center gap-2.5 px-3.5 py-2.5"
              style={{ borderBottom: '1px solid var(--border-glass-subtle)' }}
            >
              <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--crimson-300)' }} />
              <input
                ref={inputRef}
                type="text"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to section or run an action..."
                aria-label="Search commands"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent px-1.5 py-0.5 text-[13px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              <button type="button" onClick={onClose} className="cmd-esc-btn">
                ESC
              </button>
            </div>

            <div
              className="max-h-[min(320px,56dvh)] overflow-y-auto overscroll-contain p-2"
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(234, 242, 252, 0.24) transparent',
              }}
            >
              {(['Navigation', 'Actions'] as const).map((groupName) => {
                const groupItems = filteredItems.filter((i) => i.group === groupName);
                if (groupItems.length === 0) return null;
                return (
                  <React.Fragment key={groupName}>
                    <div className="cmd-group-label">{groupName}</div>
                    {groupItems.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        className="cmd-item"
                        onClick={() => handleSelect(item)}
                      >
                        <span className="truncate text-[12.75px]">{item.label}</span>
                        <kbd>{item.keyHint}</kbd>
                      </button>
                    ))}
                  </React.Fragment>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
