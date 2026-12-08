import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { PROFILE, RESUME_DATA } from '../../content';

interface ResumeModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function ResumeModal({ isOpen, onClose }: ResumeModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="portfolio-dialog"
      aria-label="Engineering Resume"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="modal-container modal-resume bento-surface">
        <div className="resume-modal-toolbar no-print">
          <span className="toolbar-title">{PROFILE.name} · Formatted Engineering Resume</span>
          <div className="flex flex-wrap gap-2">
            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              download={PROFILE.resumePdfFilename}
            >
              Download Official PDF ↓
            </a>
            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-surface btn-sm"
            >
              Open PDF in Tab ↗
            </a>
            <button
              type="button"
              className="btn btn-surface btn-sm"
              onClick={() => window.print()}
            >
              Print Sheet
            </button>
            <button type="button" className="modal-close-inline inline-flex items-center gap-1.5" onClick={onClose}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
        </div>

        <div className="resume-sheet">
          <div className="res-header">
            <div>
              <div className="res-name">{RESUME_DATA.name}</div>
              <div className="res-sub">{RESUME_DATA.headline}</div>
            </div>
            <div className="res-contact">
              <div>{RESUME_DATA.location}</div>
              <div>
                <a href={`mailto:${RESUME_DATA.email}`}>{RESUME_DATA.email}</a>
              </div>
              <div>
                <a href={`tel:${RESUME_DATA.phone.replace(/[^+\d]/g, '')}`}>
                  {RESUME_DATA.phoneLabel}
                </a>
              </div>
              <div>
                <a href={RESUME_DATA.linkedin} target="_blank" rel="noopener noreferrer">
                  {RESUME_DATA.linkedinLabel}
                </a>
              </div>
              <div>
                <a href={RESUME_DATA.github} target="_blank" rel="noopener noreferrer">
                  {RESUME_DATA.githubLabel}
                </a>
              </div>
            </div>
          </div>

          <div className="res-sec">
            <div className="res-sec-title">Education &amp; Verified Credentials</div>
            {RESUME_DATA.education.map((edu) => (
              <div className="res-item" key={edu.institution + edu.degree}>
                <div className="res-item-head">
                  <span>{edu.institution}</span>
                  <span>{edu.location}</span>
                </div>
                <div>
                  <strong>{edu.degree}</strong> ({edu.period})
                </div>
                <div className="mt-1 text-[0.8rem]" style={{ color: 'var(--text-muted)' }}>
                  {edu.details}
                  {edu.verificationUrl && (
                    <>
                      {' '}
                      ·{' '}
                      <a
                        href={edu.verificationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Verify CeDiploma ↗
                      </a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="res-sec">
            <div className="res-sec-title">Technical Skills</div>
            <ul className="res-list">
              {RESUME_DATA.skills.map((s) => (
                <li key={s.label}>
                  <strong>{s.label} </strong>
                  {s.value}
                </li>
              ))}
            </ul>
          </div>

          <div className="res-sec">
            <div className="res-sec-title">Featured Engineering Projects &amp; Research</div>
            {RESUME_DATA.projects.map((p) => (
              <div className="res-item" key={p.title}>
                <div className="res-item-head">
                  <span>{p.title}</span>
                  <span>{p.stack}</span>
                </div>
                <ul className="res-list">
                  {p.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="res-sec">
            <div className="res-sec-title">Professional Experience &amp; Co-op Rotations</div>
            {RESUME_DATA.experience.map((exp) => (
              <div className="res-item" key={exp.role + exp.org}>
                <div className="res-item-head">
                  <span>
                    {exp.role} · {exp.org}
                  </span>
                  <span>
                    {exp.period} · {exp.location}
                  </span>
                </div>
                <ul className="res-list">
                  <li>
                    <strong>{exp.lead} </strong>
                    {exp.text}
                  </li>
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
