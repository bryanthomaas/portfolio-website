export interface EducationEntry {
  readonly code: string;
  readonly tag: string;
  readonly institution: string;
  readonly degree: string;
  readonly period: string;
  readonly location: string;
  readonly gpaOrGrade: string;
  readonly resumeDetails: string;
  readonly credentialId?: string;
  readonly credentialUrl?: string;
  readonly isVerifiedCredential?: boolean;
  readonly points: readonly string[];
}

export const EDUCATION: readonly EducationEntry[] = [
  {
    code: 'CeDiploma Verified',
    tag: 'Verified Degree',
    institution: 'University of Cincinnati · College of Engineering and Applied Science',
    degree: 'B.S. in Computer Engineering',
    period: 'Aug 2021 – Apr 2026',
    location: 'Cincinnati, Ohio',
    gpaOrGrade: '3.47 GPA',
    resumeDetails: '3.47 GPA · Verified Electronic Diploma (CeDiD: 2680-FYHK-B9SQ)',
    credentialId: '2680-FYHK-B9SQ',
    credentialUrl:
      'https://www.uc.edu/about/registrar/transcripts-diplomas-verifications/diplomas/cecredential/cecredential-validation.html',
    isVerifiedCredential: true,
    points: [
      '3.47 GPA with coursework in computer architecture, algorithms, embedded systems, and software engineering.',
      'Senior capstone: RF Time-of-Flight distance measurement using LimeSDR, Python, and GNU Radio.',
    ],
  },
  {
    code: 'CBSE Board Verified',
    tag: 'Top 7% All-India',
    institution: 'Indian School Al Ghubra',
    degree: 'High School Diploma (Computer Science, Math & Physics)',
    period: '2010 – 2021',
    location: 'Muscat, Oman',
    gpaOrGrade: 'A+ Average · 93rd Percentile',
    resumeDetails: 'A+ Average · 93rd Percentile in 10th and 12th CBSE All-India Board Exams',
    points: [
      'A+ average, placing in the 93rd percentile on both the 10th and 12th CBSE All-India Board Exams.',
      'Competed in inter-school programming and informatics competitions.',
    ],
  },
];
