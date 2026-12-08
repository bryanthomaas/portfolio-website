import { describe, expect, it } from 'vitest';
import { renderHighlightedCopy } from '../highlightMetrics';

describe('renderHighlightedCopy', () => {
  it('never highlights product or version numbers like Microsoft 365 or PostgreSQL 16', () => {
    const m365 = 'Set up Azure virtual machines and configured Microsoft 365 user accounts for client deployments.';
    expect(renderHighlightedCopy(m365)).toBe(m365);

    const pg = 'Stores balanced entries in PostgreSQL 16 and falls back on 429/503 rate limits.';
    expect(renderHighlightedCopy(pg)).toBe(pg);
  });

  it('highlights genuine measurable impact metrics cleanly', () => {
    const bio = 'Computer Engineering graduate from the University of Cincinnati (3.47 GPA).';
    const rendered = renderHighlightedCopy(bio);
    expect(Array.isArray(rendered)).toBe(true);

    const perf = 'Evaluates C(9, 4) = 126 team splits in < 1ms and saves roughly 85% time.';
    const renderedPerf = renderHighlightedCopy(perf);
    expect(Array.isArray(renderedPerf)).toBe(true);
  });
});
