# Bryan Thomas | Portfolio

Personal portfolio built with React 19, TypeScript, Vite, Tailwind CSS v4, GSAP, Lenis, and WebGL.

## Quick Start

```bash
npm install
npm run dev
```

Other scripts:

- `npm run build`: type-check and build production bundle into `dist/`
- `npm run preview`: preview the production build locally
- `npm test`: run unit tests

## Updating Portfolio Content

All copy and structured portfolio data lives in `src/content/`. The printable Resume modal reads directly from these same files, so updating an entry updates both the main page and the resume view automatically.

| To update... | Edit file | Notes |
| --- | --- | --- |
| Bio, contact links, portrait, resume PDF | `src/content/profile.ts` | Email, phone, GitHub, LinkedIn, headline, bio, `portraitUrl` |
| Add or edit a project | `src/content/projects.ts` | Append a `ProjectItem` object to `PROJECTS` (screenshots go in `public/images/`) |
| Add or edit a job / co-op role | `src/content/experience.ts` | Add a new object to the top of `EXPERIENCE` (`resumeSummary` populates the resume sheet) |
| Add or edit skills | `src/content/skills.ts` | Update `SKILLS` (cards) and `RESUME_SKILL_GROUPS` (resume lines) |
| Add a degree or certification | `src/content/education.ts` | Add an entry to `EDUCATION` |
| Replace Resume PDF | `public/Bryan_Thomas_Resume.pdf` | Keep the filename or update `resumePdfUrl` in `src/content/profile.ts` |

## Project Layout

```text
src/
├── content/        # Editable portfolio data (profile, projects, experience, skills, education)
├── components/
│   ├── stage/      # WebGL background shader & animated poppy meadow canvas
│   ├── nav/        # Quick search popover
│   ├── projects/   # Horizontal project card
│   ├── contact/    # Direct channels & mailto contact form
│   └── modals/     # Printable resume dialog
├── hooks/          # Smooth scroll, rim lighting, keyboard shortcuts
├── lib/            # Pathfinding solver, scroll math, poppy geometry/sprites, validation
├── shaders/        # GLSL vertex & fragment shaders
└── styles/         # Design tokens, glass surfaces, buttons, sandbox, modals
```
