import { memo, useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { createMeadowEmbers, createMeadowGeometry, ridgeYAt } from '../../lib/poppyGeometry';
import { createPoppySprites, type PoppySpriteSet } from '../../lib/poppySprites';
import { computeVortexUniforms } from '../../lib/storyMath';
import type { StoryMotionRef } from '../../types/story';

interface PoppySeaCanvasProps {
  readonly motionRef: MutableRefObject<StoryMotionRef>;
}

function buildFeatheredHillPlate(
  img: HTMLImageElement,
  width: number,
  height: number
): HTMLCanvasElement {
  const plateH = Math.ceil(height * 0.42);
  const plateTop = height - plateH;
  const off = document.createElement('canvas');
  off.width = Math.max(1, width);
  off.height = Math.max(1, plateH);
  const octx = off.getContext('2d');
  if (!octx) return off;

  const baseGrad = octx.createLinearGradient(0, 0, 0, plateH);
  baseGrad.addColorStop(0, 'rgb(12, 3, 8)');
  baseGrad.addColorStop(0.42, 'rgb(5, 2, 6)');
  baseGrad.addColorStop(1, 'rgb(0, 0, 0)');
  octx.fillStyle = baseGrad;
  octx.fillRect(0, 0, width, plateH);

  if (img.complete && img.naturalWidth > 0) {
    const srcY = Math.floor(img.naturalHeight * 0.65);
    const srcH = img.naturalHeight - srcY;
    octx.globalAlpha = 0.86;
    octx.drawImage(img, 0, srcY, img.naturalWidth, srcH, -width * 0.03, 18, width * 1.06, plateH);
    octx.globalAlpha = 1;
  }

  const topShadow = octx.createLinearGradient(0, 0, 0, plateH * 0.56);
  topShadow.addColorStop(0, 'rgba(6, 7, 13, 0.82)');
  topShadow.addColorStop(0.55, 'rgba(9, 4, 9, 0.42)');
  topShadow.addColorStop(1, 'rgba(9, 4, 9, 0)');
  octx.fillStyle = topShadow;
  octx.fillRect(0, 0, width, plateH * 0.56);

  // Feather mask is rasterized at 1/4 resolution for 16x faster blur with identical softness
  const maskScale = 0.25;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = Math.max(1, Math.ceil(off.width * maskScale));
  maskCanvas.height = Math.max(1, Math.ceil(off.height * maskScale));
  const mctx = maskCanvas.getContext('2d');
  if (mctx) {
    mctx.scale(maskScale, maskScale);
    mctx.filter = 'blur(4.5px)';
    mctx.fillStyle = '#fff';
    mctx.beginPath();
    mctx.moveTo(-30, plateH + 30);
    for (let step = 0; step <= 64; step++) {
      const xn = step / 64;
      const organicRipple = Math.sin(xn * 29) * 3.5 + Math.cos(xn * 53) * 2.0;
      const localY = ridgeYAt(xn, width, height) - plateTop + 14 + organicRipple;
      mctx.lineTo(xn * width, localY);
    }
    mctx.lineTo(width + 30, plateH + 30);
    mctx.closePath();
    mctx.fill();

    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(maskCanvas, 0, 0, off.width, off.height);
    octx.globalCompositeOperation = 'source-over';
  }

  return off;
}

export const PoppySeaCanvas = memo(function PoppySeaCanvas({ motionRef }: PoppySeaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      motionRef.current.meadowReady = true;
      return;
    }
    const crimsonEmberFill = 'rgb(255, 26, 64)';

    let cancelled = false;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let sprites: PoppySpriteSet | null = null;
    let { wisps, silhouettes, bokeh } = createMeadowGeometry(width < 768);
    const embers = createMeadowEmbers(width, height);
    let featheredPlate: HTMLCanvasElement | null = null;
    let bottomAnchorGrad: CanvasGradient | null = null;
    let wrapHazeGrad: CanvasGradient | null = null;
    let wrapRadius = Math.max(240, height * 0.38);
    let texturesWarmedUp = false;
    let needsPostWarmupClear = false;
    let plateNeedsBuild = false;
    let imgSettled = false;

    const hillsideImg = new Image();
    hillsideImg.decoding = 'async';
    hillsideImg.src = '/assets/crimson-hillside.png';

    const markImgSettled = () => {
      if (cancelled || imgSettled) return;
      imgSettled = true;
      plateNeedsBuild = true;
    };

    if (typeof hillsideImg.decode === 'function') {
      hillsideImg.decode().then(markImgSettled, markImgSettled);
    } else {
      hillsideImg.onload = markImgSettled;
      hillsideImg.onerror = markImgSettled;
    }

    const rebuildGradients = () => {
      const grad = ctx.createLinearGradient(0, height * 0.89, 0, height);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.84)');
      bottomAnchorGrad = grad;

      wrapRadius = Math.max(240, height * 0.38);
      const haze = ctx.createRadialGradient(0, 0, wrapRadius * 0.08, 0, 0, wrapRadius);
      haze.addColorStop(0, 'rgba(234, 242, 255, 0.16)');
      haze.addColorStop(0.42, 'rgba(239, 29, 54, 0.11)');
      haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
      wrapHazeGrad = haze;
    };

    const resize = (force = false) => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (!force && isCoarse && Math.abs(nextW - width) <= 2 && Math.abs(nextH - height) < 140) {
        return;
      }
      const prevMobile = width < 768;
      const nextMobile = nextW < 768;
      // Soft meadow bokeh does not benefit from >1x backing resolution
      const dpr = Math.min(window.devicePixelRatio || 1, isCoarse || nextMobile ? 0.65 : 0.85);
      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildGradients();

      if (!force && prevMobile !== nextMobile) {
        const geom = createMeadowGeometry(nextMobile);
        wisps = geom.wisps;
        silhouettes = geom.silhouettes;
        bokeh = geom.bokeh;
      }
      if (imgSettled) {
        plateNeedsBuild = true;
      }
    };

    resize(true);
    const onResize = () => resize(false);
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let lastNow = performance.now();
    let lastDrawNow = 0;
    let windTime = 0;
    let smoothExit = Math.max(0, motionRef.current.introMeadowHide);
    let wasBlank = true;
    let bootFrameCount = 0;

    // Pre-upload full-resolution plate & sprite bitmaps to GPU while behind the opaque intro veil
    const warmupTextures = () => {
      if (!sprites || !featheredPlate) return;
      ctx.save();
      ctx.globalAlpha = 0.01;
      ctx.drawImage(featheredPlate, 0, height - featheredPlate.height);
      for (let i = 0; i < sprites.silhouettes.length; i++) {
        ctx.drawImage(sprites.silhouettes[i], i * 4, 0);
      }
      for (let i = 0; i < sprites.lensBokeh.length; i++) {
        ctx.drawImage(sprites.lensBokeh[i], i * 4, 0);
      }
      ctx.restore();
      texturesWarmedUp = true;
      needsPostWarmupClear = true;
      motionRef.current.meadowReady = true;
    };

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden) return;
      bootFrameCount += 1;

      if (!sprites) {
        if (bootFrameCount >= 2) {
          sprites = createPoppySprites();
        }
        return;
      }

      if (plateNeedsBuild) {
        plateNeedsBuild = false;
        featheredPlate = buildFeatheredHillPlate(hillsideImg, width, height);
        texturesWarmedUp = false;
        return;
      }

      if (!texturesWarmedUp && featheredPlate) {
        warmupTextures();
        return;
      }

      if (needsPostWarmupClear) {
        ctx.clearRect(0, 0, width, height);
        needsPostWarmupClear = false;
        wasBlank = true;
      }

      const state = motionRef.current;
      if (state.introVeilOpaque) return;

      // Steady ~28fps desktop / ~22fps mobile cap so meadow never competes with hardware scroll
      const minIntervalMs = isCoarse ? 46 : 36;
      if (now - lastDrawNow < minIntervalMs) {
        return;
      }

      const dt = Math.min(0.06, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      lastDrawNow = now;

      if (!state.reducedMotion) windTime += dt;

      const vortex = computeVortexUniforms(state.scrollProgress, state.pointerX, state.pointerY);
      const targetExit = Math.max(vortex.poppyExitOffset, state.introMeadowHide);
      smoothExit += (targetExit - smoothExit) * (1 - Math.exp(-dt * 6.5));

      const shouldDrawMeadow = smoothExit < 0.992 && featheredPlate !== null;
      // Truly halt the rAF loop once scrolled past the hero meadow; wake it only on scroll back
      if (!shouldDrawMeadow) {
        if (!wasBlank) {
          ctx.clearRect(0, 0, width, height);
          wasBlank = true;
        }
        if (targetExit >= 0.992 && state.introMeadowHide < 0.01) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        return;
      }

      wasBlank = false;
      ctx.clearRect(0, 0, width, height);

      if (shouldDrawMeadow && featheredPlate) {
        const slideDownPx = smoothExit * height * 0.52;
        const plateTop = height - featheredPlate.height + slideDownPx;
        const crestCenterY = ridgeYAt(0.5, width, height) + slideDownPx;

        ctx.drawImage(featheredPlate, 0, plateTop);

        // Batch grass wisps into two stroke paths (dark + backlit) instead of 360 individual strokes
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = 'rgba(12, 16, 18, 0.84)';
        ctx.beginPath();
        for (let i = 0; i < wisps.length; i++) {
          const g = wisps[i];
          if (g.backlit) continue;
          const gx = g.xNorm * width - state.pointerX * 5;
          const gy = ridgeYAt(g.xNorm, width, height) + g.yOffsetNorm * height + slideDownPx + 10;
          if (gy - g.height > height + 20) continue;
          const gust = Math.sin(g.xNorm * 8.2 - windTime * 1.9 + g.phase);
          const bend = g.lean + (state.reducedMotion ? 0.04 : gust * 0.24);
          const tipX = gx + Math.sin(bend) * g.height;
          const tipY = gy - Math.cos(bend) * g.height;
          ctx.moveTo(gx, gy + 4);
          ctx.quadraticCurveTo(gx + (tipX - gx) * 0.36, gy - g.height * 0.56, tipX, tipY);
        }
        ctx.stroke();

        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(54, 14, 24, 0.72)';
        ctx.beginPath();
        for (let i = 0; i < wisps.length; i++) {
          const g = wisps[i];
          if (!g.backlit) continue;
          const gx = g.xNorm * width - state.pointerX * 5;
          const gy = ridgeYAt(g.xNorm, width, height) + g.yOffsetNorm * height + slideDownPx + 10;
          if (gy - g.height > height + 20) continue;
          const gust = Math.sin(g.xNorm * 8.2 - windTime * 1.9 + g.phase);
          const bend = g.lean + (state.reducedMotion ? 0.04 : gust * 0.24);
          const tipX = gx + Math.sin(bend) * g.height;
          const tipY = gy - Math.cos(bend) * g.height;
          ctx.moveTo(gx, gy + 4);
          ctx.quadraticCurveTo(gx + (tipX - gx) * 0.36, gy - g.height * 0.56, tipX, tipY);
        }
        ctx.stroke();

        // Batch all silhouette stems into one path before drawing bud sprites
        ctx.strokeStyle = 'rgba(16, 18, 18, 0.78)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        for (let i = 0; i < silhouettes.length; i++) {
          const s = silhouettes[i];
          const baseX = s.xNorm * width - state.pointerX * 9;
          const baseY = ridgeYAt(s.xNorm, width, height) + s.yOffsetNorm * height + slideDownPx + 12;
          if (baseY - s.stemHeight * 2 > height + 60) continue;

          const gust =
            Math.sin(s.xNorm * 7.4 - windTime * 1.75 + s.phase) +
            0.38 * Math.sin(s.xNorm * 15.2 - windTime * 2.9 + s.phase * 1.4);
          const bend = (state.reducedMotion ? 0.04 : gust * 0.16 * s.stiffness) + 0.04;
          const tipX = baseX + Math.sin(bend) * s.stemHeight;
          const tipY = baseY - Math.cos(bend) * s.stemHeight;
          ctx.moveTo(baseX, baseY + 3);
          ctx.quadraticCurveTo(baseX + (tipX - baseX) * 0.36, baseY - s.stemHeight * 0.55, tipX, tipY);
        }
        ctx.stroke();

        for (let i = 0; i < silhouettes.length; i++) {
          const s = silhouettes[i];
          const baseX = s.xNorm * width - state.pointerX * 9;
          const baseY = ridgeYAt(s.xNorm, width, height) + s.yOffsetNorm * height + slideDownPx + 12;
          if (baseY - s.stemHeight * 2 > height + 60) continue;

          const gust =
            Math.sin(s.xNorm * 7.4 - windTime * 1.75 + s.phase) +
            0.38 * Math.sin(s.xNorm * 15.2 - windTime * 2.9 + s.phase * 1.4);
          const bend = (state.reducedMotion ? 0.04 : gust * 0.16 * s.stiffness) + 0.04;
          const tipX = baseX + Math.sin(bend) * s.stemHeight;
          const tipY = baseY - Math.cos(bend) * s.stemHeight;

          ctx.save();
          ctx.translate(tipX, tipY);
          ctx.rotate(bend * 0.5);
          ctx.globalAlpha = s.alpha;
          ctx.drawImage(
            sprites.silhouettes[s.spriteIdx],
            -s.size * 0.5,
            -s.size * 0.58,
            s.size,
            s.size
          );
          ctx.restore();
        }

        if (wrapHazeGrad) {
          ctx.save();
          const glowX = vortex.centerX * width;
          ctx.translate(glowX, crestCenterY + 6);
          ctx.scale(1.65, 0.42);
          ctx.fillStyle = wrapHazeGrad;
          ctx.beginPath();
          ctx.arc(0, 0, wrapRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        for (let i = 0; i < bokeh.length; i++) {
          const b = bokeh[i];
          const parallaxSlide = slideDownPx * 1.45;
          const spreadX = b.sideSign * smoothExit * width * 0.24;
          const baseX = b.xNorm * width + spreadX - state.pointerX * 22;
          const baseY = ridgeYAt(b.xNorm, width, height) + b.yOffsetNorm * height + parallaxSlide + 16;
          if (baseY - b.stemHeight - b.size > height + 80) continue;

          const gust = Math.sin(b.xNorm * 6.2 - windTime * 1.55 + b.phase);
          const bend = (state.reducedMotion ? 0.03 : gust * 0.14) + 0.04;
          const tipX = baseX + Math.sin(bend) * b.stemHeight;
          const tipY = baseY - Math.cos(bend) * b.stemHeight;

          ctx.save();
          ctx.translate(tipX, tipY);
          ctx.rotate(bend * 0.45);
          ctx.globalAlpha = b.alpha;
          ctx.drawImage(
            sprites.lensBokeh[b.spriteIdx],
            -b.size * 0.5,
            -b.size * 0.54,
            b.size,
            b.size
          );
          ctx.restore();
        }

        if (bottomAnchorGrad) {
          ctx.fillStyle = bottomAnchorGrad;
          ctx.fillRect(0, height * 0.89, width, height * 0.11);
        }
      }

      const targetX = vortex.centerX * width;
      const targetY = (1 - vortex.centerY) * height;

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        if (!state.reducedMotion) {
          if (smoothExit > 0.15) {
            const dx = targetX - e.x;
            const dy = targetY - e.y;
            const dist = Math.max(55, Math.hypot(dx, dy));
            const swirl = (1.5 + vortex.warpPlunge * 2.2) * (240 / (dist + 120));
            e.x += -(dy / dist) * swirl + (dx / dist) * 0.82 + e.vx * 0.25;
            e.y += (dx / dist) * swirl + (dy / dist) * 0.82 + e.vy * 0.2;
            if (dist < 58 || e.x < -50 || e.x > width + 50 || e.y < -50 || e.y > height + 50) {
              const a = (i * 2.39996 + windTime) % (Math.PI * 2);
              const rad = Math.max(width, height) * (0.4 + (i % 5) * 0.08);
              e.x = targetX + Math.cos(a) * rad;
              e.y = targetY + Math.sin(a) * rad;
            }
          } else {
            e.x += e.vx + Math.sin(windTime * 1.4 + i) * 0.32;
            e.y += e.vy;
            if (e.y < height * 0.14 || e.x > width + 20) {
              e.x = ((i * 137 + Math.floor(windTime * 18)) % 100) * 0.01 * width;
              e.y = height * (0.76 + (i % 20) * 0.01);
            }
          }
          e.spin += e.spinSpeed;
        }

        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.spin);
        ctx.globalAlpha = e.alpha;
        ctx.fillStyle = e.isCrimson ? crimsonEmberFill : 'rgb(233, 241, 252)';
        ctx.beginPath();
        if (e.isCrimson) {
          ctx.ellipse(0, 0, e.size * 1.35, e.size * 0.68, 0.3, 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0, e.size * 0.52, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    };

    const wakeLoopIfNeeded = () => {
      if (cancelled || document.hidden || rafId !== 0) return;
      const st = motionRef.current;
      if (st.scrollProgress < 0.16 || st.introMeadowHide > 0.01) {
        lastNow = performance.now();
        lastDrawNow = 0;
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('scroll', wakeLoopIfNeeded, { passive: true });
    document.addEventListener('visibilitychange', wakeLoopIfNeeded);

    rafId = window.requestAnimationFrame(render);
    return () => {
      cancelled = true;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', wakeLoopIfNeeded);
      document.removeEventListener('visibilitychange', wakeLoopIfNeeded);
    };
  }, [motionRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
      style={{ zIndex: 1 }}
    />
  );
});
