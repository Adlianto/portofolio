"use client";

import { useEffect, useRef } from "react";

interface PilotHalftoneStageProps {
  active: boolean;
  sequenceId: number;
  theme?: "dark" | "light";
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[6] = vec2[6](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0, -1.0),
  vec2( 1.0,  1.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_turn;
uniform float u_reveal;
uniform float u_ready;
uniform float u_isLight;
uniform sampler2D u_atlasTex;
uniform sampler2D u_photoTex;

out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sampleAtlas(vec2 cellUv, float turnFrame) {
  float f0 = floor(clamp(turnFrame, 0.0, 7.0));
  float f1 = min(7.0, f0 + 1.0);
  float ft = clamp(turnFrame, 0.0, 7.0) - f0;
  float safeX = 1.0 - clamp(cellUv.x, 0.5 / 160.0, 159.5 / 160.0);
  float safeY = clamp(cellUv.y, 0.5 / 140.0, 139.5 / 140.0);
  float l0 = texture(u_atlasTex, vec2((f0 + safeX) / 8.0, safeY)).r;
  float l1 = texture(u_atlasTex, vec2((f1 + safeX) / 8.0, safeY)).r;
  return mix(l0, l1, ft);
}

void main() {
  if (u_ready < 0.5) {
    outColor = vec4(0.0);
    return;
  }

  float scale = max(u_resolution.x / 1920.0, u_resolution.y / 1196.0);
  vec2 virtSize = vec2(1920.0, 1196.0) * scale;
  vec2 virtOffset = (u_resolution - virtSize) * 0.5;
  vec2 screenTopLeft = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
  vec2 vPos = (screenTopLeft - virtOffset) / scale;

  vec2 localPos = vPos - vec2(272.0, 64.0);
  if (localPos.x < 0.0 || localPos.x >= 1360.0 || localPos.y < 0.0 || localPos.y >= 1190.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 uv = localPos / vec2(1360.0, 1190.0);
  vec2 cellGrid = localPos / 8.5;
  vec2 cellLocal = fract(cellGrid) - 0.5;
  float dist = length(cellLocal);
  float aa = max(0.022, 1.1 / (8.5 * scale));

  // Map foto2.png (1398x1125) centered 8:7 crop to match pilot-portrait.webp (1360x1190) 1:1
  vec2 photoUv = u_isLight > 0.5 ? vec2(0.0395 + uv.x * 0.921, uv.y) : uv;

  // Fast path: skip semua sampling atlas & math monochrome jika reveal sudah selesai
  if (u_reveal >= 0.999) {
    vec4 photoSample = texture(u_photoTex, photoUv);
    float photoAlpha = photoSample.a;
    if (photoAlpha <= 0.005) {
      outColor = vec4(0.0);
      return;
    }
    vec3 photoRgb = photoSample.rgb;
    float photoLum = dot(photoRgb, vec3(0.299, 0.587, 0.114));
    if (u_isLight > 0.5) {
      float lightDot = (1.0 - smoothstep(0.18 - aa, 0.18 + aa, dist));
      float brightMask = smoothstep(0.72, 0.94, photoLum);
      vec3 finalLightRgb = photoRgb * (1.0 - 0.035 * lightDot * brightMask);
      outColor = vec4(finalLightRgb * photoAlpha, photoAlpha);
      return;
    }
    float shadowDot = (1.0 - smoothstep(0.22 - aa, 0.22 + aa, dist)) *
                      smoothstep(0.09, 0.09 + aa, dist);
    float shadowMask = smoothstep(0.01, 0.06, photoLum) * (1.0 - smoothstep(0.16, 0.44, photoLum));
    vec3 finalPhotoRgb = mix(photoRgb, photoRgb + vec3(0.075) * shadowDot, shadowMask * 0.65);
    float gridDarken = (1.0 - smoothstep(0.28, 0.42, dist)) * (1.0 - smoothstep(0.04, 0.28, photoLum));
    finalPhotoRgb *= (1.0 - 0.08 * gridDarken);
    outColor = vec4(finalPhotoRgb * photoAlpha, photoAlpha);
    return;
  }

  // 1. Monochrome 8.5px Ring-Halftone Grid
  vec2 cellIdx = floor(cellGrid);
  vec2 cellUv = (cellIdx + 0.5) / vec2(160.0, 140.0);
  float lum = sampleAtlas(cellUv, u_turn);

  float outerR = 0.0;
  float innerR = 0.0;
  if (lum >= 0.022 && lum < 0.16) {
    float t = (lum - 0.022) / 0.138;
    outerR = mix(0.07, 0.23, t);
  } else if (lum >= 0.16) {
    float t = clamp((lum - 0.16) / 0.84, 0.0, 1.0);
    outerR = mix(0.24, 0.505, pow(t, 0.76));
    innerR = mix(0.085, 0.168, smoothstep(0.16, 0.58, lum)) * (1.0 - 0.22 * smoothstep(0.76, 1.0, lum));
  }

  float outerMask = outerR > 0.0 ? (1.0 - smoothstep(outerR - aa, outerR + aa, dist)) : 0.0;
  float holeMask = innerR > 0.005 ? smoothstep(innerR - aa, innerR + aa, dist) : 1.0;
  float ringGlyph = outerMask * holeMask;
  float ringShade = u_isLight > 0.5
    ? mix(0.45, 0.12, pow(clamp(lum, 0.0, 1.0), 0.72))
    : mix(0.28, 0.90, pow(clamp(lum, 0.0, 1.0), 0.72));
  float monoAlpha = ringGlyph * smoothstep(0.02, 0.055, lum);
  vec4 monoLayer = vec4(vec3(ringShade) * monoAlpha, monoAlpha);

  if (u_reveal <= 0.001) {
    outColor = monoLayer;
    return;
  }

  // 2. Sample photorealistic cutout
  vec4 photoSample = texture(u_photoTex, photoUv);
  float photoAlpha = photoSample.a;
  vec3 photoRgb = photoSample.rgb;
  float photoLum = dot(photoRgb, vec3(0.299, 0.587, 0.114));

  float shadowDot = (1.0 - smoothstep(0.22 - aa, 0.22 + aa, dist)) *
                    smoothstep(0.09, 0.09 + aa, dist);
  float shadowMask = smoothstep(0.01, 0.06, photoLum) * (1.0 - smoothstep(0.16, 0.44, photoLum));
  vec3 finalPhotoRgb = mix(photoRgb, photoRgb + vec3(0.075) * shadowDot, shadowMask * 0.65);
  float gridDarken = (1.0 - smoothstep(0.28, 0.42, dist)) * (1.0 - smoothstep(0.04, 0.28, photoLum));
  finalPhotoRgb *= (1.0 - 0.08 * gridDarken);
  vec4 photoLayer = vec4(finalPhotoRgb * photoAlpha, photoAlpha);

  // 3. Chromatic Halftone Wave
  vec2 blockCoord = floor(localPos / 25.5);
  float bNoise = hash21(blockCoord);
  float fineNoise = hash21(cellIdx);

  float threshold = (1.0 - uv.y) * 0.74
                  + smoothstep(0.28, 0.72, uv.x) * 0.17
                  + (bNoise - 0.5) * 0.15
                  + (fineNoise - 0.5) * 0.04;

  float waveFront = u_reveal * 1.42 - 0.14;
  float bandT = (waveFront - threshold) / 0.25;

  if (bandT <= 0.0) {
    outColor = monoLayer;
    return;
  }
  if (bandT >= 1.0) {
    outColor = photoLayer;
    return;
  }

  float silhouette = max(photoAlpha, smoothstep(0.025, 0.09, lum));
  if (silhouette <= 0.01) {
    outColor = vec4(0.0);
    return;
  }

  float coarsePitch = 17.0;
  vec2 cIdx = floor(localPos / coarsePitch);
  vec2 cUv = ((cIdx + 0.5) * coarsePitch) / vec2(1360.0, 1190.0);
  vec2 cPhotoUv = u_isLight > 0.5 ? vec2(0.0395 + cUv.x * 0.921, cUv.y) : cUv;
  vec4 cPhoto = texture(u_photoTex, clamp(cPhotoUv, 0.002, 0.998));
  float cLum = mix(sampleAtlas(cUv, 7.0), dot(cPhoto.rgb, vec3(0.299, 0.587, 0.114)), 0.65);

  float dR = length(fract((localPos + vec2(-3.1, -1.4)) / coarsePitch) - 0.5);
  float dG = length(fract((localPos + vec2( 2.7,  1.9)) / coarsePitch) - 0.5);
  float dB = length(fract((localPos + vec2( 0.6, -3.1)) / coarsePitch) - 0.5);
  float dK = length(fract(localPos / coarsePitch) - 0.5);

  float darkness = clamp(1.0 - cLum * 1.08, 0.06, 0.95);
  float dotR = mix(0.12, 0.47, pow(darkness, 0.82));
  float cAA = max(0.025, 1.2 / (coarsePitch * scale));

  float inkR = 1.0 - smoothstep(dotR - cAA, dotR + cAA, dR);
  float inkG = 1.0 - smoothstep(dotR - cAA, dotR + cAA, dG);
  float inkB = 1.0 - smoothstep(dotR - cAA, dotR + cAA, dB);
  float inkK = 1.0 - smoothstep(dotR * 0.86 - cAA, dotR * 0.86 + cAA, dK);

  vec3 peachCarrier = mix(vec3(0.89, 0.67, 0.53), max(cPhoto.rgb * 1.25, vec3(0.82, 0.62, 0.49)), 0.35);
  vec3 printCol = peachCarrier;
  printCol.r *= (1.0 - 0.86 * inkG);
  printCol.g *= (1.0 - 0.86 * inkB);
  printCol.b *= (1.0 - 0.86 * inkR);
  printCol = mix(printCol, vec3(0.07, 0.07, 0.08), inkK * 0.78);

  float subDot = 1.0 - smoothstep(0.14 - aa, 0.14 + aa, dist);
  printCol = mix(printCol, printCol * 0.55, subDot * (1.0 - darkness) * 0.55);

  vec4 bandLayer = vec4(printCol * silhouette, silhouette);

  if (bandT < 0.2) {
    outColor = mix(monoLayer, bandLayer, smoothstep(0.0, 0.2, bandT));
  } else if (bandT > 0.72) {
    outColor = mix(bandLayer, photoLayer, smoothstep(0.72, 1.0, bandT));
  } else {
    outColor = bandLayer;
  }
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

const ANIM_DURATION_SEC = 2.18;

export default function PilotHalftoneStage({
  active,
  sequenceId,
  theme = "dark",
}: PilotHalftoneStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startLoopRef = useRef<(() => void) | null>(null);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const ensureThemeTextureRef = useRef<
    ((mode: "dark" | "light") => void) | null
  >(null);
  const themeRef = useRef<"dark" | "light">(theme);

  const animStateRef = useRef({
    active,
    sequenceId,
    startTime: 0,
    started: false,
    finished: false,
  });

  useEffect(() => {
    themeRef.current = theme;
    ensureThemeTextureRef.current?.(theme);
    drawOnceRef.current?.();
  }, [theme]);

  useEffect(() => {
    const state = animStateRef.current;
    state.active = active;

    if (active && (state.sequenceId !== sequenceId || !state.started)) {
      state.sequenceId = sequenceId;
      state.startTime = performance.now();
      state.started = true;
      state.finished = false;
      startLoopRef.current?.();
    } else if (!active) {
      state.started = false;
      state.finished = false;
      drawOnceRef.current?.();
    }
  }, [active, sequenceId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "default",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(prog));
      return;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const uRes = gl.getUniformLocation(prog, "u_resolution");
    const uTurn = gl.getUniformLocation(prog, "u_turn");
    const uReveal = gl.getUniformLocation(prog, "u_reveal");
    const uReady = gl.getUniformLocation(prog, "u_ready");
    const uIsLight = gl.getUniformLocation(prog, "u_isLight");
    const uAtlasLoc = gl.getUniformLocation(prog, "u_atlasTex");
    const uPhotoLoc = gl.getUniformLocation(prog, "u_photoTex");

    const atlasTex = gl.createTexture();
    const photoDarkTex = gl.createTexture();
    const photoLightTex = gl.createTexture();
    let atlasLoaded = false;
    let darkLoaded = false;
    let lightLoaded = false;
    let disposed = false;
    let rafId = 0;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const drawFrame = (now: number): boolean => {
      if (disposed || canvas.width === 0 || canvas.height === 0) return false;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const isLightMode = themeRef.current === "light";
      const photoReady = isLightMode ? lightLoaded : darkLoaded;
      const isReady = atlasLoaded && photoReady ? 1.0 : 0.0;
      if (isReady < 0.5) return false;

      let turnVal = 0.0;
      let revealVal = 0.0;
      let shouldContinue = false;

      const state = animStateRef.current;

      if (prefersReducedMotion && state.active) {
        turnVal = 7.0;
        revealVal = 1.0;
        state.finished = true;
      } else if (state.finished && state.active) {
        turnVal = 7.0;
        revealVal = 1.0;
      } else if (state.started) {
        const elapsedSec = (now - state.startTime) / 1000;

        if (elapsedSec <= 0.76) {
          turnVal = 0.0;
        } else if (elapsedSec < 1.44) {
          const t = (elapsedSec - 0.76) / 0.68;
          turnVal = 7.0 * easeInOutCubic(Math.min(1, Math.max(0, t)));
        } else {
          turnVal = 7.0;
        }

        if (elapsedSec <= 1.42) {
          revealVal = 0.0;
        } else if (elapsedSec < 2.14) {
          const r = (elapsedSec - 1.42) / 0.72;
          revealVal = easeOutQuart(Math.min(1, Math.max(0, r)));
        } else {
          revealVal = 1.0;
        }

        if (elapsedSec >= ANIM_DURATION_SEC) {
          state.finished = true;
          shouldContinue = false;
        } else {
          shouldContinue = true;
        }
      }

      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(uAtlasLoc, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, isLightMode ? photoLightTex : photoDarkTex);
      gl.uniform1i(uPhotoLoc, 1);

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTurn, turnVal);
      gl.uniform1f(uReveal, revealVal);
      gl.uniform1f(uReady, isReady);
      gl.uniform1f(uIsLight, isLightMode ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return shouldContinue;
    };

    const tick = (now: number) => {
      rafId = 0;
      const keepGoing = drawFrame(now);
      if (keepGoing && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (disposed || rafId !== 0) return;
      rafId = requestAnimationFrame(tick);
    };

    const drawOnce = () => {
      if (disposed) return;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      drawFrame(performance.now());
    };

    startLoopRef.current = startLoop;
    drawOnceRef.current = drawOnce;

    const uploadTexture = (
      tex: WebGLTexture | null,
      unit: number,
      img: HTMLImageElement,
      kind: "atlas" | "dark" | "light",
    ) => {
      if (disposed || !tex) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      if (kind === "atlas") atlasLoaded = true;
      if (kind === "dark") darkLoaded = true;
      if (kind === "light") lightLoaded = true;

      const needReady =
        atlasLoaded &&
        (themeRef.current === "light" ? lightLoaded : darkLoaded);

      if (needReady) {
        if (animStateRef.current.active && !animStateRef.current.finished) {
          const elapsed = performance.now() - animStateRef.current.startTime;
          if (elapsed > 250) {
            animStateRef.current.startTime = performance.now();
          }
          startLoop();
        } else {
          drawOnce();
        }
      }
    };

    const atlasImg = new Image();
    atlasImg.decoding = "async";
    atlasImg.src = "/pilot-atlas.webp";
    atlasImg.onload = () => uploadTexture(atlasTex, 0, atlasImg, "atlas");

    let darkRequested = false;
    let lightRequested = false;

    const ensureThemeTexture = (mode: "dark" | "light") => {
      if (disposed) return;
      if (mode === "dark" && !darkRequested) {
        darkRequested = true;
        const photoDarkImg = new Image();
        photoDarkImg.decoding = "async";
        photoDarkImg.src = "/pilot-portrait.webp";
        photoDarkImg.onload = () =>
          uploadTexture(photoDarkTex, 1, photoDarkImg, "dark");
      } else if (mode === "light" && !lightRequested) {
        lightRequested = true;
        const photoLightImg = new Image();
        photoLightImg.decoding = "async";
        photoLightImg.src = "/foto2.webp";
        photoLightImg.onload = () =>
          uploadTexture(photoLightTex, 2, photoLightImg, "light");
      }
    };

    ensureThemeTextureRef.current = ensureThemeTexture;
    // Only load the active theme's portrait texture upfront; lazy-load the other on theme toggle
    ensureThemeTexture(themeRef.current);

    const syncSize = () => {
      // Cap DPR to 1.0 on mobile (< 768px) to cut fragment shader pixel load by ~2.25x while keeping 60fps
      const isMobile = window.innerWidth < 768;
      const dpr = isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (rafId === 0) {
        drawFrame(performance.now());
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    return () => {
      disposed = true;
      startLoopRef.current = null;
      drawOnceRef.current = null;
      ensureThemeTextureRef.current = null;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      ro.disconnect();
      if (atlasTex) gl.deleteTexture(atlasTex);
      if (photoDarkTex) gl.deleteTexture(photoDarkTex);
      if (photoLightTex) gl.deleteTexture(photoLightTex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (vao) gl.deleteVertexArray(vao);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive halftone portrait"
      className="h-full w-full"
    />
  );
}
