import { PROFILE } from '../content';

interface PortfolioFooterProps {
  readonly onOpenResume: () => void;
  readonly onBackToTop: () => void;
}

export function PortfolioFooter({ onOpenResume, onBackToTop }: PortfolioFooterProps) {
  return (
    <footer className="relative z-10 mx-auto w-full max-w-[1240px] px-5 pb-12 sm:px-10">
      <div className="glass-chrome flex flex-col items-center justify-between gap-4 rounded-3xl px-6 py-4 sm:flex-row">
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          {PROFILE.name} · Computer Engineer · Software Developer
        </span>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
          >
            GitHub
          </a>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
          >
            LinkedIn
          </a>
          <a href={`mailto:${PROFILE.email}`} className="btn btn-ghost btn-sm">
            Email
          </a>
          <button type="button" onClick={onOpenResume} className="btn btn-surface btn-sm">
            Resume
          </button>
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              onBackToTop();
            }}
            className="btn btn-primary btn-sm"
          >
            Back to Top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
