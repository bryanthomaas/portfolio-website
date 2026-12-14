import { describe, expect, it } from 'vitest';
import {
  EYE_STAGES,
  createEyeState,
  eyelidBoundsAt,
  sampleEyeCell,
  stepEyeState,
  triggerStageChange,
} from '../crimsonEyeEngine';

describe('crimsonEyeEngine', () => {
  it('cycles through all 5 evolution stages, triggers dramatic screen shake, and wraps back to Stage I', () => {
    const state = createEyeState(false);
    expect(state.stage).toBe(0);
    expect(EYE_STAGES).toHaveLength(5);

    const visited: number[] = [state.stage];
    for (let i = 1; i <= 5; i++) {
      const res = triggerStageChange(state, i * 1500);
      visited.push(res.stage);
      expect(state.shockwaveActive).toBe(true);
      expect(state.spinBoost).toBeGreaterThan(0);
      expect(state.shakeStrength).toBeGreaterThan(0.7);
    }

    // Confirm shake actively displaces canvas then decays smoothly to zero
    stepEyeState(state, 0.016);
    expect(Math.hypot(state.shakeX, state.shakeY)).toBeGreaterThan(0.5);
    for (let i = 0; i < 60; i++) stepEyeState(state, 0.03);
    expect(state.shakeStrength).toBe(0);

    expect(visited).toEqual([0, 1, 2, 3, 4, 0]);
  });

  it('triggers Glitch Storm on 4 rapid clicks within 1.2s and decays smoothly', () => {
    const state = createEyeState(false);
    let triggered = false;
    for (let i = 0; i < 4; i++) {
      const res = triggerStageChange(state, 1000 + i * 200);
      triggered = triggered || res.glitchTriggered;
    }

    expect(triggered).toBe(true);
    expect(state.glitchStrength).toBe(1);

    for (let i = 0; i < 120; i++) {
      stepEyeState(state, 0.03);
    }
    expect(state.glitchStrength).toBe(0);
  });

  it('morphs pupil from circle when away to vertical slit line when cursor is around', () => {
    const state = createEyeState(false);
    state.pointerActive = true;
    state.targetGazeX = 0;
    state.targetGazeY = 0;
    const openBefore = eyelidBoundsAt(0, state.blink, state.squint).open;

    // When away (squint = 0), horizontal side of circular pupil (col 64, row 26) is black pupil (null)
    expect(sampleEyeCell(64, 26, 136, 64, state)).toBeNull();
    // Upper tip along center vertical axis (col 68, row 20) is iris when circle
    const upperCircle = sampleEyeCell(68, 20, 136, 64, state);
    expect(upperCircle).not.toBeNull();

    // Bring cursor around -> squint -> 1 narrows pupil to razor vertical line
    state.hoveringEye = true;
    for (let i = 0; i < 20; i++) stepEyeState(state, 0.03);
    const openSquinted = eyelidBoundsAt(0, state.blink, state.squint).open;

    expect(state.squint).toBeGreaterThan(0.85);
    expect(openSquinted).toBeLessThan(openBefore * 0.8);
    // Horizontal side is now crimson iris (pupil thinned to a line), while upper vertical center is slit (null)
    expect(sampleEyeCell(64, 26, 136, 64, state)?.tone).toMatch(/^iris-/);
    expect(sampleEyeCell(68, 21, 136, 64, state)).toBeNull();

    state.hoveringEye = false;
    for (let i = 0; i < 30; i++) stepEyeState(state, 0.03);
    expect(state.squint).toBeLessThan(0.1);
  });

  it('renders sclera, vibrant crimson iris, Eclipse glowing core orb, falling blood, and no center meridian line', () => {
    const state = createEyeState(false);
    state.pointerActive = true;
    state.targetGazeX = 0;
    state.targetGazeY = 0;

    const scleraCell = sampleEyeCell(32, 26, 136, 64, state);
    const irisCell = sampleEyeCell(56, 26, 136, 64, state);
    expect(scleraCell).not.toBeNull();
    expect(scleraCell?.tone).toMatch(/^sclera-/);
    expect(irisCell).not.toBeNull();
    expect(irisCell?.tone).toMatch(/^iris-/);

    // Confirm no stray vertical meridian line cuts down the top of the screen
    const topCenterCell = sampleEyeCell(68, 0, 136, 64, state);
    expect(topCenterCell).toBeNull();

    // Confirm blood droplet actively falls in Stage I
    const dropStart = state.tears[0].dropY;
    for (let i = 0; i < 10; i++) stepEyeState(state, 0.03);
    expect(state.tears[0].dropY).toBeGreaterThan(dropStart);

    // Stage V (Eclipse) has a glowing crimson center orb right at center
    triggerStageChange(state, 5000, 4);
    state.blink = 0;
    state.shutterFlash = 0;
    state.shakeStrength = 0;
    const eclipseCenter = sampleEyeCell(68, 26, 136, 64, state);
    expect(eclipseCenter).not.toBeNull();
    expect(eclipseCenter?.tone).toMatch(/^iris-/);
  });
});
