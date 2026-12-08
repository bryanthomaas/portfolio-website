import React, { useCallback, useEffect, useRef } from 'react';

interface DecodedCell {
  x: number;
  y: number;
  ch: string;
  color: string;
}

interface SparkleParticle {
  x: number;
  y: number;
  char: string;
  color: string;
  speed: number;
  drift: number;
  alpha: number;
}

const DEFAULT_COLS = 76;
const DEFAULT_ROWS = 68;

const BLOOM_DURATION = 6200;
const REST_DURATION = 7000;
const FADE_DURATION = 1000;
const CYCLE_DURATION = BLOOM_DURATION + REST_DURATION + FADE_DURATION;

const SPARKLE_COLORS = [
  'rgb(244, 63, 78)',
  'rgb(255, 112, 124)',
  'rgb(230, 238, 248)',
  'rgb(255, 255, 255)',
];

export const EasterEggFlowers: React.FC = React.memo(() => {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const offscreenCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const animFrameIdRef = useRef<number | null>(null);
  const prepFrameIdRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const particlesRef = useRef<SparkleParticle[]>([]);
  const hasTriggeredRef = useRef<boolean>(false);
  const isPreppingRef = useRef<boolean>(false);
  const isLoopRunningRef = useRef<boolean>(false);
  const isVisibleRef = useRef<boolean>(false);
  const isUnmountedRef = useRef<boolean>(false);

  const totalFramesRef = useRef<number>(31);
  const dimsRef = useRef({ cols: DEFAULT_COLS, rows: DEFAULT_ROWS });
  const sizeRef = useRef({ w: 460, h: 440, dpr: 1 });

  const renderSingleFrameToCanvas = useCallback(
    (cells: DecodedCell[], w: number, h: number, dpr: number) => {
      const { cols, rows } = dimsRef.current;
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      const cellW = w / cols;
      const cellH = h / rows;
      const fontSize = Math.floor(cellH * 1.15);

      const oc = document.createElement('canvas');
      oc.width = targetW;
      oc.height = targetH;
      const octx = oc.getContext('2d');
      if (!octx) return oc;

      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
      octx.textBaseline = 'top';

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        octx.fillStyle = c.color;
        octx.fillText(c.ch, c.x * cellW, c.y * cellH);
      }

      return oc;
    },
    []
  );

  const startAsyncPreRendering = useCallback(
    (frames: DecodedCell[][], w: number, h: number, dpr: number, onFrameReady?: () => void) => {
      if (isPreppingRef.current) return;
      isPreppingRef.current = true;

      let currentIdx = 0;
      const totalFrames = frames.length;

      const prepStep = () => {
        if (currentIdx >= totalFrames) {
          isPreppingRef.current = false;
          return;
        }

        const count = Math.min(2, totalFrames - currentIdx);
        for (let k = 0; k < count; k++) {
          const frameIdx = currentIdx + k;
          offscreenCanvasesRef.current[frameIdx] = renderSingleFrameToCanvas(
            frames[frameIdx],
            w,
            h,
            dpr
          );
        }

        currentIdx += count;
        if (onFrameReady) onFrameReady();

        if (currentIdx < totalFrames) {
          prepFrameIdRef.current = requestAnimationFrame(prepStep);
        } else {
          isPreppingRef.current = false;
        }
      };

      prepStep();
    },
    [renderSingleFrameToCanvas]
  );

  const stopAnimationLoop = useCallback(() => {
    if (animFrameIdRef.current !== null) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    isLoopRunningRef.current = false;
  }, []);

  const startAnimationLoop = useCallback(() => {
    if (isLoopRunningRef.current || !isVisibleRef.current || document.hidden) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    isLoopRunningRef.current = true;
    startTimeRef.current = null;

    const render = (now: number) => {
      if (!isLoopRunningRef.current || !isVisibleRef.current || document.hidden) {
        isLoopRunningRef.current = false;
        animFrameIdRef.current = null;
        return;
      }

      if (!startTimeRef.current) startTimeRef.current = now;
      const totalElapsed = (now - startTimeRef.current) % CYCLE_DURATION;
      const { w, h, dpr } = sizeRef.current;
      const { cols, rows } = dimsRef.current;
      const cellW = w / cols;
      const cellH = h / rows;
      const canvases = offscreenCanvasesRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (canvases.length > 0) {
        const total = totalFramesRef.current || canvases.length;
        const maxIdx = Math.max(0, total - 1);

        if (totalElapsed < BLOOM_DURATION) {
          const progress = totalElapsed / BLOOM_DURATION;
          const eased =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2;

          const floatIdx = eased * maxIdx;
          const idxA = Math.floor(floatIdx);
          const idxB = Math.min(maxIdx, idxA + 1);
          const blend = floatIdx - idxA;

          const readyA = canvases[idxA] || canvases[canvases.length - 1];
          if (readyA) {
            ctx.globalAlpha = 1;
            ctx.drawImage(readyA, 0, 0, w, h);
          }

          if (blend > 0.005 && idxA !== idxB && canvases[idxB]) {
            ctx.globalAlpha = blend;
            ctx.drawImage(canvases[idxB], 0, 0, w, h);
          }
          ctx.globalAlpha = 1;
        } else if (totalElapsed < BLOOM_DURATION + REST_DURATION) {
          const finalFrame = canvases[maxIdx] || canvases[canvases.length - 1];
          if (finalFrame) {
            ctx.globalAlpha = 1;
            ctx.drawImage(finalFrame, 0, 0, w, h);
          }
        } else {
          const fadeElapsed = totalElapsed - (BLOOM_DURATION + REST_DURATION);
          const fadeAlpha = Math.max(0, 1 - Math.min(1, fadeElapsed / FADE_DURATION));
          const finalFrame = canvases[maxIdx] || canvases[canvases.length - 1];
          if (finalFrame) {
            ctx.globalAlpha = fadeAlpha;
            ctx.drawImage(finalFrame, 0, 0, w, h);
          }
          ctx.globalAlpha = 1;
        }

        if (totalElapsed > 1200) {
          const sparkles = particlesRef.current;
          const elapsedSec = now * 0.001;
          const fadeMultiplier =
            totalElapsed > BLOOM_DURATION + REST_DURATION
              ? Math.max(0, 1 - (totalElapsed - (BLOOM_DURATION + REST_DURATION)) / FADE_DURATION)
              : 1;

          ctx.font = '600 12px "JetBrains Mono", Consolas, monospace';
          ctx.textBaseline = 'middle';

          for (let i = 0; i < sparkles.length; i++) {
            const p = sparkles[i];
            ctx.fillStyle = p.color;
            ctx.globalAlpha =
              p.alpha * (0.6 + 0.4 * Math.sin(elapsedSec * 3 + p.x)) * fadeMultiplier;
            ctx.fillText(p.char, p.x * cellW, p.y * cellH);
            p.y -= p.speed * 0.12;
            p.x += p.drift * 0.08;
            if (p.y < 2) p.y = rows - 4;
            if (p.x < 2) p.x = cols - 3;
            if (p.x > cols - 3) p.x = 2;
          }
          ctx.globalAlpha = 1;
        }
      }

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    animFrameIdRef.current = requestAnimationFrame(render);
  }, []);

  const updateCanvasDimensions = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;

    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = rect.width || 460;
    const h = rect.height || 440;

    sizeRef.current = { w, h, dpr };
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }, []);

  const loadAndPrepare = useCallback(() => {
    updateCanvasDimensions();

    import('../data/flowerData').then(({ FLOWER_DATA }) => {
      if (isUnmountedRef.current) return;
      dimsRef.current = { cols: FLOWER_DATA.cols, rows: FLOWER_DATA.rows };
      totalFramesRef.current = FLOWER_DATA.frames.length;

      const frames = FLOWER_DATA.frames.map((b64) => {
        const binary = atob(b64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const view = new DataView(bytes.buffer);
        const cells: DecodedCell[] = [];
        for (let i = 0; i < len; i += 5) {
          cells.push({
            x: view.getUint8(i),
            y: view.getUint8(i + 1),
            ch: FLOWER_DATA.chars[view.getUint8(i + 2)] || '*',
            color: FLOWER_DATA.palette[view.getUint16(i + 3, true)] || 'rgb(246, 249, 253)',
          });
        }
        return cells;
      });

      particlesRef.current = Array.from({ length: 22 }, () => ({
        x: Math.random() * FLOWER_DATA.cols,
        y: 4 + Math.random() * (FLOWER_DATA.rows - 10),
        char: ['*', '·', '°', '+', '✧', '•'][Math.floor(Math.random() * 6)],
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        speed: 0.15 + Math.random() * 0.35,
        drift: (Math.random() - 0.5) * 0.3,
        alpha: 0.35 + Math.random() * 0.65,
      }));

      startAsyncPreRendering(
        frames,
        sizeRef.current.w,
        sizeRef.current.h,
        sizeRef.current.dpr,
        () => {
          if (
            isVisibleRef.current &&
            !document.hidden &&
            !isLoopRunningRef.current &&
            offscreenCanvasesRef.current[0]
          ) {
            startAnimationLoop();
          }
        }
      );
    });
  }, [updateCanvasDimensions, startAsyncPreRendering, startAnimationLoop]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    isUnmountedRef.current = false;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimationLoop();
      } else if (isVisibleRef.current && offscreenCanvasesRef.current.length > 0) {
        startAnimationLoop();
      }
    };

    // Preload & pre-render frames quietly before reaching the bottom
    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasTriggeredRef.current) {
          hasTriggeredRef.current = true;
          updateCanvasDimensions();
          if (offscreenCanvasesRef.current.length === 0 && !isPreppingRef.current) {
            loadAndPrepare();
          }
        }
      },
      { threshold: 0.01, rootMargin: '500px 0px' }
    );

    // Only start blooming from frame 0 when the card is actually in front of the user
    const playObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          isVisibleRef.current = true;
          startTimeRef.current = null;
          if (!hasTriggeredRef.current) {
            hasTriggeredRef.current = true;
            updateCanvasDimensions();
            if (offscreenCanvasesRef.current.length === 0 && !isPreppingRef.current) {
              loadAndPrepare();
            }
          } else if (offscreenCanvasesRef.current.length > 0) {
            startAnimationLoop();
          }
        } else {
          isVisibleRef.current = false;
          stopAnimationLoop();
          startTimeRef.current = null;
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          if (canvas && ctx) {
            const { w, h, dpr } = sizeRef.current;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
          }
        }
      },
      { threshold: 0.55, rootMargin: '0px' }
    );

    preloadObserver.observe(el);
    playObserver.observe(el);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isUnmountedRef.current = true;
      isVisibleRef.current = false;
      preloadObserver.disconnect();
      playObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopAnimationLoop();
      if (prepFrameIdRef.current !== null) cancelAnimationFrame(prepFrameIdRef.current);
    };
  }, [updateCanvasDimensions, loadAndPrepare, startAnimationLoop, stopAnimationLoop]);

  return (
    <section
      id="easter-egg"
      ref={containerRef}
      aria-label="Thank you reward"
      className="relative z-10 mx-auto w-full max-w-[760px] px-5 pt-10 pb-20 sm:px-10"
    >
      <div className="glass-panel p-6 text-center sm:p-9">
        <h3 className="font-editorial text-[34px] leading-tight sm:text-[42px]">
          Thank you for scrolling till the end
        </h3>
        <p className="mt-1.5 text-[14.5px]" style={{ color: 'var(--text-secondary)' }}>
          Here is a little reward for you:
        </p>

        <div className="easter-egg-canvas-frame glass-well mt-6">
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>
    </section>
  );
});

EasterEggFlowers.displayName = 'EasterEggFlowers';
export default EasterEggFlowers;
