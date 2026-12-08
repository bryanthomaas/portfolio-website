import { describe, expect, it } from 'vitest';
import {
  clamp01,
  computeCardRimGlow,
  computeVortexUniforms,
  lerp,
  smoothstep,
} from '../storyMath';

describe('storyMath scroll stage curves', () => {
  it('clamps out-of-range and NaN inputs into [0, 1]', () => {
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(0.45)).toBe(0.45);
    expect(clamp01(4.2)).toBe(1);
  });

  it('starts vortex scale and meadow exit immediately from p = 0.02', () => {
    const atZero = computeVortexUniforms(0);
    const atEarlyTick = computeVortexUniforms(0.02);

    expect(atEarlyTick.scale).toBeGreaterThan(atZero.scale);
    expect(atEarlyTick.poppyExitOffset).toBeGreaterThan(0);
  });

  it('transitions smoothly across all six scroll stages', () => {
    const stage2 = computeVortexUniforms(0.15);
    expect(stage2.diskTilt).toBeGreaterThan(0.7);
    expect(stage2.poppyExitOffset).toBe(1);

    const stage3 = computeVortexUniforms(0.35);
    expect(stage3.warpPlunge).toBeGreaterThan(0.85);
    expect(stage3.scale).toBeGreaterThan(1.6);

    const stage4 = computeVortexUniforms(0.64);
    expect(stage4.nebulaBloom).toBeGreaterThan(0.85);

    const stage5 = computeVortexUniforms(0.82);
    expect(stage5.gravityRipples).toBeGreaterThan(0.85);

    const stage6 = computeVortexUniforms(1.0);
    expect(stage6.coronaEclipse).toBeGreaterThan(0.95);
    expect(stage6.poppyExitOffset).toBeLessThan(0.15);
  });

  it('keeps spiral twist bounded across the full scroll range', () => {
    for (let step = 0; step <= 100; step++) {
      const u = computeVortexUniforms(step / 100);
      expect(u.twist).toBeGreaterThanOrEqual(2.35);
      expect(u.twist).toBeLessThanOrEqual(2.8);
    }
  });

  it('scales panel rim illumination by vortex proximity', () => {
    expect(lerp(10, 20, 0.5)).toBe(15);
    expect(smoothstep(0.2, 0.8, 0.5)).toBeCloseTo(0.5, 4);

    const card = { left: 400, top: 250, width: 400, height: 300 };
    const closeGlow = computeCardRimGlow(card, 600, 400, 1440);
    const farGlow = computeCardRimGlow(card, 20, 20, 1440);

    expect(closeGlow.rimAlpha).toBeGreaterThan(0.85);
    expect(closeGlow.rimAlpha).toBeGreaterThan(farGlow.rimAlpha);
  });
});
