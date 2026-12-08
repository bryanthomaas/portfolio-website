import React from 'react';

// Curated impact & performance proof points only (never version numbers or product names like Microsoft 365).
const IMPACT_REGEX =
  /(3\.47 GPA|50\+ repos|50\+ public repositories|under 2\.5 minutes|roughly 85%|150,000-line|20×20|8 algorithms|5 algorithms|60fps|1,000 Monte Carlo simulations|1,000 simulations|18 months|C\(9,\s*4\)\s*=\s*126|<\s*1ms|8\+ student workers|93rd percentile|A\+\s*average|\b\d+(?:\.\d+)?%)/g;

export function renderHighlightedCopy(text: string): React.ReactNode {
  const parts = text.split(IMPACT_REGEX);
  if (parts.length <= 1) return text;

  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      return (
        <strong key={idx} className="metric-highlight">
          {part}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
