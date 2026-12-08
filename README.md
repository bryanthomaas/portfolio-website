<div align="center">

# Bryan Thomas

**Computer Engineer & Full-Stack Systems Developer**

Interactive personal portfolio built with React 19, TypeScript, WebGL, GSAP, and Lenis.

[![Live Site](https://img.shields.io/badge/Live-bryanthomas.site-ef1d36?style=for-the-badge&logo=vercel&logoColor=white)](https://www.bryanthomas.site)
[![React 19](https://img.shields.io/badge/React-19-111827?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-111827?style=for-the-badge&logo=typescript&logoColor=3178c6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-111827?style=for-the-badge&logo=vite&logoColor=bd34fe)](https://vite.dev/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-111827?style=for-the-badge&logo=greensock&logoColor=88ce02)](https://gsap.com/)

<br />

<a href="https://www.bryanthomas.site">
  <img src="docs/screenshots/hero.png" alt="Bryan Thomas portfolio hero with WebGL accretion vortex and animated crimson poppy meadow" width="100%" />
</a>

</div>

---

## Visual Tour

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/sandbox.png" alt="Interactive 3D isometric pathfinding sandbox running A* around weighted terrain" width="100%" />
      <p align="center">
        <strong>3D Pathfinding Sandbox</strong><br />
        <sub>Paint walls, swamps (cost 5), and mountains (cost 10) on an isometric grid and compare A*, Dijkstra, BFS, and Greedy live.</sub>
      </p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/projects.png" alt="Featured Projects horizontal showcase featuring AlgoVision 2.0" width="100%" />
      <p align="center">
        <strong>Featured Projects Showcase</strong><br />
        <sub>Pinned horizontal scroll gallery with center-weighted spotlight focus, category filters, and direct GitHub links.</sub>
      </p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/experience.png" alt="3D Rolodex Professional Experience deck with interactive left timeline spine" width="100%" />
      <p align="center">
        <strong>3D Rolodex Experience Deck</strong><br />
        <sub>Scroll-driven vertical Rolodex with flat reading dwell plateaus, clickable timeline spine, and synced section progress rail.</sub>
      </p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/contact.png" alt="Get in Touch section with Direct Communication channels and message form" width="100%" />
      <p align="center">
        <strong>Direct Contact & Resume</strong><br />
        <sub>One-click copy for email and phone, pre-filled inquiry composer, printable resume modal, and ⌘K quick search.</sub>
      </p>
    </td>
  </tr>
</table>

---

## Highlights

- **WebGL Accretion Horizon & Poppy Meadow:** Custom GLSL fragment shader paired with a multi-layer 2D canvas foreground that reacts to scroll depth and pointer parallax, opening with a weaving dot-matrix intro and crimson shockwave reveal.
- **Interactive 3D Pathfinding Sandbox:** Built-in isometric pathfinding solver (`A*`, `Dijkstra`, `BFS`, `Greedy`) with paintable terrain weights, maze/hill generators, and live step/cost readouts.
- **3D Rolodex Experience & Horizontal Projects:** GSAP `ScrollTrigger` + Lenis smooth scrolling with flat reading plateaus, snap settling, and a live right-edge chapter rail synced to total pinned document height.
- **Keyboard-First & Accessible:** Global `⌘K` / `Ctrl+K` quick navigation palette, printable resume sheet, semantic landmarks, and automatic `prefers-reduced-motion` fallbacks.
- **Content-Driven Architecture:** All text, projects, jobs, skills, and education entries live in typed modules under `src/content/`, keeping both the main portfolio and the Resume modal in sync from a single source of truth.

---

## Updating Portfolio Content

Every editable section is isolated in `src/content/`. Editing an entry updates both the main page and the printable Resume modal automatically:

| What you want to update | File to edit | Notes |
| --- | --- | --- |
| Bio, headline, contact links, portrait, resume PDF | `src/content/profile.ts` | Email, phone, GitHub, LinkedIn, `portraitUrl`, `resumePdfUrl` |
| Add or edit a project | `src/content/projects.ts` | Add a `ProjectItem` to `PROJECTS` and place images in `public/images/` |
| Add or edit a job or co-op role | `src/content/experience.ts` | Prepend a new entry to `EXPERIENCE` (`idx === 0` is marked Current Role) |
| Add or edit technical skills | `src/content/skills.ts` | Update `SKILLS` (cards) and `RESUME_SKILL_GROUPS` (resume view) |
| Add a degree or certification | `src/content/education.ts` | Update `EDUCATION` entries |
| Replace Resume PDF | `public/Bryan_Thomas_Resume.pdf` | Overwrite the file or point `resumePdfUrl` to a new path |

---

## Tech Stack

| Layer | Tools |
| --- | --- |
| Framework & Language | React 19, TypeScript 6, Vite 8 |
| Styling & UI | Tailwind CSS v4, custom OLED CSS tokens, Lucide icons |
| Motion & Graphics | Custom GLSL WebGL shader, HTML5 2D Canvas, GSAP (`ScrollTrigger`), Lenis, `thinking-orbs` |
| Testing & Hosting | Vitest, Vercel (SPA routing + security headers) |

---

## Project Structure

```text
├── docs/screenshots/   # README showcase captures
├── public/             # Static images, favicon, poppy ground plate, resume PDF
└── src/
    ├── content/        # Editable data (profile, projects, experience, skills, education)
    ├── components/
    │   ├── stage/      # WebGL black-hole shader & 2D poppy meadow canvas
    │   ├── projects/   # Featured project cards
    │   ├── contact/    # Direct channels & mailto form
    │   ├── modals/     # Printable resume dialog
    │   └── nav/        # Quick search popover (⌘K)
    ├── hooks/          # Lenis + GSAP bridge, rim lighting, keyboard shortcuts
    ├── lib/            # Pathfinding engine, scroll math, poppy geometry, unit tests
    ├── shaders/        # GLSL vertex & fragment shaders
    └── styles/         # Tokens, glass surfaces, buttons, sandbox, modals
```

---

## Local Development

```bash
git clone https://github.com/bryanthomaas/portfolio-website.git
cd portfolio-website
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run Vitest unit test suite |

---

<div align="center">
  <sub>Built by <a href="https://github.com/bryanthomaas">Bryan Thomas</a> · <a href="https://www.bryanthomas.site">bryanthomas.site</a> · <a href="https://www.linkedin.com/in/bryanthomas543/">LinkedIn</a></sub>
</div>
