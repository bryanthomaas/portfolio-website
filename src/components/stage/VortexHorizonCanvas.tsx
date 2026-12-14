import { memo, useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { computeVortexUniforms } from '../../lib/storyMath';
import { VORTEX_HORIZON_FRAG, VORTEX_HORIZON_VERT } from '../../shaders/vortexHorizonShader';
import type { StoryMotionRef } from '../../types/story';

interface VortexHorizonCanvasProps {
  readonly motionRef: MutableRefObject<StoryMotionRef>;
  readonly onFirstFrame?: () => void;
}

interface ParallelShaderCompileExt {
  readonly COMPLETION_STATUS_KHR: number;
}

const NOISE_SIZE = 256;
let cachedNoiseRgba: Uint8Array | null = null;

function getNoiseTextureData(): Uint8Array {
  if (cachedNoiseRgba) return cachedNoiseRgba;

  const base = new Uint8Array(NOISE_SIZE * NOISE_SIZE);
  let seed = 0x9e3779b9;
  for (let i = 0; i < base.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    base[i] = seed & 255;
  }

  const rgba = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let y = 0; y < NOISE_SIZE; y++) {
    for (let x = 0; x < NOISE_SIZE; x++) {
      const idx = y * NOISE_SIZE + x;
      const nx = (x + 37) & 255;
      const ny = (y + 17) & 255;
      const out = idx * 4;
      rgba[out] = base[idx];
      rgba[out + 1] = base[ny * NOISE_SIZE + nx];
      rgba[out + 2] = 0;
      rgba[out + 3] = 255;
    }
  }

  cachedNoiseRgba = rgba;
  return rgba;
}

function createNoiseTexture(gl: WebGLRenderingContext): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    NOISE_SIZE,
    NOISE_SIZE,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    getNoiseTextureData()
  );
  return tex;
}

export const VortexHorizonCanvas = memo(function VortexHorizonCanvas({
  motionRef,
  onFirstFrame,
}: VortexHorizonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let initRaf1 = 0;
    let initRaf2 = 0;
    let cleanupGl: (() => void) | null = null;

    const bootWebGl = () => {
      if (disposed) return;

      const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });

      if (!gl) {
        motionRef.current.stageReady = true;
        onFirstFrame?.();
        return;
      }

      const isMobileGpu =
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
      const fragSource = isMobileGpu
        ? `#define MOBILE_QUALITY\n${VORTEX_HORIZON_FRAG}`
        : VORTEX_HORIZON_FRAG;

      const parallelExt = gl.getExtension('KHR_parallel_shader_compile') as
        | ParallelShaderCompileExt
        | null;

      const vert = gl.createShader(gl.VERTEX_SHADER);
      const frag = gl.createShader(gl.FRAGMENT_SHADER);
      const program = gl.createProgram();
      if (!vert || !frag || !program) {
        motionRef.current.stageReady = true;
        onFirstFrame?.();
        return;
      }

      // Kick off async compilation and linking without querying status synchronously on mount
      gl.shaderSource(vert, VORTEX_HORIZON_VERT);
      gl.compileShader(vert);
      gl.shaderSource(frag, fragSource);
      gl.compileShader(frag);
      gl.attachShader(program, vert);
      gl.attachShader(program, frag);
      gl.linkProgram(program);

      const quadBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const noiseTex = createNoiseTexture(gl);

      let lastCssW = 0;
      let lastCssH = 0;

      const resize = () => {
        const cssW = window.innerWidth;
        const cssH = window.innerHeight;
        if (
          isMobileGpu &&
          lastCssW > 0 &&
          Math.abs(cssW - lastCssW) <= 2 &&
          Math.abs(cssH - lastCssH) < 140
        ) {
          return;
        }
        lastCssW = cssW;
        lastCssH = cssH;

        // Cap internal resolution cleanly: soft cosmic plasma upscales smoothly while cutting GPU load by >55%
        const maxEdge = isMobileGpu ? 420 : 640;
        const rawScale = Math.min(window.devicePixelRatio || 1, isMobileGpu ? 0.6 : 0.75);
        const longestCss = Math.max(1, cssW, cssH);
        const scale = Math.min(rawScale, maxEdge / longestCss);
        const width = Math.max(1, Math.floor(cssW * scale));
        const height = Math.max(1, Math.floor(cssH * scale));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        }
      };

      resize();
      window.addEventListener('resize', resize, { passive: true });

      let programReady = false;
      let programFailed = false;
      let warmupFrames = 0;
      let pollSkipFrames = parallelExt ? 0 : 1;

      let uRes: WebGLUniformLocation | null = null;
      let uRotPhase: WebGLUniformLocation | null = null;
      let uWindPhase: WebGLUniformLocation | null = null;
      let uCenter: WebGLUniformLocation | null = null;
      let uScale: WebGLUniformLocation | null = null;
      let uTwist: WebGLUniformLocation | null = null;
      let uHorizon: WebGLUniformLocation | null = null;
      let uDiskTilt: WebGLUniformLocation | null = null;
      let uWarpPlunge: WebGLUniformLocation | null = null;
      let uNebulaBloom: WebGLUniformLocation | null = null;
      let uGravityRipples: WebGLUniformLocation | null = null;
      let uCoronaEclipse: WebGLUniformLocation | null = null;
      let uIntroFlare: WebGLUniformLocation | null = null;
      let uIntroPulse: WebGLUniformLocation | null = null;

      const finalizeProgram = () => {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          console.error('WebGL program link error:', gl.getProgramInfoLog(program));
          programFailed = true;
          motionRef.current.stageReady = true;
          onFirstFrame?.();
          return;
        }

        const posLoc = gl.getAttribLocation(program, 'a_position');
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        uRes = gl.getUniformLocation(program, 'u_resolution');
        uRotPhase = gl.getUniformLocation(program, 'u_rotPhase');
        uWindPhase = gl.getUniformLocation(program, 'u_windPhase');
        uCenter = gl.getUniformLocation(program, 'u_center');
        uScale = gl.getUniformLocation(program, 'u_scale');
        uTwist = gl.getUniformLocation(program, 'u_twist');
        uHorizon = gl.getUniformLocation(program, 'u_horizonRadius');
        uDiskTilt = gl.getUniformLocation(program, 'u_diskTilt');
        uWarpPlunge = gl.getUniformLocation(program, 'u_warpPlunge');
        uNebulaBloom = gl.getUniformLocation(program, 'u_nebulaBloom');
        uGravityRipples = gl.getUniformLocation(program, 'u_gravityRipples');
        uCoronaEclipse = gl.getUniformLocation(program, 'u_coronaEclipse');
        uIntroFlare = gl.getUniformLocation(program, 'u_introFlare');
        uIntroPulse = gl.getUniformLocation(program, 'u_introPulse');
        const uNoiseTex = gl.getUniformLocation(program, 'u_noiseTex');

        gl.useProgram(program);
        if (noiseTex) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, noiseTex);
          gl.uniform1i(uNoiseTex, 0);
        }

        programReady = true;
      };

      let rafId = 0;
      let signaledReady = false;
      let lastNow = performance.now();
      let lastDrawNow = 0;
      let lastScrollSeen = motionRef.current.scrollProgress;
      let activeUntilNow = 0;

      let rotPhase = 0.8;
      let windPhase = 0;
      let sCenterX = 0.5;
      let sCenterY = 0.56;
      let sScale = 1.0;
      let sTwist = 2.56;
      let sHorizon = 0.175;
      let sDiskTilt = 0;
      let sWarpPlunge = 0;
      let sNebulaBloom = 0;
      let sGravityRipples = 0;
      let sCoronaEclipse = 0;
      let sIntroFlare = motionRef.current.introFlare;

      const render = (now: number) => {
        rafId = window.requestAnimationFrame(render);
        if (document.hidden || programFailed) return;

        if (!programReady) {
          if (parallelExt) {
            if (!gl.getProgramParameter(program, parallelExt.COMPLETION_STATUS_KHR)) {
              return;
            }
          } else if (pollSkipFrames > 0) {
            pollSkipFrames -= 1;
            return;
          }
          finalizeProgram();
          if (!programReady) return;
        }

        const state = motionRef.current;

        if (signaledReady && state.introVeilOpaque) {
          return;
        }

        if (Math.abs(state.scrollProgress - lastScrollSeen) > 0.0002) {
          lastScrollSeen = state.scrollProgress;
          activeUntilNow = now + 280;
        }

        const isIgnition =
          !signaledReady ||
          state.introPulse > 0.002 ||
          state.introFlare > 0.01;
        const isScrolling = now < activeUntilNow;

        // Smooth steady pacing: 60fps during intro ignition, ~30fps steady otherwise for zero GPU contention
        const minIntervalMs = isIgnition
          ? 16.5
          : isScrolling
            ? isMobileGpu
              ? 44
              : 34
            : isMobileGpu
              ? 48
              : 38;
        if (signaledReady && now - lastDrawNow < minIntervalMs) {
          return;
        }

        const dt = Math.min(0.06, Math.max(0.001, (now - lastNow) * 0.001));
        lastNow = now;
        lastDrawNow = now;

        const target = computeVortexUniforms(state.scrollProgress, state.pointerX, state.pointerY);

        const damp = 1 - Math.exp(-dt * 7.2);
        sCenterX += (target.centerX - sCenterX) * damp;
        sCenterY += (target.centerY - sCenterY) * damp;
        sScale += (target.scale - sScale) * damp;
        sTwist += (target.twist - sTwist) * damp;
        sHorizon += (target.horizonRadius - sHorizon) * damp;
        sDiskTilt += (target.diskTilt - sDiskTilt) * damp;
        sWarpPlunge += (target.warpPlunge - sWarpPlunge) * damp;
        sNebulaBloom += (target.nebulaBloom - sNebulaBloom) * damp;
        sGravityRipples += (target.gravityRipples - sGravityRipples) * damp;
        sCoronaEclipse += (target.coronaEclipse - sCoronaEclipse) * damp;
        sIntroFlare += (state.introFlare - sIntroFlare) * Math.min(1, damp * 1.35);

        if (!state.reducedMotion) {
          const pulseSpin = Math.sin(Math.max(0, Math.min(1, state.introPulse)) * Math.PI) * 1.85;
          rotPhase += dt * (0.14 + target.rotRateBoost * 0.22 + sIntroFlare * 0.32 + pulseSpin);
          windPhase += dt;
        }

        const effectivePulse = !signaledReady && warmupFrames === 0 ? 0.02 : state.introPulse;

        gl.useProgram(program);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uRotPhase, rotPhase);
        gl.uniform1f(uWindPhase, windPhase);
        gl.uniform2f(uCenter, sCenterX, sCenterY);
        gl.uniform1f(uScale, sScale);
        gl.uniform1f(uTwist, sTwist);
        gl.uniform1f(uHorizon, sHorizon);
        gl.uniform1f(uDiskTilt, sDiskTilt);
        gl.uniform1f(uWarpPlunge, sWarpPlunge);
        gl.uniform1f(uNebulaBloom, sNebulaBloom);
        gl.uniform1f(uGravityRipples, sGravityRipples);
        gl.uniform1f(uCoronaEclipse, sCoronaEclipse);
        gl.uniform1f(uIntroFlare, sIntroFlare);
        gl.uniform1f(uIntroPulse, effectivePulse);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        warmupFrames += 1;

        if (!signaledReady && warmupFrames >= 2) {
          signaledReady = true;
          motionRef.current.stageReady = true;
          onFirstFrame?.();
        }
      };

      rafId = window.requestAnimationFrame(render);

      cleanupGl = () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        if (noiseTex) gl.deleteTexture(noiseTex);
        gl.deleteBuffer(quadBuffer);
        gl.deleteProgram(program);
        gl.deleteShader(vert);
        gl.deleteShader(frag);
      };
    };

    // Let the intro overlay paint its first frame before initializing the WebGL context during intro
    if (motionRef.current.introVeilOpaque) {
      initRaf1 = window.requestAnimationFrame(() => {
        initRaf2 = window.requestAnimationFrame(bootWebGl);
      });
    } else {
      bootWebGl();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(initRaf1);
      window.cancelAnimationFrame(initRaf2);
      cleanupGl?.();
    };
  }, [motionRef, onFirstFrame]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
      style={{ zIndex: 0 }}
    />
  );
});
