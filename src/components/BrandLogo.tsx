import React from 'react';

interface BrandLogoProps {
  readonly size?: number;
  readonly className?: string;
}

/**
 * Isometric 3D Systems Matrix Brand Mark from bryanthomas.site,
 * bound strictly to Obsidian Horizon semantic tokens (zero raw hex literals).
 */
export const BrandLogo: React.FC<BrandLogoProps> = React.memo(({ size = 34, className = '' }) => {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          width="64"
          height="64"
          rx="15"
          fill="var(--obsidian-950)"
          stroke="var(--border-glass-strong)"
          strokeWidth="1.75"
        />
        <polygon points="32,13 50,23 32,33 14,23" fill="var(--ice-50)" />
        <polygon points="14,26 30,35 30,51 14,42" fill="var(--ice-50)" />
        <polygon points="18,34 26,38.5 26,45 18,40.5" fill="var(--obsidian-950)" />
        <polygon points="34,35 50,26 50,42 34,51" fill="var(--ice-50)" />
        <circle cx="42" cy="38.5" r="3.6" fill="var(--crimson-400)" />
      </svg>
    </span>
  );
});

BrandLogo.displayName = 'BrandLogo';
export default BrandLogo;
