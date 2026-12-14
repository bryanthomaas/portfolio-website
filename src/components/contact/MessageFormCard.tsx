import { useState } from 'react';
import type { FormEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { INQUIRY_OPTIONS, PROFILE } from '../../content';
import { validateAndBuildContactMailto, type InquiryTopicId } from '../../lib/validation';

interface MessageFormCardProps {
  readonly onMailtoTriggered?: () => void;
}

export function MessageFormCard({ onMailtoTriggered }: MessageFormCardProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [inquiryTopic, setInquiryTopic] = useState<InquiryTopicId>('Full-Time Opportunity');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [senderMessage, setSenderMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedTopicMeta =
    INQUIRY_OPTIONS.find((opt) => opt.value === inquiryTopic) ?? INQUIRY_OPTIONS[0];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = validateAndBuildContactMailto({
      senderName,
      senderEmail,
      inquiryTopic,
      senderMessage,
    });

    if (!res.ok || !res.mailtoHref) {
      setFormError(res.error ?? 'Please check all fields and try again.');
      return;
    }

    setFormError(null);
    onMailtoTriggered?.();
    window.location.href = res.mailtoHref;
  };

  return (
    <article className="glass-panel p-6 sm:p-8">
      <h3 className="text-[21px] font-semibold tracking-[-0.015em]">Send a Message</h3>
      <p className="mt-1.5 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
        Opens your default email app with a pre-filled message to {PROFILE.email}.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <div>
          <label
            htmlFor="senderName"
            className="mb-1.5 block text-[12.5px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Your Name
          </label>
          <input
            id="senderName"
            type="text"
            autoComplete="name"
            enterKeyHint="next"
            value={senderName}
            onChange={(e) => {
              setSenderName(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Jane Doe"
            className="glass-well min-h-[44px] w-full rounded-xl px-4 text-[14px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div>
          <label
            htmlFor="senderEmail"
            className="mb-1.5 block text-[12.5px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Email Address
          </label>
          <input
            id="senderEmail"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="next"
            value={senderEmail}
            onChange={(e) => {
              setSenderEmail(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="jane@company.com"
            className="glass-well min-h-[44px] w-full rounded-xl px-4 text-[14px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div className="relative">
          <label
            htmlFor="inquiryType-button"
            className="mb-1.5 block text-[12.5px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Inquiry Topic
          </label>
          <button
            id="inquiryType-button"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="glass-well flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-4 text-left text-[14px]"
            style={{ color: 'var(--text-primary)' }}
          >
            <span>{selectedTopicMeta.value}</span>
            <span className="flex items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[13px] font-medium"
                style={{
                  backgroundColor: 'rgba(225, 234, 245, 0.1)',
                  color: 'var(--text-eyebrow)',
                }}
              >
                {selectedTopicMeta.badge}
              </span>
              <ChevronDown
                className="h-4 w-4"
                aria-hidden="true"
                style={{
                  transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 170ms var(--ease-out-quart)',
                }}
              />
            </span>
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-label="Inquiry Topic"
              className="dropdown-reveal absolute inset-x-0 z-20 mt-1.5 flex flex-col gap-1 rounded-2xl border p-2"
              style={{
                backgroundColor: 'var(--surface-glass-dialog)',
                borderColor: 'var(--border-glass-default)',
                boxShadow: '0 24px 64px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                backdropFilter: 'blur(22px) saturate(155%)',
              }}
            >
              {INQUIRY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={inquiryTopic === opt.value}
                  onClick={() => {
                    setInquiryTopic(opt.value);
                    setDropdownOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left"
                  style={{
                    backgroundColor:
                      inquiryTopic === opt.value ? 'rgba(225, 234, 245, 0.12)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div>
                    <div className="text-[13.5px] font-medium">{opt.value}</div>
                    <div className="text-[13px]" style={{ color: 'var(--text-eyebrow)' }}>
                      {opt.subtitle}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[13px] font-medium"
                    style={{
                      backgroundColor: 'var(--surface-glass-1)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {opt.badge}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="senderMessage"
            className="mb-1.5 block text-[12.5px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Message
          </label>
          <textarea
            id="senderMessage"
            rows={4}
            enterKeyHint="send"
            value={senderMessage}
            onChange={(e) => {
              setSenderMessage(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Write your note here..."
            className="glass-well w-full resize-y rounded-xl p-4 text-[14px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div role="status" aria-live="polite" className="min-h-[18px]">
          {formError && (
            <span className="text-[12.5px]" style={{ color: 'var(--crimson-300)' }}>
              {formError}
            </span>
          )}
        </div>

        <button type="submit" className="btn btn-primary w-full">
          Send Message
        </button>
      </form>
    </article>
  );
}
