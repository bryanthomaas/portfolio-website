import { ShieldCheck } from 'lucide-react';
import { EDUCATION } from '../content';
import { renderHighlightedCopy } from '../lib/highlightMetrics';

export function EducationSection() {
  return (
    <section
      id="education"
      className="relative z-10 mx-auto w-full max-w-[1380px] px-5 py-14 sm:px-10 sm:py-16"
    >
      <div className="mb-6 max-w-[680px]">
        <h2
          className="font-editorial text-[44px] leading-[1.04] sm:text-[58px]"
          style={{ textShadow: 'var(--text-halo-strong)' }}
        >
          Education
        </h2>
        <p
          className="mt-2 text-[16px] leading-relaxed"
          style={{ color: 'var(--text-secondary)', textShadow: 'var(--text-halo-strong)' }}
        >
          Academic background and verified degree credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {EDUCATION.map((entry) => (
          <article
            key={entry.code}
            className="glass-panel flex flex-col justify-between p-7 sm:p-9"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium"
                  style={
                    entry.isVerifiedCredential
                      ? {
                          backgroundColor: 'var(--accent-subtle)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--crimson-300)',
                        }
                      : {
                          backgroundColor: 'var(--surface-chip)',
                          borderColor: 'var(--border-glass-default)',
                          color: 'var(--ice-100)',
                        }
                  }
                >
                  {entry.isVerifiedCredential && <ShieldCheck className="h-3.5 w-3.5" />}
                  <span>{entry.tag}</span>
                </span>

                <span
                  className="text-[13px] font-medium tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {entry.period}
                </span>
              </div>

              <h3 className="mt-4 text-[24px] leading-snug font-bold tracking-[-0.015em] sm:text-[26px]">
                {entry.degree}
              </h3>

              <p
                className="mt-1.5 text-[15.5px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {entry.institution} ·{' '}
                <span style={{ color: 'var(--text-eyebrow)' }}>{entry.location}</span>
              </p>

              {entry.credentialId && (
                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--surface-chip)',
                    borderColor: 'var(--border-glass-default)',
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-medium" style={{ color: 'var(--crimson-300)' }}>
                      Verified Electronic Credential
                    </span>
                    <span style={{ color: 'var(--text-subtle)' }}>|</span>
                    <span className="font-telemetry font-semibold" style={{ color: 'var(--ice-pure)' }}>
                      CeDiD: {entry.credentialId}
                    </span>
                  </div>

                  {entry.credentialUrl && (
                    <a
                      href={entry.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-surface btn-sm"
                    >
                      Verify on UC Registrar ↗
                    </a>
                  )}
                </div>
              )}

              <ul
                className="mt-5 flex list-disc flex-col gap-2.5 pl-4 text-[16px] leading-[1.68]"
                style={{ color: 'var(--text-body)' }}
              >
                {entry.points.map((pt) => (
                  <li key={pt}>{renderHighlightedCopy(pt)}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
