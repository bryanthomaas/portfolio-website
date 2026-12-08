export interface GrassWisp {
  readonly xNorm: number;
  readonly yOffsetNorm: number;
  readonly height: number;
  readonly thickness: number;
  readonly phase: number;
  readonly lean: number;
  readonly backlit: boolean;
}

export interface SilhouetteBloom {
  readonly xNorm: number;
  readonly yOffsetNorm: number;
  readonly stemHeight: number;
  readonly size: number;
  readonly phase: number;
  readonly stiffness: number;
  readonly spriteIdx: number;
  readonly alpha: number;
}

export interface BokehBloom {
  readonly xNorm: number;
  readonly yOffsetNorm: number;
  readonly stemHeight: number;
  readonly size: number;
  readonly phase: number;
  readonly spriteIdx: number;
  readonly sideSign: -1 | 1;
  readonly alpha: number;
}

export interface MeadowEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  spinSpeed: number;
  isCrimson: boolean;
  alpha: number;
}

export function ridgeYAt(xNorm: number, width: number, height: number): number {
  const arch =
    Math.sin(xNorm * Math.PI) * 0.036 +
    Math.sin(xNorm * Math.PI * 2.4 + 0.5) * 0.011 +
    Math.cos(xNorm * Math.PI * 4.8) * 0.004;
  const mobileShift = width < 768 ? 0.025 : 0;
  return height * (0.8 - arch + mobileShift);
}

export function createMeadowGeometry(isMobile: boolean) {
  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const wispCount = isMobile ? 190 : 360;
  const wisps: GrassWisp[] = Array.from({ length: wispCount }, () => {
    const nearCrest = rand() < 0.62;
    return {
      xNorm: rand(),
      yOffsetNorm: nearCrest ? -0.008 + rand() * 0.055 : 0.04 + rand() * 0.16,
      height: nearCrest ? 14 + rand() * 24 : 20 + rand() * 34,
      thickness: nearCrest ? 0.85 + rand() * 0.65 : 1.1 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      lean: (rand() - 0.44) * 0.42,
      backlit: nearCrest && rand() < 0.48,
    };
  });

  const silhouetteCount = isMobile ? 54 : 96;
  const silhouettes: SilhouetteBloom[] = Array.from({ length: silhouetteCount }, () => {
    const yOffsetNorm = 0.004 + rand() * 0.12;
    const depthScale = 0.65 + (yOffsetNorm / 0.12) * 0.75;
    return {
      xNorm: rand(),
      yOffsetNorm,
      stemHeight: (12 + rand() * 18) * depthScale,
      size: (13 + rand() * 11) * depthScale,
      phase: rand() * Math.PI * 2,
      stiffness: 0.72 + rand() * 0.5,
      spriteIdx: Math.floor(rand() * 4),
      alpha: 0.46 + (yOffsetNorm / 0.12) * 0.34,
    };
  });
  silhouettes.sort((a, b) => a.yOffsetNorm - b.yOffsetNorm);

  const bokehCount = isMobile ? 14 : 26;
  const bokeh: BokehBloom[] = Array.from({ length: bokehCount }, (_, idx) => {
    const cornerBiased = idx < Math.floor(bokehCount * 0.72);
    const leftSide = rand() < 0.5;
    const xNorm = cornerBiased
      ? leftSide
        ? -0.02 + rand() * 0.3
        : 0.72 + rand() * 0.3
      : 0.12 + rand() * 0.76;

    return {
      xNorm,
      yOffsetNorm: cornerBiased ? 0.085 + rand() * 0.13 : 0.13 + rand() * 0.11,
      stemHeight: cornerBiased ? 42 + rand() * 58 : 26 + rand() * 34,
      size: cornerBiased ? 76 + rand() * 68 : 54 + rand() * 42,
      phase: rand() * Math.PI * 2,
      spriteIdx: Math.floor(rand() * 4),
      sideSign: xNorm < 0.5 ? -1 : 1,
      alpha: cornerBiased ? 0.56 + rand() * 0.24 : 0.42 + rand() * 0.22,
    };
  });
  bokeh.sort((a, b) => a.size - b.size);

  return { wisps, silhouettes, bokeh };
}

export function createMeadowEmbers(width: number, height: number): MeadowEmber[] {
  const count = width < 768 ? 26 : 48;
  return Array.from({ length: count }, (_, idx) => ({
    x: ((idx * 97) % 100) * 0.01 * width,
    y: height * (0.26 + ((idx * 53) % 68) * 0.01),
    vx: 0.22 + (idx % 5) * 0.12,
    vy: -0.26 - (idx % 6) * 0.11,
    size: 1.7 + (idx % 4) * 0.95,
    spin: idx * 0.7,
    spinSpeed: 0.018 + (idx % 5) * 0.009,
    isCrimson: idx % 3 !== 2,
    alpha: 0.32 + (idx % 5) * 0.09,
  }));
}
