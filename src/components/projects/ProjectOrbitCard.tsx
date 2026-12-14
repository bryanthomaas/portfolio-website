import type { ProjectItem } from '../../content';
import { renderHighlightedCopy } from '../../lib/highlightMetrics';
import { ProjectVisual } from '../ProjectVisuals';

interface ProjectOrbitCardProps {
  readonly project: ProjectItem;
}

export function ProjectOrbitCard({ project }: ProjectOrbitCardProps) {
  return (
    <article className="project-orbit-card glass-panel flex w-full flex-col justify-between p-6 will-change-[transform,opacity] lg:w-[740px] lg:shrink-0 xl:w-[780px]">
      <div>
        <ProjectVisual project={project} />

        <div className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row">
          <div className="min-w-0 flex-1">
            <h3
              className="text-[22px] leading-snug font-bold tracking-[-0.015em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {project.title}
            </h3>
            <p
              className="mt-0.5 text-[14.25px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              {project.subtitle}
            </p>
          </div>

          <a
            href={project.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm shrink-0"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
            <span>GitHub Repository ↗</span>
          </a>
        </div>

        <ul
          className="mt-4 flex list-disc flex-col gap-2.5 pl-4 text-[14.25px] leading-[1.6]"
          style={{ color: 'var(--text-body)' }}
        >
          {project.bullets.map((bullet) => (
            <li key={bullet}>{renderHighlightedCopy(bullet)}</li>
          ))}
        </ul>
      </div>

      <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--border-glass-subtle)' }}>
        <div className="flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full px-2.5 py-0.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--surface-glass-1)',
                border: '1px solid var(--border-glass-default)',
                color: 'var(--text-primary)',
                textShadow: 'var(--text-halo-meta)',
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
