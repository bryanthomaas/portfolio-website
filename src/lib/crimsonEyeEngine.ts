export type EyeStageIndex = 0 | 1 | 2 | 3 | 4;

export type EyeTone =
  | 'crease'
  | 'lash'
  | 'rim'
  | 'sclera-dim'
  | 'sclera-mid'
  | 'sclera-bright'
  | 'sclera-crimson'
  | 'iris-deep'
  | 'iris-mid'
  | 'iris-bright'
  | 'iris-hot'
  | 'tear-trail'
  | 'tear-bright'
  | 'ember'
  | 'shock-outer'
  | 'shock-core'
  | 'glitch-cyan'
  | 'specular';

export interface EyeStageMeta {
  readonly index: EyeStageIndex;
  readonly label: string;
  readonly prompt: string;
  readonly touchPrompt: string;
}

export const EYE_STAGES: readonly EyeStageMeta[] = [
  { index: 0, label: 'Stage I', prompt: 'Click the eye', touchPrompt: 'Tap the eye' },
  { index: 1, label: 'Stage II', prompt: 'Click again', touchPrompt: 'Tap again' },
  { index: 2, label: 'Stage III', prompt: 'Click again', touchPrompt: 'Tap again' },
  { index: 3, label: 'Stage IV', prompt: 'Click once more', touchPrompt: 'Tap once more' },
  { index: 4, label: 'Eclipse', prompt: 'Rapid-click for Glitch Storm', touchPrompt: 'Rapid-tap for Glitch Storm' },
];

export interface TearStream {
  readonly anchorX: number;
  readonly widthScale: number;
  readonly curveDir: number;
  length: number;
  maxLength: number;
  speed: number;
  dropY: number;
  dropVel: number;
  dropActive: boolean;
  dropCooldown: number;
  phase: number;
}

export interface EyeSimulationState {
  stage: EyeStageIndex;
  time: number;
  gazeX: number;
  gazeY: number;
  gazeVx: number;
  gazeVy: number;
  targetGazeX: number;
  targetGazeY: number;
  pointerActive: boolean;
  hoveringEye: boolean;
  squint: number;
  blink: number;
  blinkTimer: number;
  nextBlinkIn: number;
  shutterFlash: number;
  spinAngle: number;
  spinBoost: number;
  shockwave: number;
  shockwaveActive: boolean;
  shakeStrength: number;
  shakeX: number;
  shakeY: number;
  shakeRot: number;
  glitchStrength: number;
  clickTimestamps: number[];
  tears: TearStream[];
  reducedMotion: boolean;
}

export interface SampledEyeCell {
  ch: string;
  tone: EyeTone;
}

export interface EyeFrameCache {
  cols: number;
  lidTop: Float32Array;
  lidBot: Float32Array;
  tearStartY: Float32Array;
}

interface EmberSpec {
  readonly baseX: number;
  readonly speedY: number;
  readonly phase: number;
  readonly driftX: number;
  readonly freq: number;
}

const ASCII_RAMP = ' .:-=+*x#X%0@';
const GLITCH_CHARS = '=-/#%+*:@X';
const RAPID_CLICK_WINDOW_MS = 1200;
const RAPID_CLICK_THRESHOLD = 4;
const STAGE_SPIN_SPEEDS: readonly number[] = [0.24, 0.66, 1.02, 1.4, 1.18];

// Ambient drifting ash/ember motes framing the dark void around the eye
const AMBIENT_EMBERS: readonly EmberSpec[] = [
  { baseX: -0.96, speedY: 0.14, phase: 0.2, driftX: 0.05, freq: 1.4 },
  { baseX: -0.78, speedY: 0.19, phase: 1.7, driftX: 0.04, freq: 1.8 },
  { baseX: -0.56, speedY: 0.12, phase: 3.1, driftX: 0.06, freq: 1.2 },
  { baseX: -0.26, speedY: 0.16, phase: 4.5, driftX: 0.03, freq: 1.6 },
  { baseX: 0.28, speedY: 0.15, phase: 0.9, driftX: 0.04, freq: 1.5 },
  { baseX: 0.6, speedY: 0.21, phase: 2.4, driftX: 0.05, freq: 1.9 },
  { baseX: 0.84, speedY: 0.13, phase: 3.9, driftX: 0.06, freq: 1.3 },
  { baseX: 0.98, speedY: 0.17, phase: 5.2, driftX: 0.04, freq: 1.7 },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rampChar(v: number): string {
  const idx = Math.floor(clamp(v, 0, 0.999) * ASCII_RAMP.length);
  return ASCII_RAMP[idx] ?? '.';
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function createInitialTears(): TearStream[] {
  return [
    {
      anchorX: -0.44,
      widthScale: 1.02,
      curveDir: -0.9,
      length: 0.24,
      maxLength: 0.42,
      speed: 0.22,
      dropY: 0.34,
      dropVel: 0.36,
      dropActive: true,
      dropCooldown: 0,
      phase: 0.4,
    },
    {
      anchorX: -0.1,
      widthScale: 0.72,
      curveDir: 0.45,
      length: 0.14,
      maxLength: 0.3,
      speed: 0.18,
      dropY: 0,
      dropVel: 0,
      dropActive: false,
      dropCooldown: 0.9,
      phase: 2.1,
    },
    {
      anchorX: 0.44,
      widthScale: 0.98,
      curveDir: 0.95,
      length: 0.2,
      maxLength: 0.4,
      speed: 0.2,
      dropY: 0,
      dropVel: 0,
      dropActive: false,
      dropCooldown: 0.35,
      phase: 3.8,
    },
  ];
}

export function createEyeState(reducedMotion = false): EyeSimulationState {
  return {
    stage: 0,
    time: 0,
    gazeX: 0,
    gazeY: 0,
    gazeVx: 0,
    gazeVy: 0,
    targetGazeX: 0,
    targetGazeY: 0,
    pointerActive: false,
    hoveringEye: false,
    squint: 0,
    blink: 0,
    blinkTimer: 0,
    nextBlinkIn: 4.5,
    shutterFlash: 0,
    spinAngle: 0,
    spinBoost: 0,
    shockwave: 0,
    shockwaveActive: false,
    shakeStrength: 0,
    shakeX: 0,
    shakeY: 0,
    shakeRot: 0,
    glitchStrength: 0,
    clickTimestamps: [],
    tears: createInitialTears(),
    reducedMotion,
  };
}

export function createEyeFrameCache(cols: number): EyeFrameCache {
  return {
    cols,
    lidTop: new Float32Array(cols),
    lidBot: new Float32Array(cols),
    tearStartY: new Float32Array(3),
  };
}

export function prepareEyeFrame(
  cache: EyeFrameCache,
  cols: number,
  state: EyeSimulationState
): EyeFrameCache {
  if (cache.cols !== cols) {
    cache.cols = cols;
    cache.lidTop = new Float32Array(cols);
    cache.lidBot = new Float32Array(cols);
  }
  const open = Math.max(0.015, (1 - state.blink * 0.96) * (1 - state.squint * 0.26));
  for (let c = 0; c < cols; c++) {
    const ex = ((c + 0.5) / cols - 0.5) * 2.36;
    const absX = Math.abs(ex);
    if (absX >= 1) {
      cache.lidTop[c] = 0;
      cache.lidBot[c] = 0;
    } else {
      const arch = Math.pow(1 - absX * absX, 0.78);
      cache.lidTop[c] = -0.54 * arch * open;
      cache.lidBot[c] = 0.48 * arch * open;
    }
  }
  for (let i = 0; i < state.tears.length; i++) {
    const absX = Math.abs(state.tears[i].anchorX);
    const arch = absX < 1 ? Math.pow(1 - absX * absX, 0.78) : 0;
    cache.tearStartY[i] = Math.max(0.14, 0.48 * arch * open - 0.03);
  }
  return cache;
}

export function triggerStageChange(
  state: EyeSimulationState,
  nowMs: number,
  explicitStage?: EyeStageIndex
): { stage: EyeStageIndex; glitchTriggered: boolean } {
  const nextStage =
    explicitStage !== undefined ? explicitStage : (((state.stage + 1) % 5) as EyeStageIndex);
  state.stage = nextStage;

  state.clickTimestamps = state.clickTimestamps.filter((t) => nowMs - t <= RAPID_CLICK_WINDOW_MS);
  state.clickTimestamps.push(nowMs);
  const glitchTriggered =
    !state.reducedMotion && state.clickTimestamps.length >= RAPID_CLICK_THRESHOLD;

  if (glitchTriggered) {
    state.glitchStrength = 1;
  }

  if (!state.reducedMotion) {
    state.shockwave = 0.001;
    state.shockwaveActive = true;
    state.spinBoost = nextStage === 4 ? 9.0 : 6.2;
    state.shutterFlash = nextStage === 4 ? 1.0 : 0.85;
    state.shakeStrength = glitchTriggered || nextStage === 4 ? 1.45 : 1.05;
    const kickSign = nextStage % 2 === 0 ? 1 : -1;
    state.shakeX = kickSign * 18 * state.shakeStrength;
    state.shakeY = -12 * state.shakeStrength;
    state.shakeRot = kickSign * 1.9 * state.shakeStrength;
    state.blinkTimer = 0.001;
  }

  if (nextStage === 4) {
    for (let i = 0; i < state.tears.length; i++) {
      state.tears[i].length = 0.26 + i * 0.04;
      state.tears[i].dropActive = i !== 1;
      state.tears[i].dropY = state.tears[i].length + i * 0.06;
      state.tears[i].dropVel = 0.28;
      state.tears[i].dropCooldown = i * 0.25;
    }
  }

  return { stage: nextStage, glitchTriggered };
}

export function stepEyeState(state: EyeSimulationState, dtSec: number): void {
  const dt = clamp(dtSec, 0.001, 0.06);
  state.time += dt;

  if (state.reducedMotion) {
    state.gazeX += (state.targetGazeX - state.gazeX) * 0.25;
    state.gazeY += (state.targetGazeY - state.gazeY) * 0.25;
    state.squint = state.hoveringEye ? 0.92 : 0;
    state.blink = 0;
    state.shutterFlash = 0;
    state.shockwaveActive = false;
    state.shakeStrength = 0;
    state.shakeX = 0;
    state.shakeY = 0;
    state.shakeRot = 0;
    state.glitchStrength = 0;
    return;
  }

  let aimX = state.targetGazeX;
  let aimY = state.targetGazeY;
  if (!state.pointerActive) {
    aimX = Math.sin(state.time * 0.62) * 0.28 + Math.sin(state.time * 1.42) * 0.07;
    aimY = Math.cos(state.time * 0.5) * 0.13;
  }

  // Spring-damped 3D gaze physics
  const stiffness = 108;
  const damping = 16;
  const ax = (aimX - state.gazeX) * stiffness - state.gazeVx * damping;
  const ay = (aimY - state.gazeY) * stiffness - state.gazeVy * damping;
  state.gazeVx += ax * dt;
  state.gazeVy += ay * dt;
  state.gazeX = clamp(state.gazeX + state.gazeVx * dt, -1, 1);
  state.gazeY = clamp(state.gazeY + state.gazeVy * dt, -1, 1);

  // Proximity-driven pupil & lid response: circle when away, sharp vertical line when around
  const squintTarget = state.hoveringEye ? 1 : 0;
  const squintRate = squintTarget > state.squint ? 11.5 : 8.5;
  state.squint += (squintTarget - state.squint) * Math.min(1, dt * squintRate);

  if (state.blinkTimer > 0) {
    state.blinkTimer += dt;
    // Snappy 95ms stage-evolution twitch so the eye snaps wide open right into the peak of the screen shake
    const blinkDur = state.shutterFlash > 0.05 ? 0.095 : 0.21;
    const p = state.blinkTimer / blinkDur;
    if (p >= 1) {
      state.blink = 0;
      state.blinkTimer = 0;
    } else {
      state.blink = Math.sin(p * Math.PI);
    }
  } else if (!state.hoveringEye && state.glitchStrength < 0.05) {
    state.nextBlinkIn -= dt;
    if (state.nextBlinkIn <= 0) {
      state.blinkTimer = 0.001;
      state.nextBlinkIn = 4.2 + hash2(state.time, 3.7) * 3.0;
    }
  }

  state.shutterFlash = Math.max(0, state.shutterFlash - dt * 3.0);

  const baseSpin = STAGE_SPIN_SPEEDS[state.stage];
  state.spinAngle += (baseSpin + state.spinBoost) * dt;
  state.spinBoost *= Math.exp(-dt * 4.0);

  if (state.shockwaveActive) {
    state.shockwave += dt * 1.4;
    if (state.shockwave >= 1) {
      state.shockwave = 0;
      state.shockwaveActive = false;
    }
  }

  // Unmistakable damped cinematic screen shake (7-9 Hz, ~550ms punchy duration, X/Y + Z-rotation)
  const effectiveShake = Math.max(state.shakeStrength, state.glitchStrength * 0.9);
  if (effectiveShake > 0.02) {
    const t = state.time;
    const power = Math.pow(effectiveShake, 1.15);
    const ampPx = 20 * power;
    state.shakeX =
      (Math.sin(t * 46.0) * 0.65 + Math.cos(t * 63.0) * 0.35) * ampPx;
    state.shakeY =
      (Math.cos(t * 41.0) * 0.60 + Math.sin(t * 57.0) * 0.40) * ampPx * 0.78;
    state.shakeRot =
      (Math.sin(t * 39.0) * 0.7 + Math.cos(t * 53.0) * 0.3) * 2.1 * power;
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
    state.shakeRot = 0;
  }
  state.shakeStrength *= Math.exp(-dt * 2.85);
  if (state.shakeStrength < 0.018) state.shakeStrength = 0;

  if (state.glitchStrength > 0) {
    state.glitchStrength = Math.max(0, state.glitchStrength - dt * 0.56);
  }

  // Dripping & gravity-falling blood droplets across every stage, intensifying in Eclipse
  const isEclipse = state.stage === 4;
  const tearSpeedMult = isEclipse ? 1.25 : 0.72;
  const lengthScale = isEclipse ? 1.0 : 0.62;

  for (let i = 0; i < state.tears.length; i++) {
    const tear = state.tears[i];
    const cap = tear.maxLength * lengthScale;
    tear.length += tear.speed * tearSpeedMult * dt;

    if (tear.dropCooldown > 0) {
      tear.dropCooldown = Math.max(0, tear.dropCooldown - dt);
    }

    if (tear.length >= cap) {
      if (!tear.dropActive && tear.dropCooldown <= 0) {
        tear.dropActive = true;
        tear.dropY = tear.length;
        tear.dropVel = isEclipse ? 0.34 : 0.24;
      }
      tear.length = cap * 0.74;
    }

    if (tear.dropActive) {
      tear.dropVel += (isEclipse ? 1.55 : 1.15) * dt;
      tear.dropY += tear.dropVel * dt;
      if (tear.dropY > 0.94) {
        tear.dropActive = false;
        tear.dropCooldown = isEclipse ? 0.14 : 0.55 + i * 0.22;
      }
    }
  }
}

export function eyelidBoundsAt(
  ex: number,
  blink: number,
  squint: number
): { top: number; bottom: number; open: number } {
  const absX = Math.abs(ex);
  if (absX >= 1) return { top: 0, bottom: 0, open: 0 };
  const arch = Math.pow(1 - absX * absX, 0.78);
  const open = Math.max(0.015, (1 - blink * 0.96) * (1 - squint * 0.26));
  return {
    top: -0.54 * arch * open,
    bottom: 0.48 * arch * open,
    open,
  };
}

function isInsideTomoePattern(r: number, ang: number, count: number): boolean {
  const ringR = 0.57;
  if (Math.abs(r - ringR) < 0.036) return true;

  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i++) {
    const baseA = i * step + 0.55;
    const headX = Math.cos(baseA) * ringR;
    const headY = Math.sin(baseA) * ringR;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;

    if (Math.hypot(px - headX, py - headY) < 0.165) return true;

    let diff = ang - baseA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > -0.86 && diff < 0) {
      const tailT = -diff / 0.86;
      const tailR = ringR - tailT * 0.11;
      const tailHalfWidth = (1 - tailT) * 0.1 + 0.018;
      if (Math.abs(r - tailR) < tailHalfWidth) return true;
    }
  }

  return false;
}

function isInsideEclipseBlades(r: number, ang: number): boolean {
  if (r < 0.24) return false;
  if (r < 0.35) return true;
  if (r > 0.93) return false;

  const curvedAng = ang - (r - 0.35) * 1.62;
  const sector = ((((curvedAng * 3) / (Math.PI * 2)) % 1) + 1) % 1;
  const t = clamp((r - 0.35) / 0.58, 0, 1);
  const bladeFraction = 0.46 + Math.sin(t * Math.PI) * 0.18 - t * 0.11;
  return sector < bladeFraction;
}

export function sampleEyeCellInto(
  col: number,
  row: number,
  cols: number,
  rows: number,
  state: EyeSimulationState,
  cache: EyeFrameCache | null,
  out: SampledEyeCell
): boolean {
  const rawX = ((col + 0.5) / cols - 0.5) * 2.36;
  const rawY = ((row + 0.5) / rows - 0.41) * 1.96;

  let ex = rawX;
  let ey = rawY;
  const hasGlitch = state.glitchStrength > 0.02;
  const hasShakeJitter = state.shakeStrength > 0.24;
  let isScanlineGlitch = false;

  if (hasShakeJitter) {
    const rowJitter = (hash2(row, Math.floor(state.time * 42)) - 0.5) * 0.075 * state.shakeStrength;
    ex += rowJitter;
  }

  if (hasGlitch) {
    const g = state.glitchStrength;
    const band = Math.floor(row / 2);
    const bandHash = hash2(band, Math.floor(state.time * 24));
    if (bandHash > 0.62 - g * 0.26) {
      const shift = (bandHash - 0.5) * 0.66 * g;
      ex += shift;
      if (bandHash > 0.84) isScanlineGlitch = true;
    }

    const rFromCenter = Math.hypot(ex, ey);
    const swirl = g * 1.5 * Math.exp(-rFromCenter * 1.05) * Math.sin(state.time * 16);
    const cs = Math.cos(swirl);
    const sn = Math.sin(swirl);
    const wx = ex * cs - ey * sn;
    const wy = ex * sn + ey * cs;
    ex = wx;
    ey = wy;
  }

  let lidTop: number;
  let lidBot: number;
  if (cache && !hasGlitch && !hasShakeJitter && col >= 0 && col < cache.cols) {
    lidTop = cache.lidTop[col];
    lidBot = cache.lidBot[col];
  } else {
    const b = eyelidBoundsAt(ex, state.blink, state.squint);
    lidTop = b.top;
    lidBot = b.bottom;
  }

  const insideEye = Math.abs(ex) < 0.995 && ey >= lidTop && ey <= lidBot;

  // 1. Inside the almond eye aperture
  if (insideEye) {
    const distTop = ey - lidTop;
    const distBot = lidBot - ey;

    if (distTop < 0.032 || distBot < 0.026) {
      out.ch = distTop < 0.032 ? '=' : '-';
      out.tone = 'rim';
      return true;
    }

    // Inner tear-duct caruncle detail at far left corner
    if (ex < -0.84 && Math.abs(ey) < 0.14) {
      out.ch = ex < -0.9 ? ':' : '*';
      out.tone = 'iris-mid';
      return true;
    }

    // 3D spherical iris projection filling the vertical aperture cleanly
    const irisCenterX = state.gazeX * 0.36;
    const irisCenterY = state.gazeY * 0.16;
    const squashX = 1 / Math.max(0.76, 1 - state.gazeX * state.gazeX * 0.22);
    const squashY = 1 / Math.max(0.8, 1 - state.gazeY * state.gazeY * 0.2);

    const irisRadius = 0.485;
    const dx = ((ex - irisCenterX) * squashX) / irisRadius;
    const dy = ((ey - irisCenterY) * squashY) / irisRadius;
    const r = Math.hypot(dx, dy);

    if (r <= 1.0) {
      // Upper-left bright warm specular highlight cluster
      const g1 = Math.hypot(dx - (-0.36 + state.gazeX * 0.06), dy - (-0.34 + state.gazeY * 0.05));
      if (g1 < 0.155) {
        out.ch = g1 < 0.09 ? '@' : '#';
        out.tone = g1 < 0.105 ? 'specular' : 'iris-hot';
        return true;
      }

      // Lower-right warm amber-red internal refraction bounce (Stages I-IV)
      const g2 = Math.hypot(dx - (0.33 + state.gazeX * 0.05), dy - (0.34 + state.gazeY * 0.05));
      if (g2 < 0.125 && state.stage !== 4) {
        out.ch = g2 < 0.065 ? '%' : '*';
        out.tone = g2 < 0.07 ? 'specular' : 'iris-hot';
        return true;
      }

      // Crisp dark crimson outer limbal border
      if (r >= 0.9) {
        out.ch = r > 0.95 ? ':' : '#';
        out.tone = 'iris-deep';
        return true;
      }

      const ang = Math.atan2(dy, dx) - state.spinAngle;

      if (state.stage === 4) {
        // Stage V (Eclipse): circular crimson core when away, sharp vertical black slit when around
        if (state.squint > 0.2) {
          const slitRx = 0.12 * (1 - 0.68 * state.squint);
          const slitRy = 0.24 * (1 + 0.58 * state.squint);
          if (Math.hypot(dx / Math.max(0.036, slitRx), dy / slitRy) < 1.0) return false;
        }
        if (isInsideEclipseBlades(r, ang)) return false;
      } else {
        // Stages I-IV: circular black pupil when away (squint=0), razor-sharp vertical slit when around (squint=1)
        const basePupilR = 0.24;
        const pupilRx = basePupilR * (1 - 0.82 * state.squint);
        const pupilRy = basePupilR * (1 + 0.92 * state.squint);
        if (Math.hypot(dx / Math.max(0.04, pupilRx), dy / pupilRy) < 1.0) {
          return false;
        }

        if (state.stage === 1 && isInsideTomoePattern(r, ang, 1)) return false;
        if (state.stage === 2 && isInsideTomoePattern(r, ang, 2)) return false;
        if (state.stage === 3 && isInsideTomoePattern(r, ang, 3)) return false;
      }

      const radialFiber = 0.5 + 0.5 * Math.sin(ang * 28 + Math.sin(r * 11) * 1.35);
      const innerCoreGlow =
        state.stage === 4 && r < 0.24 ? 0.3 : (1 - smoothstep(0.22, 0.9, r)) * 0.28;
      const topShade = 0.68 + 0.32 * smoothstep(0.02, 0.15, distTop);
      const scanline = row % 2 === 0 ? 1 : 0.88;
      const squintBoost = state.squint * 0.16;
      const flashBoost = state.shutterFlash * 0.22;
      const lum = clamp(
        (0.56 + innerCoreGlow + radialFiber * 0.24 + squintBoost + flashBoost) * topShade * scanline,
        0.3,
        0.99
      );

      if (isScanlineGlitch) {
        out.ch = GLITCH_CHARS[Math.floor(hash2(col, row + state.time) * GLITCH_CHARS.length)] ?? '#';
        out.tone = 'glitch-cyan';
        return true;
      }

      out.ch = rampChar(lum);
      out.tone =
        lum > 0.85
          ? 'iris-hot'
          : lum > 0.65
            ? 'iris-bright'
            : lum > 0.45
              ? 'iris-mid'
              : 'iris-deep';
      return true;
    }

    // Warm ivory-to-crimson 3D spherical sclera with upper lid shadow & corner blood veins
    const sphereZ = Math.sqrt(Math.max(0.12, 1 - ex * ex * 0.54 - ey * ey * 0.82));
    const light = clamp(-ex * 0.18 - ey * 0.24 + sphereZ * 0.98, 0.3, 1);
    const lidShadow = smoothstep(0.01, 0.18, distTop);
    const cornerFade = smoothstep(1.01, 0.48, Math.abs(ex));
    const scanline = row % 2 === 0 ? 1 : 0.74;
    const scleraLum = clamp(
      light * (0.52 + 0.48 * lidShadow) * (0.4 + 0.6 * cornerFade) * scanline,
      0.2,
      0.98
    );

    if (isScanlineGlitch) {
      out.ch = GLITCH_CHARS[Math.floor(hash2(col + state.time, row) * GLITCH_CHARS.length)] ?? '=';
      out.tone = 'glitch-cyan';
      return true;
    }

    const irisHaloDist = r - 1.0;
    if (irisHaloDist < 0.24 && scleraLum > 0.28) {
      out.ch = rampChar(scleraLum * 0.94);
      out.tone = 'sclera-crimson';
      return true;
    }

    const veinWave = Math.sin(ey * 26 + ex * 14) + Math.cos(ey * 13 - ex * 22) * 0.5;
    const veinThreshold = state.stage >= 3 ? 0.72 : 0.84;
    if (Math.abs(ex) > 0.58 && veinWave > veinThreshold) {
      out.ch = Math.abs(ex) > 0.76 ? '#' : '=';
      out.tone = 'iris-mid';
      return true;
    }

    out.ch = rampChar(scleraLum);
    out.tone =
      scleraLum > 0.66 ? 'sclera-bright' : scleraLum > 0.42 ? 'sclera-mid' : 'sclera-dim';
    return true;
  }

  // 2. Dual dramatic crimson shockwave rings on stage transformation
  if (state.shockwaveActive) {
    const dist = Math.hypot(rawX * 0.84, rawY * 0.92);
    const ring1 = 0.4 + state.shockwave * 1.24;
    const band1 = Math.abs(dist - ring1);
    const ring2 = 0.22 + state.shockwave * 0.92;
    const band2 = Math.abs(dist - ring2);

    const hitBand = band1 < 0.17 ? band1 / 0.17 : band2 < 0.085 ? band2 / 0.085 : 2;
    if (hitBand < 1) {
      const falloff = (1 - hitBand) * (1 - state.shockwave * 0.42);
      const grain = 0.74 + 0.26 * hash2(col, row + Math.floor(state.time * 22));
      const intensity = falloff * grain;
      if (intensity > 0.11) {
        out.ch = rampChar(intensity);
        out.tone = intensity > 0.48 ? 'shock-core' : 'shock-outer';
        return true;
      }
    }
  }

  // 3. Dripping & falling crimson blood streams below the lower lid
  if (rawY > 0.1 && rawY < 1.2) {
    const isEclipse = state.stage === 4;
    for (let i = 0; i < state.tears.length; i++) {
      const tear = state.tears[i];
      const startY = cache
        ? cache.tearStartY[i]
        : Math.max(0.14, eyelidBoundsAt(tear.anchorX, state.blink, state.squint).bottom - 0.03);
      const relY = rawY - startY;

      if (relY >= 0 && relY <= tear.length) {
        const progress = relY / Math.max(0.05, tear.length);
        const curveX =
          tear.curveDir * Math.pow(progress, 1.55) * (isEclipse ? 0.095 : 0.055) +
          Math.sin(state.time * 1.8 + tear.phase + relY * 4) * 0.008;
        const dxTear = Math.abs(rawX - (tear.anchorX + curveX));
        const halfW =
          (isEclipse ? 0.052 : 0.028) *
          tear.widthScale *
          (0.45 + 0.72 * Math.pow(progress, 1.25));

        if (dxTear < halfW) {
          const edgeFade = 1 - dxTear / halfW;
          const isBulb = progress > 0.78;
          const lum = clamp(
            (isBulb ? 0.88 : 0.56) * edgeFade + (isEclipse ? 0.12 : 0.02),
            0.16,
            0.98
          );
          out.ch = isBulb && edgeFade > 0.5 ? '@' : rampChar(lum);
          out.tone = isBulb || lum > 0.62 ? 'tear-bright' : 'tear-trail';
          return true;
        }
      }

      if (tear.dropActive) {
        const endCurveX = tear.curveDir * (isEclipse ? 0.095 : 0.055);
        const dropCenterX = tear.anchorX + endCurveX;
        const dropCenterY = startY + tear.dropY;
        const dropDx = Math.abs(rawX - dropCenterX);
        const dropDy = rawY - dropCenterY;

        const headRx = isEclipse ? 0.044 : 0.03;
        const headRy = isEclipse ? 0.064 : 0.048;
        if (Math.hypot(dropDx / headRx, dropDy / headRy) < 1.0) {
          out.ch = dropDx < headRx * 0.52 ? '@' : '0';
          out.tone = 'tear-bright';
          return true;
        }
        if (dropDy < 0 && dropDy > -(isEclipse ? 0.15 : 0.1) && dropDx < headRx * 0.58) {
          out.ch = dropDy > -0.06 ? '#' : ':';
          out.tone = 'tear-trail';
          return true;
        }
      }
    }
  }

  // 4. Sculpted orbital details around the eye: lash spikes, double brow-ridge contour & temple fade
  const absEx = Math.abs(ex);
  if (absEx < 1.08) {
    const arch = Math.pow(Math.max(0, 1 - absEx * absEx * 0.86), 0.76);

    // Fine radiating upper eyelashes along the upper lid rim
    if (absEx < 0.94 && ey < lidTop && ey >= lidTop - 0.095 * arch) {
      const lashDist = lidTop - ey;
      const lashWave = Math.sin(ex * 38.0 + lashDist * 14.0 * Math.sign(ex || 1));
      if (lashWave > 0.42) {
        out.ch = ex < -0.15 ? '\\' : ex > 0.15 ? '/' : '^';
        out.tone = 'lash';
        return true;
      }
    }

    // Subtle delicate lower lash ticks along lower lid edge
    if (absEx < 0.86 && ey > lidBot && ey <= lidBot + 0.055 * arch) {
      const lowerLashWave = Math.sin(ex * 32.0);
      if (lowerLashWave > 0.62) {
        out.ch = ex < 0 ? '/' : '\\';
        out.tone = 'lash';
        return true;
      }
    }

    // Sculpted upper brow bone & concentric orbital socket halo (leaves crisp dark margin at top)
    if (ey < lidTop - 0.025) {
      const aboveDist = lidTop - 0.025 - ey;
      const domeSpan = 0.21 * arch;
      if (aboveDist < domeSpan) {
        const norm = aboveDist / Math.max(0.04, domeSpan);
        // Double contour ridge for richer brow/lid depth
        const primaryCrease = Math.exp(-Math.pow((norm - 0.32) * 5.2, 2)) * 0.65;
        const outerBrow = Math.exp(-Math.pow((norm - 0.78) * 5.0, 2)) * 0.44;
        const fill = (1 - norm) * 0.32;
        const lum = (fill + primaryCrease + outerBrow) * arch * (row % 2 === 0 ? 1 : 0.62);
        if (lum > 0.09) {
          out.ch = lum > 0.46 ? '-' : lum > 0.24 ? ':' : '.';
          out.tone = lum > 0.48 ? 'lash' : 'crease';
          return true;
        }
      }
    } else if (ey > lidBot + 0.025) {
      // Sculpted under-eye socket shadow & cheekbone curve
      const belowDist = ey - (lidBot + 0.025);
      const underSpan = 0.22 * arch;
      if (belowDist < underSpan) {
        const norm = belowDist / Math.max(0.04, underSpan);
        const fold = Math.exp(-Math.pow((norm - 0.42) * 5.0, 2)) * 0.45;
        const lum = ((1 - norm) * 0.28 + fold) * arch * (row % 2 === 0 ? 1 : 0.52);
        if (lum > 0.085) {
          out.ch = lum > 0.36 ? '-' : lum > 0.2 ? ':' : '.';
          out.tone = 'crease';
          return true;
        }
      }
    }

    // Outer crow's-feet / temple contour wisps extending horizontally from left & right eye tips
    if (absEx >= 0.96 && absEx < 1.14 && Math.abs(ey) < 0.24) {
      const tipNorm = (absEx - 0.96) / 0.18;
      const fork = Math.abs(Math.abs(ey) - tipNorm * 0.11);
      if (fork < 0.028 && row % 2 === 0) {
        out.ch = tipNorm < 0.5 ? '-' : '.';
        out.tone = 'crease';
        return true;
      }
    }
  }

  // 5. Ambient drifting crimson ash/ember motes in the dark void framing the eye
  if (rawY > -0.74 && rawY < 1.12) {
    const emberCount = state.stage === 4 ? AMBIENT_EMBERS.length : 6;
    for (let i = 0; i < emberCount; i++) {
      const em = AMBIENT_EMBERS[i];
      const cycle = ((state.time * em.speedY + em.phase) % 1.85 + 1.85) % 1.85;
      const emY = 1.08 - cycle;
      const emX = em.baseX + Math.sin(state.time * em.freq + em.phase) * em.driftX;
      // Keep embers outside the eyeball itself
      if (Math.abs(rawX - emX) < 0.024 && Math.abs(rawY - emY) < 0.032) {
        const twinkle = 0.5 + 0.5 * Math.sin(state.time * 4.5 + em.phase * 3.0);
        if (twinkle > 0.24) {
          out.ch = twinkle > 0.78 ? '*' : twinkle > 0.52 ? '+' : '.';
          out.tone = twinkle > 0.72 || state.stage === 4 ? 'ember' : 'crease';
          return true;
        }
      }
    }
  }

  // 6. Glitch Storm ambient scanline static bursts outside the eye
  if (state.glitchStrength > 0.16) {
    const noise = hash2(col * 0.42 + Math.floor(state.time * 30), row);
    if (noise > 1 - state.glitchStrength * 0.07) {
      out.ch = GLITCH_CHARS[Math.floor(noise * 97) % GLITCH_CHARS.length] ?? '-';
      out.tone = noise > 0.982 ? 'glitch-cyan' : 'shock-outer';
      return true;
    }
  }

  return false;
}

const SCRATCH_CELL: SampledEyeCell = { ch: ' ', tone: 'crease' };

export function sampleEyeCell(
  col: number,
  row: number,
  cols: number,
  rows: number,
  state: EyeSimulationState
): SampledEyeCell | null {
  if (!sampleEyeCellInto(col, row, cols, rows, state, null, SCRATCH_CELL)) {
    return null;
  }
  return { ch: SCRATCH_CELL.ch, tone: SCRATCH_CELL.tone };
}
