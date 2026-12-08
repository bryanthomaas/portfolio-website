import type { InquiryTopicId } from '../lib/validation';

export interface ProfileConfig {
  readonly name: string;
  readonly roleSubtitle: string;
  readonly navSubtitle: string;
  readonly headline: string;
  readonly bio: string;
  readonly avatarUrl: string;
  readonly avatarFallback: string;
  readonly portraitUrl: string;
  readonly location: string;
  readonly availability: string;
  readonly email: string;
  readonly phone: string;
  readonly phoneHref: string;
  readonly githubUrl: string;
  readonly githubLabel: string;
  readonly linkedinUrl: string;
  readonly linkedinLabel: string;
  readonly resumePdfUrl: string;
  readonly resumePdfFilename: string;
  readonly resumeHeadline: string;
  readonly footerLabel: string;
  readonly credentialId: string;
  readonly ceDiplomaUrl: string;
}

export const PROFILE: ProfileConfig = {
  name: 'Bryan Thomas',
  roleSubtitle: 'Computer Engineer & Full-Stack Systems Developer',
  navSubtitle: 'Computer Engineer · Full-Stack Systems',
  headline: 'I build full-stack web apps, developer tools, and reliable backend systems.',
  bio: "I'm a Computer Engineering graduate from the University of Cincinnati (3.47 GPA). I enjoy building practical software, from a tool that auto-documents GitHub repositories using the Gemini API to a double-entry personal finance app. Right now, I work as a Service Desk Analyst at Encore Technologies, troubleshooting Windows systems, Azure, and Active Directory.",
  avatarUrl: 'https://avatars.githubusercontent.com/u/157053252?v=4&s=256',
  avatarFallback: '/images/bryan-avatar.jpg',
  portraitUrl: '/images/bryan-avatar.jpg',
  location: 'Cincinnati, Ohio',
  availability: 'Cincinnati, Ohio · Open to full-time roles in SE, AI & Infrastructure',
  email: 'thoma3ba@mail.uc.edu',
  phone: '+1 (513) 837-6339',
  phoneHref: 'tel:+15138376339',
  githubUrl: 'https://github.com/bryanthomaas',
  githubLabel: 'github.com/bryanthomaas',
  linkedinUrl: 'https://www.linkedin.com/in/bryanthomas543/',
  linkedinLabel: 'linkedin.com/in/bryanthomas543',
  resumePdfUrl: '/Bryan_Thomas_Resume.pdf',
  resumePdfFilename: 'Bryan_Thomas_Resume.pdf',
  resumeHeadline:
    'B.S. in Computer Engineering @ University of Cincinnati (GPA: 3.47) · Full-Stack Systems & AI Developer',
  footerLabel: 'Bryan Thomas · Computer Engineer · Software Developer',
  credentialId: '2680-FYHK-B9SQ',
  ceDiplomaUrl:
    'https://www.uc.edu/about/registrar/transcripts-diplomas-verifications/diplomas/cecredential/cecredential-validation.html',
};

export interface InquiryOption {
  readonly value: InquiryTopicId;
  readonly subtitle: string;
  readonly badge: string;
}

export const INQUIRY_OPTIONS: readonly InquiryOption[] = [
  {
    value: 'Full-Time Opportunity',
    subtitle: 'SWE, Systems & Infrastructure Roles',
    badge: 'Careers',
  },
  {
    value: 'Project Collaboration',
    subtitle: 'Open-source or technical projects',
    badge: 'Projects',
  },
  {
    value: 'Technical Discussion',
    subtitle: 'Architecture, ideas & tech talk',
    badge: 'General',
  },
];
