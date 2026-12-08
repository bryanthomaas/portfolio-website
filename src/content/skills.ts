export interface SkillItem {
  readonly badge: string;
  readonly name: string;
  readonly categoryLabel: string;
  readonly group: 'languages' | 'frontend' | 'backend' | 'ai-tools';
  readonly context: string;
  readonly heatLevel: number;
}

export const SKILLS: readonly SkillItem[] = [
  {
    badge: 'TS',
    name: 'TypeScript',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'End-to-end types across AlgoVision 2.0, Spike Hub, and the Vault Ledger monorepo.',
    heatLevel: 5,
  },
  {
    badge: 'JS',
    name: 'JavaScript (ES6+)',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'Async APIs, browser performance, and HTML5 Canvas rendering.',
    heatLevel: 5,
  },
  {
    badge: 'PY',
    name: 'Python (3.11+)',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'FastAPI backends, Google GenAI SDK pipelines, and NumPy RF signal processing.',
    heatLevel: 5,
  },
  {
    badge: 'C++',
    name: 'C++',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'Data structures, systems coursework, and embedded motor control testing.',
    heatLevel: 5,
  },
  {
    badge: 'JV',
    name: 'Java',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'Backend service endpoints and automated API validation.',
    heatLevel: 4,
  },
  {
    badge: 'SQL',
    name: 'SQL',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'PostgreSQL 16 schema design, double-entry ledger queries, and indexing.',
    heatLevel: 5,
  },
  {
    badge: 'VBA',
    name: 'VBA & Excel',
    categoryLabel: 'Language',
    group: 'languages',
    context: 'Automated hardware test calculations and campus parking permit audits.',
    heatLevel: 5,
  },
  {
    badge: 'R19',
    name: 'React (18 / 19)',
    categoryLabel: 'Frontend UI',
    group: 'frontend',
    context: 'Interactive UIs for AlgoVision 2.0 and the Auto-Documenter web reader.',
    heatLevel: 5,
  },
  {
    badge: 'RN',
    name: 'React Native & Expo',
    categoryLabel: 'Mobile Framework',
    group: 'frontend',
    context: 'Cross-platform mobile app development with Expo Router and biometric login.',
    heatLevel: 5,
  },
  {
    badge: 'D3',
    name: 'React Native SVG & D3',
    categoryLabel: 'Visualization',
    group: 'frontend',
    context: 'Custom bezier curves and touch-scrubbable financial charts in Vault Ledger.',
    heatLevel: 5,
  },
  {
    badge: 'GL',
    name: 'WebGL 2 & HTML5 Canvas',
    categoryLabel: 'Graphics',
    group: 'frontend',
    context: 'Custom 2D/3D isometric grid rendering and chart graphics.',
    heatLevel: 5,
  },
  {
    badge: 'TW',
    name: 'Tailwind CSS',
    categoryLabel: 'Styling',
    group: 'frontend',
    context: 'Responsive layouts and dark-mode interfaces.',
    heatLevel: 5,
  },
  {
    badge: 'GS',
    name: 'GSAP & Framer Motion',
    categoryLabel: 'Animation',
    group: 'frontend',
    context: 'Scroll animations, layout transitions, and 3D tile elevation effects.',
    heatLevel: 5,
  },
  {
    badge: 'ZS',
    name: 'Zustand & TanStack Query',
    categoryLabel: 'State Management',
    group: 'frontend',
    context: 'Client state stores and cached API data syncing.',
    heatLevel: 5,
  },
  {
    badge: 'MD',
    name: 'Mermaid.js & Lenis',
    categoryLabel: 'Diagrams & Motion',
    group: 'frontend',
    context: 'Zoomable dependency diagrams and smooth page scrolling.',
    heatLevel: 5,
  },
  {
    badge: 'F5',
    name: 'Fastify 5 & Node.js',
    categoryLabel: 'Backend Framework',
    group: 'backend',
    context: 'REST APIs, OpenAPI schemas, and background job workers.',
    heatLevel: 5,
  },
  {
    badge: 'FA',
    name: 'FastAPI & Asyncio',
    categoryLabel: 'Async Python API',
    group: 'backend',
    context: 'Async Python workers, Pydantic validation, and Server-Sent Events (SSE).',
    heatLevel: 5,
  },
  {
    badge: 'PG',
    name: 'PostgreSQL 16, Drizzle & Prisma',
    categoryLabel: 'Database & ORM',
    group: 'backend',
    context: 'Double-entry ledger tables, atomic Prisma transactions, and type-safe SQL queries.',
    heatLevel: 5,
  },
  {
    badge: 'FB',
    name: 'Firebase (Firestore & Auth)',
    categoryLabel: 'Cloud Platform',
    group: 'backend',
    context: 'Real-time document storage, batch writes, and user authentication.',
    heatLevel: 5,
  },
  {
    badge: 'DK',
    name: 'Docker & Docker Compose',
    categoryLabel: 'DevOps & Containers',
    group: 'backend',
    context: 'Containerized multi-service setups for local development and deployment.',
    heatLevel: 5,
  },
  {
    badge: 'SSE',
    name: 'Server-Sent Events & REST',
    categoryLabel: 'APIs & Streaming',
    group: 'backend',
    context: 'Live progress streaming from backend workers and REST APIs.',
    heatLevel: 5,
  },
  {
    badge: 'AI',
    name: 'Google GenAI SDK (Gemini)',
    categoryLabel: 'AI & Gemini API',
    group: 'ai-tools',
    context: 'Codebase documentation with Gemini 3.8 Flash and automatic rate-limit fallbacks.',
    heatLevel: 5,
  },
  {
    badge: 'RF',
    name: 'LimeSDR, SoapySDR & GNU Radio',
    categoryLabel: 'Hardware & RF DSP',
    group: 'ai-tools',
    context: 'Baseband pulse transmission and raw I/Q signal capture for RF testing.',
    heatLevel: 5,
  },
  {
    badge: 'AD',
    name: 'Active Directory & ITSM',
    categoryLabel: 'Enterprise IT',
    group: 'ai-tools',
    context: 'User account management, permissions, and enterprise ticket workflows.',
    heatLevel: 5,
  },
  {
    badge: 'AZ',
    name: 'Microsoft 365 & Azure Cloud',
    categoryLabel: 'Cloud & Systems',
    group: 'ai-tools',
    context: 'Azure VM setup, Office 365 tenant admin, and Windows troubleshooting.',
    heatLevel: 5,
  },
  {
    badge: 'NET',
    name: 'Network Diagnostics & Hardware',
    categoryLabel: 'Hardware & Systems',
    group: 'ai-tools',
    context: 'Network switch installation, Ethernet cabling, firewalls, and PCB bench testing.',
    heatLevel: 5,
  },
  {
    badge: 'GIT',
    name: 'Git & Version Control',
    categoryLabel: 'Developer Tooling',
    group: 'ai-tools',
    context: 'Automated shallow repo cloning, monorepo workflows, and version control.',
    heatLevel: 5,
  },
];

export const RESUME_SKILL_GROUPS = [
  {
    label: 'Languages:',
    value: ' TypeScript, JavaScript (ES6+), Python (3.11+), C++, Java, SQL, VBA',
  },
  {
    label: 'Frontend & UI:',
    value:
      ' React (18/19), React Native (Expo Router), React Native SVG, D3-Shape, WebGL 2, Zustand, TanStack Query, Vite, Tailwind CSS, Framer Motion, GSAP, Lenis, Mermaid.js',
  },
  {
    label: 'Backend & APIs:',
    value:
      ' Fastify 5, FastAPI, Node.js, discord.js v14, Asyncio, Pydantic v2, Zod, Vitest, REST APIs, OpenAPI, Server-Sent Events (SSE), Monorepos',
  },
  {
    label: 'Data & Storage:',
    value: ' PostgreSQL 16, Prisma ORM, Drizzle ORM, Firebase (Firestore, Auth)',
  },
  {
    label: 'AI & Systems:',
    value:
      ' Google GenAI SDK (google-genai), Gemini 3.8 Flash, Gemini 3.5 Flash Lite, Gemini 1.5 Pro, AST Parsing',
  },
  {
    label: 'Hardware & SDR:',
    value:
      ' LimeSDR, SoapySDR, Lime Suite, GNU Radio, NumPy Signal Processing, Embedded Motor Testing, PCB Validation',
  },
  {
    label: 'DevOps & IT:',
    value:
      ' Docker, Docker Compose, Git (--depth 1), Active Directory, ITSM Workflows, Microsoft 365, Azure Cloud',
  },
] as const;
