export interface VortexUniformState {
  readonly centerX: number;
  readonly centerY: number;
  readonly scale: number;
  readonly twist: number;
  readonly horizonRadius: number;
  readonly diskTilt: number;
  readonly warpPlunge: number;
  readonly nebulaBloom: number;
  readonly gravityRipples: number;
  readonly coronaEclipse: number;
  readonly rotRateBoost: number;
  readonly poppyExitOffset: number;
}

export interface CardRimIllumination {
  readonly rimXPercent: number;
  readonly rimYPercent: number;
  readonly rimAlpha: number;
}

export function clamp01(value: number): number {
  if (Number.isNaN(value) || value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * clamp01(t);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function mapRange01(progress: number, start: number, end: number): number {
  if (end <= start) return 0;
  return clamp01((progress - start) / (end - start));
}

function bellWindow(p: number, enterStart: number, peakStart: number, peakEnd: number, exitEnd: number): number {
  return smoothstep(enterStart, peakStart, p) * (1 - smoothstep(peakEnd, exitEnd, p));
}

export function computeVortexUniforms(
  rawProgress: number,
  pointerOffsetX = 0,
  pointerOffsetY = 0
): VortexUniformState {
  const p = clamp01(rawProgress);
  const px = Math.max(-1, Math.min(1, pointerOffsetX)) * 0.018;
  const py = Math.max(-1, Math.min(1, pointerOffsetY)) * 0.014;

  const earlyT = mapRange01(p, 0.0, 0.15);
  const earlySmooth = earlyT * (2 - earlyT);

  const act2Tilt = bellWindow(p, 0.03, 0.11, 0.22, 0.36);
  const act3Plunge = bellWindow(p, 0.18, 0.27, 0.46, 0.56);
  const act4Nebula = bellWindow(p, 0.48, 0.57, 0.71, 0.8);
  const act5Ripples = bellWindow(p, 0.72, 0.78, 0.87, 0.93);
  const act6Eclipse = smoothstep(0.88, 0.985, p);

  const orbitalAngle = p * Math.PI * 1.65;
  const subtleArcX = 0.5 + Math.sin(orbitalAngle) * 0.11 * (1 - act6Eclipse);
  const centerX = clamp01(subtleArcX + px);

  let y = lerp(0.56, 0.51, earlySmooth);
  y = lerp(y, 0.5, smoothstep(0.2, 0.5, p));
  y = lerp(y, 0.63, act6Eclipse);
  const centerY = clamp01(y + py);

  let scale = lerp(1.0, 1.32, earlySmooth);
  scale += act3Plunge * 0.46;
  scale = lerp(scale, 1.14, smoothstep(0.54, 0.75, p));
  scale = lerp(scale, 0.88, act6Eclipse);

  // Bounded spiral twist keeps the accretion flow steady during fast scroll
  const twist = 2.56 + 0.16 * Math.sin(p * Math.PI) - act6Eclipse * 0.14;
  const horizonRadius = lerp(0.175, 0.195, earlySmooth) * lerp(1.0, 0.86, act3Plunge) * lerp(1.0, 1.15, act6Eclipse);

  const heroExit = smoothstep(0.0, 0.14, p);
  const finaleRise = smoothstep(0.9, 0.995, p);
  const poppyExitOffset = finaleRise > 0.01 ? 1 - finaleRise * 0.92 : heroExit;

  const rotRateBoost = act3Plunge * 0.45 + act2Tilt * 0.2;

  return {
    centerX,
    centerY,
    scale,
    twist,
    horizonRadius,
    diskTilt: clamp01(act2Tilt * 0.86 + act3Plunge * 0.32),
    warpPlunge: clamp01(act3Plunge),
    nebulaBloom: clamp01(act4Nebula),
    gravityRipples: clamp01(act5Ripples),
    coronaEclipse: clamp01(act6Eclipse),
    rotRateBoost,
    poppyExitOffset: clamp01(poppyExitOffset),
  };
}

export function computeCardRimGlow(
  cardRect: { readonly left: number; readonly top: number; readonly width: number; readonly height: number },
  vortexPixelX: number,
  vortexPixelY: number,
  viewportWidth: number
): CardRimIllumination {
  const safeW = Math.max(1, cardRect.width);
  const safeH = Math.max(1, cardRect.height);
  const relX = ((vortexPixelX - cardRect.left) / safeW) * 100;
  const relY = ((vortexPixelY - cardRect.top) / safeH) * 100;

  const cardCenterX = cardRect.left + safeW * 0.5;
  const cardCenterY = cardRect.top + safeH * 0.5;
  const dist = Math.hypot(vortexPixelX - cardCenterX, vortexPixelY - cardCenterY);
  const maxReach = Math.max(420, viewportWidth * 0.65);
  const proximity = 1 - clamp01(dist / maxReach);

  return {
    rimXPercent: Math.max(-25, Math.min(125, relX)),
    rimYPercent: Math.max(-25, Math.min(125, relY)),
    rimAlpha: Number(lerp(0.28, 0.92, proximity).toFixed(3)),
  };
}
