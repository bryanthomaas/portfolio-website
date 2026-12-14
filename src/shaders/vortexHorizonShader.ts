export const VORTEX_HORIZON_VERT = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const VORTEX_HORIZON_FRAG = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_rotPhase;
uniform float u_windPhase;
uniform vec2 u_center;
uniform float u_scale;
uniform float u_twist;
uniform float u_horizonRadius;
uniform float u_diskTilt;
uniform float u_warpPlunge;
uniform float u_nebulaBloom;
uniform float u_gravityRipples;
uniform float u_coronaEclipse;
uniform float u_introFlare;
uniform float u_introPulse;

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);

  return mix(
    mix(
      mix(hash31(i + vec3(0.0, 0.0, 0.0)), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

float fbmLow(vec3 p) {
  float value = 0.0;
  float amp = 0.54;
#ifdef MOBILE_QUALITY
  for (int i = 0; i < 2; i++) {
#else
  for (int i = 0; i < 3; i++) {
#endif
    value += amp * noise3(p);
    p = p * 2.04 + vec3(13.7, 7.1, 19.3);
    amp *= 0.5;
  }
  return value;
}

float fbmMain(vec3 p) {
  float value = 0.0;
  float amp = 0.52;
#ifdef MOBILE_QUALITY
  for (int i = 0; i < 3; i++) {
#else
  for (int i = 0; i < 5; i++) {
#endif
    value += amp * noise3(p);
    p = p * 2.03 + vec3(13.7, 7.1, 19.3);
    amp *= 0.5;
  }
  return value;
}

float starLayer(vec2 uv, float scale, float seed) {
  vec2 gv = fract(uv * scale) - 0.5;
  vec2 id = floor(uv * scale);
  float n = hash31(vec3(id, seed));
  if (n < 0.964) return 0.0;
  vec2 offset = vec2(fract(n * 34.1) - 0.5, fract(n * 91.7) - 0.5) * 0.62;
  float d = length(gv - offset);
  float twinkle = 0.74 + 0.26 * sin(u_windPhase * 1.9 + n * 47.0);
  return smoothstep(0.044, 0.0, d) * fract(n * 19.0) * twinkle;
}

void main() {
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 effectiveCenter = mix(u_center, vec2(0.5, 0.5), u_introFlare);
  vec2 centered = (v_uv - effectiveCenter) * vec2(aspect, 1.0);

  float rollAngle = -0.19 * u_diskTilt - 0.08 * u_warpPlunge;
  float cr = cos(rollAngle);
  float sr = sin(rollAngle);
  vec2 rotP = mat2(cr, -sr, sr, cr) * centered;

  float activeScale = max(0.35, u_scale * (1.0 + u_introFlare * 0.44));
  float sphereR = length(centered) / activeScale;
  float eyeRadius = u_horizonRadius * 1.44;
  sphereR += sin(sphereR * 28.0 - u_rotPhase * 7.2) * 0.014 * u_gravityRipples * smoothstep(1.15, 0.2, sphereR);

  float pulseEnvelope = 0.0;
  float pulseRadius = 0.0;
  if (u_introPulse > 0.002 && u_introPulse < 0.998) {
    pulseEnvelope = sin(u_introPulse * 3.14159265);
    pulseRadius = mix(eyeRadius * 0.94, 1.52, pow(u_introPulse, 0.68));
    // Gravitational lensing bow right along the expanding shockwave crest
    sphereR -= exp(-abs(sphereR - pulseRadius) * 14.0) * 0.042 * pulseEnvelope;
  }

  float squashY = mix(1.0, 0.24, u_diskTilt);
  vec2 diskVec = vec2(rotP.x, rotP.y / squashY) / activeScale;
  float diskR = length(diskVec);
  float diskAngle = atan(diskVec.y, diskVec.x);

  float lensPull = eyeRadius / (diskR + 0.062);
  float spiralAngle = diskAngle - u_twist * log(diskR + 0.072) + u_rotPhase + lensPull * 0.35;

  // Periodic 3D embedding avoids atan branch seams across 360 degrees.
  float radialFreq = pow(diskR + 0.04, 0.54) * mix(2.45, 1.85, u_warpPlunge);
  vec3 spiralCoord = vec3(
    cos(spiralAngle) * radialFreq,
    sin(spiralAngle) * radialFreq,
    log(diskR + 0.075) * mix(2.1, 3.3, u_warpPlunge) - u_rotPhase * (0.65 + u_warpPlunge * 0.65)
  );

  vec3 warp = vec3(
    fbmLow(spiralCoord + vec3(1.7, 4.2, 0.8)),
    fbmLow(spiralCoord + vec3(8.3, 2.8, 3.4)),
    fbmLow(spiralCoord + vec3(3.1, 7.9, 6.2))
  );
  float cloudBase = fbmMain(spiralCoord + 1.65 * (warp - 0.45));
  float fibrous = fbmLow(spiralCoord * 2.1 - 1.15 * warp + vec3(0.0, 0.0, u_rotPhase * 0.42));
  float cloudDensity = smoothstep(0.28, 0.88, cloudBase * 0.66 + fibrous * 0.46);

  vec3 voidObsidian = vec3(0.000, 0.000, 0.000);
  vec3 stormSlate   = vec3(0.055, 0.095, 0.175);
  vec3 silverMist   = vec3(0.66, 0.78, 0.94);
  vec3 iceBright    = vec3(1.00, 1.04, 1.12);
  vec3 rubyDeep     = vec3(0.68, 0.04, 0.14);
  vec3 poppyCrimson = vec3(1.12, 0.10, 0.24);
  vec3 crimsonEmber = vec3(1.18, 0.30, 0.40);

  vec2 lensedUv = v_uv + normalize(centered + 1e-4) * (0.020 / (sphereR + 0.12));
#ifdef MOBILE_QUALITY
  float stars = starLayer(lensedUv, 48.0, 1.1);
#else
  float stars = starLayer(lensedUv, 44.0, 1.1) + starLayer(lensedUv, 92.0, 4.7) * 0.72;
#endif

  float coreMask = smoothstep(eyeRadius * 0.58, eyeRadius * 1.62, diskR);
  float outerFalloff = smoothstep(1.04, 0.24, diskR);
  float stormPresence = clamp(1.0 - u_nebulaBloom * 0.68 - u_gravityRipples * 0.58 - u_coronaEclipse * 0.86, 0.14, 1.0);
  float diskBand = smoothstep(0.32, 0.90, cloudDensity) * coreMask * outerFalloff * stormPresence;

  float azimuth = cos(diskAngle + 0.30);
  float silverSide = smoothstep(-0.1, 0.88, -azimuth);
  float crimsonSide = smoothstep(-0.1, 0.88, azimuth);

  vec3 col = mix(voidObsidian, stormSlate, smoothstep(0.04, 0.75, diskBand + outerFalloff * 0.20 * stormPresence));

  vec3 cloudTone = mix(stormSlate * 1.5, silverMist, 0.55 + 0.45 * silverSide);
  cloudTone = mix(cloudTone, mix(rubyDeep, poppyCrimson, 0.65), crimsonSide * 0.68);
  col = mix(col, cloudTone, diskBand * 0.76);

  float innerRim = exp(-abs(diskR - eyeRadius * 1.30) * mix(5.5, 10.5, u_diskTilt)) * (0.45 + 0.75 * cloudDensity) * stormPresence;
  col += iceBright * silverSide * innerRim * (0.62 + u_diskTilt * 0.42);
  col += crimsonEmber * crimsonSide * innerRim * (0.72 + u_diskTilt * 0.42);

  float einsteinArch = exp(-abs(sphereR - eyeRadius * 1.07) * 18.0) * u_diskTilt;
  col += mix(crimsonEmber, iceBright, silverSide * 0.65) * einsteinArch * (0.58 + 0.35 * fibrous);

  float sphereAngle = atan(rotP.y, rotP.x);
  if (u_warpPlunge > 0.01) {
    float warpStreaks = fbmLow(vec3(cos(sphereAngle) * 7.5, sin(sphereAngle) * 7.5, log(sphereR + 0.12) * 3.8 - u_rotPhase * 2.2));
    float warpMask = smoothstep(0.40, 0.88, warpStreaks) * smoothstep(eyeRadius * 0.72, eyeRadius * 2.1, sphereR) * smoothstep(1.28, 0.40, sphereR);
    col += mix(poppyCrimson, silverMist, 0.5 + 0.5 * sin(sphereAngle * 2.0)) * warpMask * u_warpPlunge * 0.68;
    col += iceBright * exp(-abs(sphereR - eyeRadius * 1.12) * 15.0) * u_warpPlunge * 0.55;
  }

  if (u_nebulaBloom > 0.01) {
    vec3 nebCoord = vec3(centered * 2.0, u_rotPhase * 0.26);
    float nebA = fbmLow(nebCoord + warp * 1.15);
    float nebB = fbmLow(nebCoord * 1.85 - warp * 0.9 + vec3(4.1, 2.3, 1.7));
    float nebMask = smoothstep(0.32, 0.84, nebA) * smoothstep(eyeRadius * 0.90, eyeRadius * 2.05, sphereR) * smoothstep(1.28, 0.36, sphereR);
    vec3 nebPalette = mix(rubyDeep, poppyCrimson, smoothstep(0.28, 0.78, nebB));
    nebPalette = mix(nebPalette, silverMist, smoothstep(0.62, 0.90, nebA * 1.2));
    col += nebPalette * nebMask * u_nebulaBloom * 0.72;
    col += crimsonEmber * exp(-abs(sphereR - eyeRadius * 1.07) * 20.0) * u_nebulaBloom * 0.58;
  }

  if (u_gravityRipples > 0.01) {
    float waveTrain = pow(max(0.0, 0.5 + 0.5 * sin(sphereR * 26.0 - u_rotPhase * 6.6)), 5.0);
    float rippleEnvelope = smoothstep(eyeRadius * 0.95, eyeRadius * 1.45, sphereR) * smoothstep(1.16, 0.38, sphereR);
    vec3 rippleCol = mix(silverMist, poppyCrimson, smoothstep(-0.6, 0.6, sin(sphereAngle + u_rotPhase)));
    col += rippleCol * waveTrain * rippleEnvelope * u_gravityRipples * 0.62;
    col += iceBright * exp(-abs(sphereR - eyeRadius * 1.05) * 21.0) * u_gravityRipples * 0.52;
  }

  if (u_coronaEclipse > 0.01) {
    float coronaProminence = fbmLow(vec3(cos(sphereAngle) * 5.5, sin(sphereAngle) * 5.5, u_rotPhase * 0.55));
    float coronaFilaments = fbmLow(vec3(cos(sphereAngle) * 12.0, sin(sphereAngle) * 12.0, sphereR * 4.0 - u_rotPhase * 0.8));
    float coronaHalo = exp(-abs(sphereR - eyeRadius * 1.03) * mix(11.0, 27.0, u_coronaEclipse));
    float outerCorona = exp(-max(0.0, sphereR - eyeRadius * 1.0) * 6.2) * (0.45 + 0.85 * coronaProminence * coronaFilaments);
    col += iceBright * coronaHalo * mix(0.16, 1.05, u_coronaEclipse);
    col += mix(rubyDeep, poppyCrimson, 0.5 + 0.45 * coronaProminence) * outerCorona * u_coronaEclipse * 0.95;
  }

  float horizonWarmth = (1.0 - smoothstep(0.0, 0.25, u_diskTilt + u_warpPlunge + u_nebulaBloom)) * smoothstep(0.36, 0.0, v_uv.y);
  col += rubyDeep * horizonWarmth * 0.28;

  if (u_introFlare > 0.005) {
    float dustCarve = mix(1.0, smoothstep(0.16, 0.88, cloudDensity) * 1.15, u_introFlare * 0.72);
    vec3 mutedSilver = mix(col, col * vec3(1.06, 0.56, 0.66), u_introFlare * 0.62);
    col = mutedSilver * dustCarve;

    float spiralStream = pow(max(0.0, 0.5 + 0.5 * sin(spiralAngle * 2.0 - log(diskR + 0.08) * 3.8)), 2.3);
    float streamMask = smoothstep(eyeRadius * 0.94, eyeRadius * 1.58, sphereR) * smoothstep(1.08, 0.26, sphereR);
    vec3 streamCol = mix(rubyDeep, poppyCrimson, smoothstep(0.25, 0.85, fibrous));
    col += streamCol * spiralStream * streamMask * (0.48 + 0.76 * cloudDensity) * u_introFlare * 0.96;

    float innerCrimsonCrown = exp(-abs(sphereR - eyeRadius * 1.16) * 11.5) * (0.55 + 0.55 * fibrous);
    col += mix(rubyDeep, poppyCrimson, 0.65) * innerCrimsonCrown * u_introFlare * 0.64;

    float photonRing = exp(-abs(sphereR - eyeRadius * 1.045) * 36.0) * u_introFlare;
    vec3 ringTint = mix(crimsonEmber * 0.84, iceBright * 0.48, silverSide * 0.42);
    col += ringTint * photonRing * (0.72 + 0.32 * fibrous);
  }

  if (pulseEnvelope > 0.002) {
    float shockCrest = exp(-abs(sphereR - pulseRadius) * 24.0) * pulseEnvelope;
    float wakeDist = max(0.0, pulseRadius - sphereR);
    float shockWake = exp(-wakeDist * 7.2) * smoothstep(pulseRadius + 0.03, pulseRadius - 0.015, sphereR) * pulseEnvelope * (0.42 + 0.72 * fibrous);
    col += mix(crimsonEmber, iceBright, 0.24) * shockCrest * 1.25;
    col += mix(rubyDeep, poppyCrimson, 0.72) * shockWake * 0.76;
  }

  float blackHoleShadow = smoothstep(eyeRadius * mix(1.20, 1.24, u_introFlare), eyeRadius * 0.82, sphereR);
  col = mix(col, vec3(0.0, 0.0, 0.0), blackHoleShadow * 0.998);

  float frontEquatorialBar = smoothstep(0.08, 0.0, abs(rotP.y / activeScale + eyeRadius * 0.16)) *
                             smoothstep(eyeRadius * 2.2, eyeRadius * 0.38, abs(rotP.x / activeScale)) *
                             smoothstep(0.28, 0.78, u_diskTilt);
  vec3 frontPlasma = mix(crimsonEmber, iceBright, 0.55 + 0.35 * silverSide) * (0.55 + 0.45 * cloudDensity);
  col += frontPlasma * frontEquatorialBar * 0.78;

  col += vec3(0.94, 0.97, 1.0) * stars * (1.0 - blackHoleShadow) * (1.0 - clamp(diskBand * 1.25, 0.0, 1.0));

  float reinhardK = mix(0.36, 0.48, u_introFlare);
  col = col / (1.0 + col * reinhardK);
  if (u_introFlare > 0.005) {
    col = pow(max(col, vec3(0.0)), vec3(1.0 + u_introFlare * 0.14));
  }
  float vig = smoothstep(1.26, 0.24, length((v_uv - 0.5) * vec2(1.18, 1.10)));
  col *= mix(0.18, 1.0, vig);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
