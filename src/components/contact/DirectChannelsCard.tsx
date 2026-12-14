import { Check, Mail, MapPin, Phone } from 'lucide-react';
import { PROFILE } from '../../content';

interface DirectChannelsCardProps {
  readonly onCopyEmail: () => void;
  readonly onCopyPhone: () => void;
  readonly copiedChannel: 'email' | 'phone' | null;
}

export function DirectChannelsCard({
  onCopyEmail,
  onCopyPhone,
  copiedChannel,
}: DirectChannelsCardProps) {
  return (
    <article className="glass-panel flex flex-col justify-between p-6 sm:p-8">
      <div>
        <div
          className="mb-6 flex items-center gap-4 pb-5"
          style={{ borderBottom: '1px solid var(--border-glass-subtle)' }}
        >
          <div
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border"
            style={{
              backgroundColor: 'var(--obsidian-900)',
              borderColor: 'var(--border-glass-default)',
            }}
          >
            <img
              src={PROFILE.portraitUrl}
              alt={`${PROFILE.name} portrait`}
              width={80}
              height={80}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-[21px] leading-snug font-semibold tracking-[-0.015em]">
              Direct Communication
            </h3>
            <p className="mt-1 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              {PROFILE.name} · {PROFILE.location}
            </p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium" style={{ color: 'var(--crimson-300)' }}>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--crimson-400)' }}
              />
              <span>Open to full-time roles</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="glass-well flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: 'var(--border-glass-default)', color: 'var(--text-primary)' }}
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                  University Email
                </div>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="block truncate text-[14px] font-medium no-underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {PROFILE.email}
                </a>
              </div>
            </div>

            <button type="button" onClick={onCopyEmail} className="btn btn-surface btn-sm min-w-[96px]">
              <span key={copiedChannel === 'email' ? 'copied' : 'copy'} className="copy-feedback-swap">
                {copiedChannel === 'email' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  'Copy'
                )}
              </span>
            </button>
          </div>

          <div className="glass-well flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: 'var(--border-glass-default)', color: 'var(--text-primary)' }}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                  Direct Phone
                </div>
                <a
                  href={PROFILE.phoneHref}
                  className="block truncate text-[14px] font-medium tabular-nums no-underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {PROFILE.phone}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a href={PROFILE.phoneHref} className="btn btn-ghost btn-sm">
                Call
              </a>
              <button type="button" onClick={onCopyPhone} className="btn btn-surface btn-sm min-w-[96px]">
                <span key={copiedChannel === 'phone' ? 'copied' : 'copy'} className="copy-feedback-swap">
                  {copiedChannel === 'phone' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    'Copy'
                  )}
                </span>
              </button>
            </div>
          </div>

          <div className="glass-well flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: 'var(--border-glass-default)', color: 'var(--text-primary)' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                  LinkedIn
                </div>
                <a
                  href={PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-[14px] font-medium no-underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {PROFILE.linkedinLabel}
                </a>
              </div>
            </div>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-surface btn-sm"
            >
              Connect
            </a>
          </div>

          <div className="glass-well flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: 'var(--border-glass-default)', color: 'var(--text-primary)' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                  GitHub
                </div>
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-[14px] font-medium no-underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {PROFILE.githubLabel}
                </a>
              </div>
            </div>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-surface btn-sm"
            >
              Profile
            </a>
          </div>

          <div className="glass-well flex items-center gap-3 rounded-2xl p-4">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
              style={{ borderColor: 'var(--border-glass-default)', color: 'var(--crimson-300)' }}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-[13px] font-medium" style={{ color: 'var(--text-eyebrow)' }}>
                Location &amp; Availability
              </div>
              <div className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
                {PROFILE.availability}
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
