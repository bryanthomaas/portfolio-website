import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { MousePointerClick, Zap } from 'lucide-react';
import {
  EYE_STAGES,
  createEyeFrameCache,
  createEyeState,
  prepareEyeFrame,
  sampleEyeCellInto,
  stepEyeState,
  triggerStageChange,
  type EyeStageIndex,
  type EyeTone,
  type SampledEyeCell,
} from '../../lib/crimsonEyeEngine';

const TONE_ORDER: readonly EyeTone[] = [
  'crease',
  'lash',
  'rim',
  'sclera-dim',
  'sclera-mid',
  'sclera-bright',
  'sclera-crimson',
  'iris-deep',
  'iris-mid',
  'iris-bright',
  'iris-hot',
  'tear-trail',
  'tear-bright',
  'ember',
  'shock-outer',
  'shock-core',
  'glitch-cyan',
  'specular',
];

// High-chroma OLED-tuned sRGB crimson palette (fast zero-copy canvas surface)
const TONE_COLORS: Record<EyeTone, string> = {
  crease: '#6b1622',
  lash: '#961e2f',
  rim: '#8c1b29',
  'sclera-dim': '#ab4543',
  'sclera-mid': '#e6b8a8',
  'sclera-bright': '#fff5ee',
  'sclera-crimson': '#ff5454',
  'iris-deep': '#8a0416',
  'iris-mid': '#eb0924',
  'iris-bright': '#ff1436',
  'iris-hot': '#ff9d66',
  'tear-trail': '#c90622',
  'tear-bright': '#ff1c3d',
  ember: '#ff3b56',
  'shock-outer': '#b80620',
  'shock-core': '#ff2947',
  'glitch-cyan': '#7de8ff',
  specular: '#fffaf4',
};

interface TextRun {
  text: string;
  x: number;
  y: number;
}

interface TonePool {
  items: TextRun[];
  count: number;
}

function createTonePools(): Record<EyeTone, TonePool> {
  return {
    crease: { items: [], count: 0 },
    lash: { items: [], count: 0 },
    rim: { items: [], count: 0 },
    'sclera-dim': { items: [], count: 0 },
    'sclera-mid': { items: [], count: 0 },
    'sclera-bright': { items: [], count: 0 },
    'sclera-crimson': { items: [], count: 0 },
    'iris-deep': { items: [], count: 0 },
    'iris-mid': { items: [], count: 0 },
    'iris-bright': { items: [], count: 0 },
    'iris-hot': { items: [], count: 0 },
    'tear-trail': { items: [], count: 0 },
    'tear-bright': { items: [], count: 0 },
    ember: { items: [], count: 0 },
    'shock-outer': { items: [], count: 0 },
    'shock-core': { items: [], count: 0 },
    'glitch-cyan': { items: [], count: 0 },
    specular: { items: [], count: 0 },
  };
}

function pushPoolRun(pool: TonePool, text: string, x: number, y: number): TextRun {
  const idx = pool.count;
  pool.count = idx + 1;
  let item = pool.items[idx];
  if (!item) {
    item = { text, x, y };
    pool.items[idx] = item;
  } else {
    item.text = text;
    item.x = x;
    item.y = y;
  }
  return item;
}

export const CrimsonEyeFooterStage = memo(function CrimsonEyeFooterStage() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const stateRef = useRef(createEyeState(false));
  const isVisibleRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const touchDownRef = useRef<{ x: number; y: number; time: number; holding: boolean } | null>(null);

  const [activeStage, setActiveStage] = useState<EyeStageIndex>(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [glitchActive, setGlitchActive] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const drawFrameNowRef = useRef<(() => void) | null>(null);

  const applyStageChange = useCallback((explicitStage?: EyeStageIndex) => {
    setHasInteracted(true);
    const res = triggerStageChange(stateRef.current, performance.now(), explicitStage);
    setActiveStage(res.stage);
    if (res.glitchTriggered) {
      setGlitchActive(true);
    }
    // Paint frame 0 immediately so the transformation kick & screen shake have zero input latency
    drawFrameNowRef.current?.();
  }, []);

  useEffect(() => {
    const coarseMq = window.matchMedia('(pointer: coarse)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPrefs = () => {
      setIsTouchDevice(coarseMq.matches);
      stateRef.current.reducedMotion = reducedMq.matches;
      if (reducedMq.matches) drawFrameNowRef.current?.();
    };
    syncPrefs();
    coarseMq.addEventListener('change', syncPrefs);
    reducedMq.addEventListener('change', syncPrefs);

    const box = boxRef.current;
    const wrap = canvasWrapRef.current;
    const canvas = canvasRef.current;
    if (!box || !wrap || !canvas) {
      return () => {
        coarseMq.removeEventListener('change', syncPrefs);
        reducedMq.removeEventListener('change', syncPrefs);
      };
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      return () => {
        coarseMq.removeEventListener('change', syncPrefs);
        reducedMq.removeEventListener('change', syncPrefs);
      };
    }

    const footerEl = box.closest('footer');
    const pools = createTonePools();
    const glitchShadowRuns: TextRun[] = [];
    const scratchCell: SampledEyeCell = { ch: ' ', tone: 'crease' };

    let cssW = 780;
    let cssH = 465;
    let cols = 96;
    let rows = 46;
    let charW = 8;
    let cellH = 10;
    let offsetX = 0;
    let fontSpec = '600 13px "JetBrains Mono", Consolas, monospace';
    let cachedRect = wrap.getBoundingClientRect();
    let hadShakeTransform = false;
    const frameCache = createEyeFrameCache(cols);

    const refreshRect = () => {
      cachedRect = wrap.getBoundingClientRect();
    };

    const resize = () => {
      refreshRect();
      cssW = Math.max(260, Math.round(cachedRect.width || 780));
      cssH = Math.max(220, Math.round(cachedRect.height || 465));
      const isCompact = cssW < 480 || coarseMq.matches;

      // Integer DPR=1 + integer font size hits DirectWrite's fast pixel-aligned glyph atlas
      canvas.width = cssW;
      canvas.height = cssH;

      const targetCols = isCompact ? 70 : 96;
      rows = isCompact ? 36 : 46;
      cellH = cssH / rows;
      const fontSize = Math.max(7, Math.round((cssW / targetCols) / 0.6));
      fontSpec = `600 ${fontSize}px "JetBrains Mono", Consolas, monospace`;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = fontSpec;
      const measured = ctx.measureText('MMMMMMMMMM').width / 10;
      charW = measured > 1 ? measured : cssW / targetCols;
      cols = Math.max(44, Math.floor(cssW / charW));
      offsetX = (cssW - cols * charW) * 0.5;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (isVisibleRef.current) drawFrame();
    });
    ro.observe(wrap);

    const drawFrame = () => {
      const st = stateRef.current;
      prepareEyeFrame(frameCache, cols, st);

      // Shake the WHOLE bordered OLED box + synchronized footer screen tremor + crimson impact glow
      const activeShake = Math.max(st.shakeStrength, st.glitchStrength * 0.9);
      if (activeShake > 0.02) {
        const punchScale = 1 + Math.min(0.035, activeShake * 0.025);
        box.style.transform = `translate3d(${st.shakeX.toFixed(1)}px, ${st.shakeY.toFixed(1)}px, 0) rotate(${st.shakeRot.toFixed(2)}deg) scale(${punchScale.toFixed(4)})`;
        box.style.borderColor = 'var(--crimson-400)';
        box.style.boxShadow = `0 0 ${Math.round(36 * Math.min(1.4, activeShake))}px rgba(255, 20, 54, ${Math.min(0.85, activeShake * 0.65).toFixed(2)}), 0 18px 40px rgba(0, 0, 0, 0.78)`;
        if (footerEl) {
          footerEl.style.transform = `translate3d(${(st.shakeX * 0.35).toFixed(1)}px, ${(st.shakeY * 0.35).toFixed(1)}px, 0)`;
        }
        hadShakeTransform = true;
      } else if (hadShakeTransform) {
        box.style.transform = '';
        box.style.borderColor = '';
        box.style.boxShadow = '';
        if (footerEl) footerEl.style.transform = '';
        hadShakeTransform = false;
      }

      for (let i = 0; i < TONE_ORDER.length; i++) {
        pools[TONE_ORDER[i]].count = 0;
      }
      glitchShadowRuns.length = 0;

      const splitActive = st.glitchStrength > 0.04 || st.shakeStrength > 0.42;
      const splitOffsetPx = splitActive
        ? Math.round(Math.max(st.glitchStrength * 6, st.shakeStrength * 4) + 1)
        : 0;

      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * cellH;
        let runTone: EyeTone | null = null;
        let runStartCol = 0;
        let runText = '';

        const flushRun = () => {
          if (runTone !== null && runText.length > 0) {
            const x = offsetX + runStartCol * charW;
            const span = pushPoolRun(pools[runTone], runText, x, y);
            if (
              splitActive &&
              (runTone === 'iris-bright' || runTone === 'iris-hot' || runTone === 'sclera-bright')
            ) {
              glitchShadowRuns.push(span);
            }
          }
          runTone = null;
          runText = '';
        };

        for (let c = 0; c < cols; c++) {
          if (!sampleEyeCellInto(c, r, cols, rows, st, frameCache, scratchCell)) {
            if (runTone !== null) flushRun();
            continue;
          }
          if (scratchCell.tone === runTone) {
            runText += scratchCell.ch;
          } else {
            if (runTone !== null) flushRun();
            runTone = scratchCell.tone;
            runStartCol = c;
            runText = scratchCell.ch;
          }
        }
        if (runTone !== null) flushRun();
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.font = fontSpec;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      if (splitActive && glitchShadowRuns.length > 0) {
        ctx.fillStyle = 'rgba(125, 232, 255, 0.52)';
        for (let i = 0; i < glitchShadowRuns.length; i++) {
          const g = glitchShadowRuns[i];
          ctx.fillText(g.text, g.x - splitOffsetPx, g.y);
        }
        ctx.fillStyle = 'rgba(255, 20, 54, 0.72)';
        for (let i = 0; i < glitchShadowRuns.length; i++) {
          const g = glitchShadowRuns[i];
          ctx.fillText(g.text, g.x + splitOffsetPx, g.y);
        }
      }

      for (let t = 0; t < TONE_ORDER.length; t++) {
        const tone = TONE_ORDER[t];
        const pool = pools[tone];
        if (pool.count === 0) continue;
        ctx.fillStyle = TONE_COLORS[tone];
        for (let i = 0; i < pool.count; i++) {
          const item = pool.items[i];
          ctx.fillText(item.text, item.x, item.y);
        }
      }
    };

    drawFrameNowRef.current = drawFrame;

    let rafId = 0;
    let lastNow = performance.now();
    let lastDrawNow = 0;
    let prevGlitchFlag = false;

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (!isVisibleRef.current || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(tick);

      if (stateRef.current.reducedMotion) return;

      // Boost temporarily to 60fps during dramatic screen shake so vibration feels crisp, 30fps idle
      const isShaking = stateRef.current.shakeStrength > 0.04;
      const minIntervalMs = isShaking ? 16 : coarseMq.matches ? 40 : 33;
      if (now - lastDrawNow < minIntervalMs) return;

      const dtSec = Math.min(0.06, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      lastDrawNow = now;

      stepEyeState(stateRef.current, dtSec);
      const isGlitchingNow = stateRef.current.glitchStrength > 0.04;
      if (isGlitchingNow !== prevGlitchFlag) {
        prevGlitchFlag = isGlitchingNow;
        setGlitchActive(isGlitchingNow);
      }

      drawFrame();
    };

    const startLoop = () => {
      if (rafId !== 0 || !isVisibleRef.current || document.hidden) return;
      refreshRect();
      lastNow = performance.now();
      lastDrawNow = 0;
      drawFrame();
      if (!stateRef.current.reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateGazeFromClient = (clientX: number, clientY: number, allowProximity: boolean) => {
      if (cachedRect.width <= 0 || cachedRect.height <= 0) return;
      const nx = ((clientX - cachedRect.left) / cachedRect.width - 0.5) * 2;
      const ny = ((clientY - cachedRect.top) / cachedRect.height - 0.41) * 2;
      const dist = Math.hypot(nx * 0.72, ny * 0.92);
      stateRef.current.pointerActive = true;
      stateRef.current.targetGazeX = Math.max(-1, Math.min(1, nx));
      stateRef.current.targetGazeY = Math.max(-1, Math.min(1, ny));
      // Circle when cursor is away, sharp vertical slit line when cursor is around/over the eye
      stateRef.current.hoveringEye = allowProximity && dist < 0.92;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!isVisibleRef.current || e.pointerType === 'touch') return;
      updateGazeFromClient(e.clientX, e.clientY, true);
    };

    let scrollRectTimer: number | null = null;
    const onScrollRefreshRect = () => {
      if (scrollRectTimer !== null) return;
      scrollRectTimer = window.setTimeout(() => {
        scrollRectTimer = null;
        if (isVisibleRef.current) refreshRect();
      }, 120);
    };

    const onWindowPointerLeave = () => {
      stateRef.current.pointerActive = false;
      stateRef.current.hoveringEye = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else if (isVisibleRef.current) startLoop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        isVisibleRef.current = visible;
        if (visible) {
          startLoop();
          window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
          window.addEventListener('scroll', onScrollRefreshRect, { passive: true });
        } else {
          stopLoop();
          stateRef.current.hoveringEye = false;
          window.removeEventListener('pointermove', onWindowPointerMove);
          window.removeEventListener('scroll', onScrollRefreshRect);
        }
      },
      { rootMargin: '120px 0px', threshold: 0.01 }
    );

    observer.observe(box);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.documentElement.addEventListener('pointerleave', onWindowPointerLeave);

    return () => {
      stopLoop();
      observer.disconnect();
      ro.disconnect();
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
      if (scrollRectTimer !== null) window.clearTimeout(scrollRectTimer);
      box.style.transform = '';
      box.style.borderColor = '';
      box.style.boxShadow = '';
      if (footerEl) footerEl.style.transform = '';
      coarseMq.removeEventListener('change', syncPrefs);
      reducedMq.removeEventListener('change', syncPrefs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.documentElement.removeEventListener('pointerleave', onWindowPointerLeave);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('scroll', onScrollRefreshRect);
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') return;
    const x = e.clientX;
    const y = e.clientY;
    touchDownRef.current = { x, y, time: performance.now(), holding: false };

    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      const current = touchDownRef.current;
      if (!current) return;
      current.holding = true;
      const rect = canvasWrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      const nx = ((current.x - rect.left) / rect.width - 0.5) * 2;
      const ny = ((current.y - rect.top) / rect.height - 0.41) * 2;
      stateRef.current.pointerActive = true;
      stateRef.current.targetGazeX = Math.max(-1, Math.min(1, nx));
      stateRef.current.targetGazeY = Math.max(-1, Math.min(1, ny));
      stateRef.current.hoveringEye = true;
    }, 240);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch' || !touchDownRef.current) return;
    const dx = e.clientX - touchDownRef.current.x;
    const dy = e.clientY - touchDownRef.current.y;

    if (!touchDownRef.current.holding) {
      if (Math.abs(dy) > 14 || Math.abs(dx) > 18) {
        if (holdTimerRef.current !== null) {
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        touchDownRef.current = null;
      }
      return;
    }

    const rect = canvasWrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.41) * 2;
    stateRef.current.targetGazeX = Math.max(-1, Math.min(1, nx));
    stateRef.current.targetGazeY = Math.max(-1, Math.min(1, ny));
  };

  const endTouchGesture = (e: React.PointerEvent<HTMLDivElement>, allowTap: boolean) => {
    if (e.pointerType !== 'touch') return;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const down = touchDownRef.current;
    touchDownRef.current = null;

    if (!down) return;
    if (down.holding) {
      stateRef.current.hoveringEye = false;
      stateRef.current.pointerActive = false;
      return;
    }

    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (allowTap && moved < 14 && performance.now() - down.time < 260) {
      applyStageChange();
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.detail === 0 || !isTouchDevice) {
      applyStageChange();
    }
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      applyStageChange();
    }
  };

  const activeMeta = EYE_STAGES[activeStage];
  const showToast = !hasInteracted || glitchActive;
  const toastLabel = glitchActive
    ? 'Glitch Storm'
    : isTouchDevice
      ? 'Tap for fun'
      : 'Click for fun';

  return (
    <div ref={boxRef} className="crimson-eye-box relative w-full max-w-[780px] overflow-hidden rounded-3xl">
      <div
        ref={canvasWrapRef}
        role="button"
        tabIndex={0}
        aria-label={`Interactive ASCII Crimson Eye, ${activeMeta.label}. Activate to evolve.`}
        onClick={handleCanvasClick}
        onKeyDown={handleCanvasKeyDown}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={(e) => endTouchGesture(e, true)}
        onPointerCancel={(e) => endTouchGesture(e, false)}
        onPointerLeave={() => {
          stateRef.current.hoveringEye = false;
        }}
        className="crimson-eye-canvas-wrap overflow-hidden select-none"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
      </div>

      {/* System-matched glass-chrome floating toast */}
      <div
        role="status"
        aria-live="polite"
        className={`glass-chrome crimson-eye-toast pointer-events-none flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium ${showToast ? 'is-visible' : ''} ${glitchActive ? 'is-glitch' : ''}`}
      >
        {glitchActive ? (
          <Zap className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--crimson-300)' }} aria-hidden="true" />
        ) : (
          <MousePointerClick
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--crimson-300)' }}
            aria-hidden="true"
          />
        )}
        <span>{toastLabel}</span>
      </div>
    </div>
  );
});

export default CrimsonEyeFooterStage;
