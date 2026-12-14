export interface PoppySpriteSet {
  readonly silhouettes: readonly HTMLCanvasElement[];
  readonly lensBokeh: readonly HTMLCanvasElement[];
}

interface AtmosphericTone {
  readonly shadow: string;
  readonly mid: string;
  readonly backlitRim: string;
}

const TONES: readonly AtmosphericTone[] = [
  {
    shadow: 'rgb(44, 3, 10)',
    mid: 'rgb(138, 12, 28)',
    backlitRim: 'rgba(255, 134, 152, 0.34)',
  },
  {
    shadow: 'rgb(34, 2, 8)',
    mid: 'rgb(110, 9, 24)',
    backlitRim: 'rgba(232, 240, 255, 0.22)',
  },
  {
    shadow: 'rgb(54, 4, 13)',
    mid: 'rgb(172, 16, 36)',
    backlitRim: 'rgba(255, 162, 176, 0.36)',
  },
  {
    shadow: 'rgb(38, 3, 9)',
    mid: 'rgb(124, 11, 26)',
    backlitRim: 'rgba(255, 148, 164, 0.28)',
  },
];

function drawPetalPath(
  ctx: CanvasRenderingContext2D,
  angle: number,
  length: number,
  width: number
) {
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 0.95, -length * 0.34, -width * 0.86, -length * 0.95, -width * 0.16, -length);
  ctx.quadraticCurveTo(0, -length * 0.87, width * 0.16, -length);
  ctx.bezierCurveTo(width * 0.86, -length * 0.95, width * 0.95, -length * 0.34, 0, 0);
  ctx.closePath();
  ctx.restore();
}

function buildSilhouetteSprite(tone: AtmosphericTone, sideCup: boolean): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.filter = 'blur(1.1px)';
  ctx.translate(size * 0.5, size * 0.6);

  const grad = ctx.createRadialGradient(0, -4, 2, 0, -10, 22);
  grad.addColorStop(0, tone.shadow);
  grad.addColorStop(0.58, tone.mid);
  grad.addColorStop(1, 'rgba(136, 16, 30, 0.72)');

  const angles = sideCup ? [-0.52, -0.1, 0.3, 0.58] : [-1.06, -0.34, 0.36, 1.08];
  for (let i = 0; i < angles.length; i++) {
    drawPetalPath(ctx, angles[i], 19 + (i % 2) * 3, 11);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = tone.backlitRim;
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(14, 3, 6, 0.92)';
  ctx.beginPath();
  ctx.ellipse(0, -3, 5.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function buildLensBokehSprite(tone: AtmosphericTone, radius: number, blurPx: number): HTMLCanvasElement {
  const pad = Math.ceil(blurPx * 2.4 + 12);
  const size = Math.ceil((radius + pad) * 2);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.filter = `blur(${blurPx}px)`;
  ctx.translate(size * 0.5, size * 0.54);

  const grad = ctx.createRadialGradient(0, -radius * 0.16, radius * 0.08, 0, 0, radius);
  grad.addColorStop(0, tone.mid);
  grad.addColorStop(0.62, tone.shadow);
  grad.addColorStop(1, 'rgba(20, 3, 7, 0)');

  const angles = [-0.62, -0.08, 0.54];
  for (let i = 0; i < angles.length; i++) {
    drawPetalPath(ctx, angles[i], radius * (0.94 + (i % 2) * 0.1), radius * 0.56);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(12, 3, 6, 0.65)';
  ctx.beginPath();
  ctx.arc(0, -radius * 0.08, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

let cachedSpriteSet: PoppySpriteSet | null = null;

export function createPoppySprites(): PoppySpriteSet {
  if (cachedSpriteSet) return cachedSpriteSet;

  const silhouettes = [
    buildSilhouetteSprite(TONES[0], false),
    buildSilhouetteSprite(TONES[1], true),
    buildSilhouetteSprite(TONES[2], false),
    buildSilhouetteSprite(TONES[3], true),
  ];

  const lensBokeh = [
    buildLensBokehSprite(TONES[0], 34, 9),
    buildLensBokehSprite(TONES[2], 38, 12),
    buildLensBokehSprite(TONES[1], 32, 10),
    buildLensBokehSprite(TONES[3], 42, 14),
  ];

  cachedSpriteSet = { silhouettes, lensBokeh };
  return cachedSpriteSet;
}
