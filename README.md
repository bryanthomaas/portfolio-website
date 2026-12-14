# Bryan Thomas - Portfolio

My personal portfolio site, live at [bryanthomas.site](https://www.bryanthomas.site).

Built with React, TypeScript, Vite, Tailwind CSS, GSAP, Lenis, and a WebGL background shader.

<a href="https://www.bryanthomas.site">
  <img src="docs/screenshots/hero.png" alt="Portfolio home page" width="100%" />
</a>

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/sandbox.png" alt="Pathfinding sandbox" width="100%" />
      <p align="center"><sub>Interactive pathfinding grid where you can draw walls, swamps, and mountains and compare A*, Dijkstra, BFS, and Greedy.</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/projects.png" alt="Projects section" width="100%" />
      <p align="center"><sub>Projects carousel with category filters and links to each GitHub repo.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/experience.png" alt="Experience section" width="100%" />
      <p align="center"><sub>Work history laid out like a vertical rolodex with a clickable timeline on the left.</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/contact.png" alt="Contact section" width="100%" />
      <p align="center"><sub>Contact section with quick copy buttons for email/phone and a pre-filled email form.</sub></p>
    </td>
  </tr>
</table>

## What's in here

- **Background & animations:** A WebGL black hole shader behind the page, a crimson poppy canvas along the bottom of the hero, a quick loading animation on first visit, and an interactive ASCII eye at the footer that tracks your cursor and evolves when clicked.
- **Pathfinding sandbox:** You can click and drag on the tilted grid to paint walls or weighted tiles and watch different pathfinding algorithms solve it.
- **Projects, skills, experience, and education:** Horizontal scrolling project cards, grouped tech stack, a rolodex-style experience timeline, and a printable resume modal.
- **Navigation:** Quick search (`Ctrl+K` / `Cmd+K`) and a progress bar on the right side to jump between sections.

## Updating content

All portfolio text and items live in `src/content/`. Updating them updates both the page and the resume modal:

- `src/content/profile.ts`: bio, links, email, phone, portrait, and resume PDF path
- `src/content/projects.ts`: project cards (screenshots go in `public/images/`)
- `src/content/experience.ts`: jobs and co-ops (the first item is marked as the current role)
- `src/content/skills.ts`: skill cards and resume skill lines
- `src/content/education.ts`: degree and certifications
- `public/Bryan_Thomas_Resume.pdf`: downloadable resume PDF

## Running locally

```bash
git clone https://github.com/bryanthomaas/portfolio-website.git
cd portfolio-website
npm install
npm run dev
```

Other commands:

- `npm test` - run unit tests
- `npm run build` - type-check and build to `dist/`
- `npm run preview` - preview the production build locally
