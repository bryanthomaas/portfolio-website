import { describe, expect, it } from 'vitest';
import { EDUCATION, EXPERIENCE, PROJECTS, SKILLS } from '../../content';
import { validateAndBuildContactMailto } from '../validation';

describe('validateAndBuildContactMailto & verbatim bryanthomas.site data parity', () => {
  it('preserves exact verbatim section counts from bryanthomas.site', () => {
    expect(PROJECTS).toHaveLength(5);
    expect(SKILLS).toHaveLength(27);
    expect(EDUCATION).toHaveLength(2);
    expect(EXPERIENCE).toHaveLength(8);
  });

  it('builds a properly encoded mailto URI to thoma3ba@mail.uc.edu for valid submissions', () => {
    const res = validateAndBuildContactMailto({
      senderName: 'Jane Doe',
      senderEmail: 'Jane@Company.com',
      inquiryTopic: 'Full-Time Opportunity',
      senderMessage: 'Would love to connect regarding a software engineering role.',
    });
    expect(res.ok).toBe(true);
    expect(res.mailtoHref).toContain('mailto:thoma3ba@mail.uc.edu?');
    expect(res.mailtoHref).toContain('Full-Time%20Opportunity');
  });

  it('rejects malformed names, invalid emails, and too-short messages cleanly', () => {
    expect(
      validateAndBuildContactMailto({
        senderName: 'J',
        senderEmail: 'jane@company.com',
        inquiryTopic: 'Full-Time Opportunity',
        senderMessage: 'Valid message length here',
      }).ok
    ).toBe(false);

    expect(
      validateAndBuildContactMailto({
        senderName: 'Jane Doe',
        senderEmail: 'bad..email@company.com',
        inquiryTopic: 'Project Collaboration',
        senderMessage: 'Valid message length here',
      }).ok
    ).toBe(false);

    expect(
      validateAndBuildContactMailto({
        senderName: 'Jane Doe',
        senderEmail: 'jane@company.com',
        inquiryTopic: 'Technical Discussion',
        senderMessage: 'hi',
      }).ok
    ).toBe(false);
  });
});
