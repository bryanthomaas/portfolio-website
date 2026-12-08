export type InquiryTopicId = 'Full-Time Opportunity' | 'Project Collaboration' | 'Technical Discussion';

export interface ContactFormInput {
  readonly senderName: string;
  readonly senderEmail: string;
  readonly inquiryTopic: InquiryTopicId;
  readonly senderMessage: string;
}

export interface ContactValidationResult {
  readonly ok: boolean;
  readonly mailtoHref?: string;
  readonly error?: string;
}

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-zA-Z]{2,24}$/;
const ALLOWED_TOPICS: ReadonlySet<string> = new Set<InquiryTopicId>([
  'Full-Time Opportunity',
  'Project Collaboration',
  'Technical Discussion',
]);

export function validateAndBuildContactMailto(input: ContactFormInput): ContactValidationResult {
  const name = input.senderName.trim();
  const email = input.senderEmail.trim().toLowerCase();
  const message = input.senderMessage.trim();

  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: 'Please enter your name (2–100 characters).' };
  }

  if (!EMAIL_PATTERN.test(email) || email.includes('..') || email.length > 254) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (!ALLOWED_TOPICS.has(input.inquiryTopic)) {
    return { ok: false, error: 'Please select a valid inquiry topic.' };
  }

  if (message.length < 6 || message.length > 4000) {
    return { ok: false, error: 'Please enter a brief message (at least 6 characters).' };
  }

  const subject = `[Portfolio: ${input.inquiryTopic}] Message from ${name}`;
  const body = `Name: ${name}\nEmail: ${email}\nTopic: ${input.inquiryTopic}\n\n${message}`;
  const mailtoHref = `mailto:thoma3ba@mail.uc.edu?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { ok: true, mailtoHref };
}
