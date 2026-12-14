import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { computeVortexUniforms } from '../../lib/storyMath';
import { VORTEX_HORIZON_FRAG, VORTEX_HORIZON_VERT } from '../../shaders/vortexHorizonShader';
import type { StoryMotionRef } from '../../types/story';

interface VortexHorizonCanvasProps {
  readonly motionRef: MutableRefObject<StoryMotionRef>;
  readonly onFirstFrame?: () => void;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('WebGL shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function VortexHorizonCanvas({ motionRef, onFirstFrame }: VortexHorizonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) return;

    const isMobileGpu =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    const fragSource = isMobileGpu
      ? `#define MOBILE_QUALITY\n${VORTEX_HORIZON_FRAG}`
      : VORTEX_HORIZON_FRAG;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VORTEX_HORIZON_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uRotPhase = gl.getUniformLocation(program, 'u_rotPhase');
    const uWindPhase = gl.getUniformLocation(program, 'u_windPhase');
    const uCenter = gl.getUniformLocation(program, 'u_center');
    const uScale = gl.getUniformLocation(program, 'u_scale');
    const uTwist = gl.getUniformLocation(program, 'u_twist');
    const uHorizon = gl.getUniformLocation(program, 'u_horizonRadius');
    const uDiskTilt = gl.getUniformLocation(program, 'u_diskTilt');
    const uWarpPlunge = gl.getUniformLocation(program, 'u_warpPlunge');
    const uNebulaBloom = gl.getUniformLocation(program, 'u_nebulaBloom');
    const uGravityRipples = gl.getUniformLocation(program, 'u_gravityRipples');
    const uCoronaEclipse = gl.getUniformLocation(program, 'u_coronaEclipse');
    const uIntroFlare = gl.getUniformLocation(program, 'u_introFlare');
    const uIntroPulse = gl.getUniformLocation(program, 'u_introPulse');

    let lastCssW = 0;
    let lastCssH = 0;

    const resize = () => {
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      // Ignore small height-only resizes caused by mobile browser address bar collapsing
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

      const maxDpr = isMobileGpu ? 0.85 : 1.25;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const width = Math.max(1, Math.floor(cssW * dpr));
      const height = Math.max(1, Math.floor(cssH * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rafId = 0;
    let signaledReady = false;
    let lastNow = performance.now();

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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      if (document.hidden) return;

      const state = motionRef.current;

      // After warming up the shader on frame 1, skip GPU draws while the opaque intro veil covers the screen
      if (signaledReady && state.introVeilOpaque) {
        return;
      }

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
      gl.uniform1f(uIntroPulse, state.introPulse);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!signaledReady) {
        signaledReady = true;
        onFirstFrame?.();
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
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
}
