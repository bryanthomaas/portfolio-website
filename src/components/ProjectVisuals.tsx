import React, { useState } from 'react';
import type { ProjectItem } from '../content';

interface ProjectVisualProps {
  readonly project: ProjectItem;
}

export const ProjectVisual: React.FC<ProjectVisualProps> = React.memo(({ project }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const visual = project.visual;
  if (!visual) return null;

  const slides = visual.gallery && visual.gallery.length > 0 ? visual.gallery : null;
  const current = slides ? (slides[activeSlide] ?? slides[0]) : null;
  const src = current ? current.url : visual.imageUrl;
  const alt = current ? current.alt : visual.imageAlt || `${project.title} preview`;
  const isContain = visual.fit === 'contain';

  return (
    <div
      className="project-visual"
      style={visual.backdropColor ? { backgroundColor: visual.backdropColor } : undefined}
    >
      <img
        src={src}
        alt={alt}
        className={`project-img ${isContain ? 'project-img-contain' : ''}`.trim()}
        width="680"
        height="316"
        loading="eager"
        decoding="async"
      />
      {slides && slides.length > 1 && (
        <div className="project-gallery-tabs" role="tablist" aria-label={`${project.title} previews`}>
          {slides.map((slide, idx) => (
            <button
              key={slide.label}
              type="button"
              role="tab"
              aria-selected={activeSlide === idx}
              onClick={() => setActiveSlide(idx)}
              className={`project-gallery-tab ${activeSlide === idx ? 'active' : ''}`}
            >
              {slide.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

ProjectVisual.displayName = 'ProjectVisual';
