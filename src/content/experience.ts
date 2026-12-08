export interface ExperienceEntry {
  readonly code: string;
  readonly tag: string;
  readonly role: string;
  readonly org: string;
  readonly period: string;
  readonly location: string;
  readonly points: readonly string[];
  readonly resumeSummary?: {
    readonly roleTitle?: string;
    readonly locationShort?: string;
    readonly lead: string;
    readonly text: string;
  };
}

export const EXPERIENCE: readonly ExperienceEntry[] = [
  {
    code: 'Current Role',
    tag: 'IT & Cloud Support',
    role: 'Service Desk Analyst',
    org: 'Encore Technologies',
    period: 'Aug 2026 – Present',
    location: 'Cincinnati, Ohio',
    points: [
      'Troubleshoot Windows OS, desktop software, and account access issues for end users across multiple client companies.',
      'Use Active Directory, ticketing systems, and internal guides to diagnose issues and route escalations.',
      'Document symptoms, troubleshooting steps, and fixes clearly in tickets while keeping users updated.',
    ],
    resumeSummary: {
      locationShort: 'Cincinnati, OH',
      lead: 'IT & Directory Support:',
      text: ' Troubleshoot Windows OS, desktop software, and account access issues across multiple client companies using Active Directory, ticketing systems, and internal guides.',
    },
  },
  {
    code: 'Campus Operations',
    tag: 'Supervision & Automation',
    role: 'Lead Student Worker',
    org: 'University of Cincinnati (UC Parking Services)',
    period: 'Aug 2024 – Aug 2026',
    location: 'Cincinnati, Ohio',
    points: [
      'Supervised 8+ student workers managing campus parking lots, access lanes, and event traffic.',
      'Tracked hourly traffic during major campus events to balance open entry lanes and shorten wait times.',
      'Troubleshot broken gate and permit-reader hardware and automated incident reports to cut downtime.',
      'Built Excel and VBA trackers to audit permit scan rates and flag recurring hardware issues.',
    ],
    resumeSummary: {
      locationShort: 'Cincinnati, OH',
      lead: 'Operations & Gate Diagnostics:',
      text: ' Supervised 8+ student workers, tracked event traffic to balance open lanes, fixed broken gate and permit-reader hardware, and built Excel/VBA audit trackers.',
    },
  },
  {
    code: 'Software Co-op',
    tag: 'Full-Stack Development',
    role: 'Full Stack Developer Intern',
    org: 'Prep Beta Solutions',
    period: 'May 2025 – Sep 2025',
    location: 'Lagos, Nigeria (Remote)',
    points: [
      'Built web app features in two-week sprints using React and Node.js on the frontend with Python and Java backend services.',
      'Wrote scripts to automate repetitive backend data jobs, cutting processing time by 25%.',
      'Added input and schema validation across Java, JavaScript, and TypeScript endpoints, keeping data accuracy at 99%.',
    ],
    resumeSummary: {
      locationShort: 'Remote',
      lead: 'Full-Stack Development:',
      text: ' Built web features in React and Node.js with Python and Java services; automated backend data jobs to cut processing time by 25% and kept data accuracy at 99%.',
    },
  },
  {
    code: 'Enterprise Co-op',
    tag: 'Facility Operations',
    role: 'Project Management Intern',
    org: 'EMCOR Facilities Services',
    period: 'Aug 2023 – Dec 2023',
    location: 'Cincinnati, Ohio (Hybrid)',
    points: [
      'Audited facility maintenance programs for industrial clients and documented contract cost savings.',
      'Coordinated project schedules between sales managers and field technicians across multi-state client sites.',
      'Maintained job tracking, compliance paperwork, and equipment records for industrial facilities.',
    ],
    resumeSummary: {
      locationShort: 'Cincinnati, OH',
      lead: 'Project Coordination:',
      text: ' Audited facility maintenance programs for industrial clients, maintained compliance paperwork, and coordinated schedules across multi-state sites.',
    },
  },
  {
    code: 'Data Systems',
    tag: 'Research Database',
    role: 'Student Worker (Research Logix)',
    org: 'University of Cincinnati Cancer Center',
    period: 'May 2023 – Jan 2024',
    location: 'Cincinnati, Ohio',
    points: [
      "Looked up medical trainees' publications, clinical credentials, and career outcomes across research databases.",
      'Organized trainee records in Research Logix for accreditation reviews and grant reporting.',
      'Ran regular data checks to fill missing fields and keep researcher profiles accurate.',
    ],
    resumeSummary: {
      locationShort: 'Cincinnati, OH',
      lead: 'Research Data Management:',
      text: " Looked up medical trainees' publications and credentials, organized records in Research Logix for accreditation and grant reporting, and ran regular data audits.",
    },
  },
  {
    code: 'Academic Mentorship',
    tag: 'Engineering Computing',
    role: 'Teaching Assistant',
    org: 'University of Cincinnati',
    period: 'Jan 2023 – Apr 2023',
    location: 'Cincinnati, Ohio',
    points: [
      'Helped undergraduate engineering students complete weekly programming labs in Python and Excel VBA.',
      'Held weekly office hours to walk students through data structures, program logic, and debugging.',
      'Graded student code and lab assignments for correctness, logic, and readability.',
    ],
    resumeSummary: {
      roleTitle: 'Teaching Assistant (Engineering Computing)',
      locationShort: 'Cincinnati, OH',
      lead: 'Teaching & Grading:',
      text: ' Helped engineering students complete weekly labs in Python and Excel VBA, held office hours on debugging and data structures, and graded submissions.',
    },
  },
  {
    code: 'Embedded Co-op',
    tag: 'Motor Controls & PCB Testing',
    role: 'Computer Engineering Intern',
    org: 'Regal Rexnord',
    period: 'Aug 2022 – Dec 2022',
    location: 'Fort Wayne, Indiana',
    points: [
      'Wrote automated test scripts for embedded motor controllers, cutting hardware QA testing time by 15%.',
      'Worked with electrical engineers to bench-test and validate PCB layouts for industrial power transmission units.',
      'Ran component reliability tests and logged hardware failure modes in the bug tracker.',
      'Automated test-rig data collection and math routines using Excel VBA.',
    ],
    resumeSummary: {
      locationShort: 'Fort Wayne, IN',
      lead: 'Embedded Testing & PCB Validation:',
      text: ' Wrote automated test scripts for embedded motor controllers (cutting QA testing time by 15%), bench-tested PCB layouts, and automated test-rig data collection in Excel VBA.',
    },
  },
  {
    code: 'Infrastructure Co-op',
    tag: 'Azure & Networking',
    role: 'IT Support Intern',
    org: 'Decoding IT Solutions',
    period: 'May 2022 – Aug 2022',
    location: 'Muscat, Oman',
    points: [
      'Set up Azure virtual machines and configured Microsoft 365 user accounts for client deployments.',
      'Installed network switches, terminated Ethernet cables, and configured basic firewall rules.',
      'Resolved hands-on IT support tickets for Windows OS errors, driver issues, and software updates.',
      'Wrote internal troubleshooting guides for common fixes to speed up ticket resolution.',
    ],
    resumeSummary: {
      locationShort: 'Muscat, Oman',
      lead: 'Cloud & Network Support:',
      text: ' Set up Azure virtual machines, configured Microsoft 365 accounts, installed network switches, resolved Windows support tickets, and wrote internal troubleshooting guides.',
    },
  },
];
