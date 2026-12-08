import { DirectChannelsCard } from './contact/DirectChannelsCard';
import { MessageFormCard } from './contact/MessageFormCard';

interface ContactSectionProps {
  readonly onCopyEmail: () => void;
  readonly onCopyPhone: () => void;
  readonly onMailtoTriggered?: () => void;
  readonly copiedChannel: 'email' | 'phone' | null;
}

export function ContactSection({
  onCopyEmail,
  onCopyPhone,
  onMailtoTriggered,
  copiedChannel,
}: ContactSectionProps) {
  return (
    <section
      id="contact"
      className="relative z-10 mx-auto w-full max-w-[1220px] px-5 py-24 sm:px-10"
    >
      <div className="mb-10 max-w-[680px]">
        <h2
          className="font-editorial text-[42px] leading-[1.04] sm:text-[56px]"
          style={{ textShadow: 'var(--text-halo-strong)' }}
        >
          Get in Touch
        </h2>
        <p
          className="mt-2 text-[15px] leading-relaxed"
          style={{ color: 'var(--text-secondary)', textShadow: 'var(--text-halo-strong)' }}
        >
          Open to full-time software engineering and IT infrastructure roles, technical
          discussions, and project collaborations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <DirectChannelsCard
          onCopyEmail={onCopyEmail}
          onCopyPhone={onCopyPhone}
          copiedChannel={copiedChannel}
        />
        <MessageFormCard onMailtoTriggered={onMailtoTriggered} />
      </div>
    </section>
  );
}
