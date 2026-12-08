export type ProjectCategory = 'ai-cloud' | 'fullstack' | 'frontend-3d' | 'hardware-rf';

export interface ProjectSpecSection {
  heading: string;
  items: { lead: string; text: string }[];
}

export type ProjectVisualConfig =
  | {
      type: 'image';
      imageUrl: string;
      imageAlt?: string;
      fit?: 'cover' | 'contain';
      backdropColor?: string;
      gallery?: { url: string; alt: string; label: string }[];
    }
  | {
      type: 'pipeline';
      steps: { title: string; subtitle: string }[];
    }
  | {
      type: 'metrics';
      headlineLabel: string;
      headlineValue: string;
      delta?: string;
      badge?: string;
      pills: string[];
    }
  | {
      type: 'signal';
      formula: string;
      formulaSub: string;
      leftNode: { title: string; subtitle: string };
      rightNode: { title: string; subtitle: string };
      waveLabels: [string, string];
      pills: string[];
    };

export interface ProjectItem {
  id: string;
  code: string;
  domainTag: string;
  categories: ProjectCategory[];
  title: string;
  subtitle: string;
  repo: string;
  visual?: ProjectVisualConfig;
  description: string;
  bullets: string[];
  tags: string[];
  specSections: ProjectSpecSection[];
  includeInResume?: boolean;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'auto-documenter',
    code: 'Full Stack & Systems',
    domainTag: 'Python 3.11 · FastAPI · Gemini · SSE',
    categories: ['ai-cloud', 'fullstack'],
    title: 'Auto Codebase Documenter',
    subtitle: 'GitHub Repo Documentation & Dependency Mapper',
    repo: 'https://github.com/bryanthomaas/Auto-Documenter',
    visual: {
      type: 'image',
      imageUrl: '/images/auto-documenter.png',
      imageAlt: 'Auto Codebase Documenter interface screenshot',
    },
    description:
      'Paste any public GitHub repository URL to generate plain-English module docs and interactive Mermaid dependency graphs.',
    bullets: [
      'Generates plain-English docs and interactive Mermaid dependency graphs for public GitHub repos. Tested on 50+ repos in under 2.5 minutes on average, cutting onboarding time by roughly 85%.',
      'Supports a fast offline mode that reads manifest files (package.json, pyproject.toml, go.mod, Cargo.toml) and local imports with zero API calls, plus a deep mode using Gemini 3.8 Flash with automatic fallback to 3.5 Flash Lite when rate-limited.',
      'Streams live progress (Cloning → Analyzing → Writing → Packaging) over Server-Sent Events via FastAPI background workers, with a 150,000-line limit and automatic temp cleanup so large repos stay safe.',
    ],
    tags: [
      'Python 3.11',
      'FastAPI',
      'Google GenAI SDK',
      'Gemini 3.8 Flash',
      'Server-Sent Events',
      'React 18',
      'Mermaid.js',
      'Docker',
    ],
    specSections: [],
  },
  {
    id: 'algo-visualizer',
    code: 'Frontend & Algorithm Engine',
    domainTag: 'React 19 · TypeScript 6 · Vite 8 · Tailwind v4',
    categories: ['frontend-3d', 'fullstack'],
    title: 'AlgoVision 2.0',
    subtitle: 'Interactive 2.5D & Real-Time Algorithm Visualizer',
    repo: 'https://github.com/bryanthomaas/Algo-Visualizer',
    visual: {
      type: 'image',
      imageUrl: '/images/algo-visualizer.png',
      imageAlt: 'AlgoVision 2.0: 20×20 weighted isometric Pathfinder with live leaderboard and pseudocode trace',
      gallery: [
        {
          url: '/images/algo-visualizer.png',
          alt: 'AlgoVision 2.0: 20×20 weighted isometric Pathfinder with live leaderboard and pseudocode trace',
          label: 'Pathfinder',
        },
        {
          url: '/images/algo-visualizer-sorting.png',
          alt: 'AlgoVision 2.0: Sorting Lab comparing QuickSort with live swap leaderboard and pseudocode trace',
          label: 'Sorting Lab',
        },
        {
          url: '/images/algo-visualizer-graphs.png',
          alt: 'AlgoVision 2.0: Trees & Graphs studio tracing Kruskal MST with live graph controls',
          label: 'Trees & Graphs',
        },
      ],
    },
    description:
      'Browser-based visualizer for pathfinding, sorting, graphs, and binary search trees with live pseudocode tracing and 60fps playback.',
    bullets: [
      'Combines three interactive labs in one app: a 20×20 weighted isometric Pathfinder (8 algorithms, 4 maze generators, 5× Swamps, 10× Mountains), a Sorting Lab (5 algorithms across 8–64 items), and a Trees & Graphs lab (Kruskal, Prim, Dijkstra, BFS/DFS, BST).',
      'Re-renders only changed grid rows on each step so timeline scrubbing, stepping backward, and live pseudocode highlighting stay smooth at 60fps.',
      'Compares algorithms side by side on a live leaderboard with optional audio pitch feedback, backed by automated tests for shortest-path accuracy and WCAG 2.2 AA contrast.',
    ],
    tags: [
      'React 19',
      'TypeScript 6',
      'Vite 8',
      'Tailwind CSS v4',
      'Framer Motion',
      'HTML5 Canvas',
      'Web Audio API',
      'WCAG 2.2 AA',
    ],
    specSections: [],
  },
  {
    id: 'vault-ledger',
    code: 'Mobile & Full-Stack',
    domainTag: 'React Native · Fastify 5 · PostgreSQL 16',
    categories: ['fullstack'],
    title: 'Vault Ledger',
    subtitle: 'Double-Entry Personal Finance & Cash Flow Forecaster',
    repo: 'https://github.com/bryanthomaas/Vault-Ledger',
    visual: {
      type: 'image',
      imageUrl: '/images/vault-ledger.png',
      imageAlt: 'Vault Ledger mobile dashboard screenshot',
    },
    description:
      'Mobile and backend personal finance app built on a real double-entry accounting ledger that forecasts future cash flow from past spending.',
    bullets: [
      'Stores every transaction as balanced debit and credit entries in integer cents (PostgreSQL bigint) so balances never suffer from floating-point rounding errors.',
      'Runs background jobs to process spare-change round-ups and savings splits safely, using database idempotency keys so a round-up can never trigger duplicate charges or infinite loops.',
      'Runs 1,000 Monte Carlo simulations from your spending history to project conservative (p10), median (p50), and optimistic (p90) net worth alongside recurring bills.',
      'Protected with Face ID / Touch ID and Argon2id password hashing, plus an offline demo mode pre-loaded with 18 months of sample transactions.',
    ],
    tags: [
      'React Native (Expo)',
      'Fastify 5',
      'PostgreSQL 16',
      'Drizzle ORM',
      'TypeScript',
      'Zustand',
      'TanStack Query',
      'Argon2id',
      'Docker',
    ],
    specSections: [],
  },
  {
    id: 'spike-hub',
    code: 'Backend & Systems Bot',
    domainTag: 'TypeScript 5.8 · discord.js v14 · PostgreSQL 16 · Prisma',
    categories: ['fullstack', 'frontend-3d'],
    title: 'Spike Hub',
    subtitle: '10-Man Valorant Lobby & 5v5 Team Balancer Bot',
    repo: 'https://github.com/bryanthomaas/spike-hub',
    visual: {
      type: 'image',
      imageUrl: '/images/spike-hub-banner.svg',
      imageAlt: 'Spike Hub: Discord bot for 10-man Valorant lobbies, role-aware 5v5 balancing, map vetoes, and live stats',
      fit: 'contain',
      backdropColor: '#0D1117',
      gallery: [
        {
          url: '/images/spike-hub-banner.svg',
          alt: 'Spike Hub: Discord bot for 10-man Valorant lobbies, role-aware 5v5 balancing, map vetoes, and live stats',
          label: 'Overview',
        },
        {
          url: '/images/spike-hub-screens.svg',
          alt: 'Spike Hub: Discord embed previews showing a synced custom match MVP and player profile with per-map win rates',
          label: 'Discord Embeds',
        },
      ],
    },
    description:
      'Discord bot for running 10-man Valorant custom lobbies and pulling match stats via the HenrikDev API inside a single live-updating message.',
    bullets: [
      'Runs an entire 10-player custom lobby inside one live-updating Discord message, handling queue signups, 60-second ready checks, alternating captain map vetoes across 7 maps, side picks, voice channels, and post-match MVP imports.',
      'Checks all C(9, 4) = 126 possible 5v5 team splits in < 1ms to balance average Elo while avoiding duplicate agent roles, then updates ratings safely inside a single Prisma database transaction.',
      'Built with strict TypeScript 5.8, discord.js v14, PostgreSQL 16, Prisma ORM, validated API caching, Docker Compose, a /health check endpoint, and GitHub Actions running 27 Vitest tests.',
    ],
    tags: [
      'TypeScript 5.8',
      'discord.js v14',
      'PostgreSQL 16',
      'Prisma ORM',
      'Zod',
      'Vitest',
      'Docker',
      'GitHub Actions',
    ],
    specSections: [],
  },
  {
    id: 'wearable-sensor',
    code: 'Senior Design Capstone',
    domainTag: 'LimeSDR · SoapySDR · NumPy · GNU Radio',
    categories: ['hardware-rf'],
    title: 'Wireless Wearable RF Sensors: Time-of-Flight (ToF)',
    subtitle: 'RF Distance Measurement & Hardware Analysis',
    repo: 'https://github.com/bryanthomaas/Wearable-Strain-Sensor',
    visual: {
      type: 'image',
      imageUrl: '/images/rf-sensor-tof.svg',
      imageAlt: 'LimeSDR RF Time-of-Flight distance measurement schematic',
    },
    description:
      'Senior design capstone investigating short-range distance measurement between a LimeSDR radio and a passive wearable antenna using RF Time-of-Flight.',
    bullets: [
      'Measured target distance from round-trip radio signal delay using d = (c * t) / 2, where resolving 1 meter requires roughly 6.67 nanoseconds of timing accuracy.',
      'Wrote pulse transmission and raw I/Q signal processing scripts in Python, NumPy, and GNU Radio via SoapySDR.',
      'Documented the two physical hardware limits that break short-range SDR measurement: half-duplex TX/RX switching and USB buffer delays last longer than the nanosecond return signal, and saltwater in the human body shifts the wearable antenna\'s resonant frequency.',
    ],
    tags: [
      'LimeSDR',
      'SoapySDR API',
      'Lime Suite',
      'GNU Radio',
      'Python',
      'NumPy',
      'RF Signal Processing',
    ],
    specSections: [],
  },
];
