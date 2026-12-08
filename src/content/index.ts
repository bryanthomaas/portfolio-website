import { EDUCATION } from './education';
import { EXPERIENCE } from './experience';
import { PROFILE } from './profile';
import { PROJECTS } from './projects';
import { RESUME_SKILL_GROUPS } from './skills';

export { EDUCATION, type EducationEntry } from './education';
export { EXPERIENCE, type ExperienceEntry } from './experience';
export { INQUIRY_OPTIONS, PROFILE, type InquiryOption, type ProfileConfig } from './profile';
export {
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
  type ProjectSpecSection,
  type ProjectVisualConfig,
} from './projects';
export { RESUME_SKILL_GROUPS, SKILLS, type SkillItem } from './skills';

// Derived automatically from the content modules above so edits propagate to the Resume modal.
export const RESUME_DATA = {
  name: PROFILE.name,
  headline: PROFILE.resumeHeadline,
  location: 'Cincinnati, OH',
  email: PROFILE.email,
  phone: PROFILE.phone,
  phoneLabel: PROFILE.phone,
  linkedin: PROFILE.linkedinUrl,
  linkedinLabel: PROFILE.linkedinLabel,
  github: PROFILE.githubUrl,
  githubLabel: PROFILE.githubLabel,
  pdfUrl: PROFILE.resumePdfUrl,
  education: EDUCATION.map((edu) => ({
    institution: edu.institution,
    location: edu.location === 'Cincinnati, Ohio' ? 'Cincinnati, OH' : edu.location,
    degree: edu.degree,
    period: edu.period,
    details: edu.resumeDetails,
    verificationUrl: edu.credentialUrl,
  })),
  skills: RESUME_SKILL_GROUPS,
  projects: PROJECTS.filter((p) => p.includeInResume !== false).map((p) => ({
    title: `${p.title}: ${p.subtitle}`,
    stack: p.tags.join(', '),
    bullets: p.bullets,
  })),
  experience: EXPERIENCE.map((exp) => ({
    role: exp.resumeSummary?.roleTitle ?? exp.role,
    org: exp.org,
    period: exp.period,
    location: exp.resumeSummary?.locationShort ?? exp.location,
    lead: exp.resumeSummary?.lead ?? `${exp.tag}:`,
    text: exp.resumeSummary?.text ?? ` ${exp.points[0] ?? ''}`,
  })),
};
