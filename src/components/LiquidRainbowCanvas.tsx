"use client";

import React, { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

// Adapted from Liquid Rainbow | GLSL by Johan Karlsson (MIT License)
// Uses a cyclic 7-stop pastel TierMe palette (S -> A -> B -> C -> D -> E -> F)
const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 iResolution;
  uniform float iGlobalTime;
  uniform float uDarkened;
  uniform float uScroll;
  uniform float uBrightness;
  uniform float uContrast;

  vec3 permute(vec3 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(
      permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
    );
    vec3 m = max(
      0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
      0.0
    );
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  vec3 samplePastelTierPalette(float t) {
    vec3 cS = vec3(1.00, 0.69, 0.71);
    vec3 cA = vec3(1.00, 0.82, 0.67);
    vec3 cB = vec3(1.00, 0.96, 0.72);
    vec3 cC = vec3(0.71, 0.96, 0.75);
    vec3 cD = vec3(0.70, 0.86, 1.00);
    vec3 cE = vec3(0.75, 0.74, 1.00);
    vec3 cF = vec3(0.98, 0.74, 0.98);

    float scaled = fract(t) * 7.0;
    float f = smoothstep(0.0, 1.0, fract(scaled));

    if (scaled < 1.0) return mix(cS, cA, f);
    if (scaled < 2.0) return mix(cA, cB, f);
    if (scaled < 3.0) return mix(cB, cC, f);
    if (scaled < 4.0) return mix(cC, cD, f);
    if (scaled < 5.0) return mix(cD, cE, f);
    if (scaled < 6.0) return mix(cE, cF, f);
    return mix(cF, cS, f);
  }

  void main(void) {
    vec2 uv = gl_FragCoord.xy / iResolution.xy;
    vec2 scrolledUv = vec2(uv.x, uv.y - uScroll * 0.65);
    float xnoise = snoise(vec2(scrolledUv.x, iGlobalTime / 5.0 + 17.3));
    float ynoise = snoise(vec2(scrolledUv.y, iGlobalTime / 5.0 + 41.7));
    vec2 t = vec2(xnoise, ynoise);
    float s1 = snoise(scrolledUv + t / 2.0 + snoise(scrolledUv + snoise(scrolledUv + t / 3.0) / 5.0));
    float s2 = snoise(scrolledUv + snoise(scrolledUv + s1) / 7.0);

    float phase = fract((1.0 - uv.y) * 0.55 + uScroll * 0.35 + s1 * 0.45 + 0.15);
    vec3 col = samplePastelTierPalette(phase);
    float darkLum = mix(0.82, 1.12, clamp(0.5 - s2 * 0.44, 0.0, 1.0));
    float brightLum = mix(0.91, 1.01, clamp(0.5 - s2 * 0.32, 0.0, 1.0));

    vec3 brightBase = mix(col * brightLum, vec3(0.92, 0.91, 0.93), 0.22);
    float gray = dot(brightBase, vec3(0.299, 0.587, 0.114));
    vec3 brightRgb = mix(brightBase, vec3(gray), 0.10);

    vec3 darkBase = col * darkLum * 0.30 + vec3(0.008, 0.008, 0.008);
    float darkGray = dot(darkBase, vec3(0.299, 0.587, 0.114));
    vec3 darkSat = mix(vec3(darkGray), darkBase, 1.15);
    vec3 darkRgb = (darkSat - vec3(0.22)) * 1.15 + vec3(0.22);

    float innerGray = dot(darkRgb, vec3(0.299, 0.587, 0.114));
    vec3 darkBoosted = mix(vec3(innerGray), darkRgb, uContrast);
    darkBoosted = (darkBoosted - vec3(0.24)) * uContrast + vec3(0.24);
    darkBoosted *= uBrightness;

    vec3 rgb = mix(brightRgb, darkBoosted, uDarkened);

    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface LiquidRainbowCanvasProps {
  darkened?: boolean;
  scrollReactive?: boolean;
  speed?: number;
  timeOffset?: number;
  brightnessBoost?: number;
  contrastBoost?: number;
  className?: string;
}

export function LiquidRainbowCanvas({
  darkened = false,
  scrollReactive = false,
  speed = 1,
  timeOffset = 0,
  brightnessBoost = 1,
  contrastBoost = 1,
  className = "",
}: LiquidRainbowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speed);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    gl.useProgram(program);
    const posLoc = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, "iResolution");
    const timeLoc = gl.getUniformLocation(program, "iGlobalTime");
    const darkenedLoc = gl.getUniformLocation(program, "uDarkened");
    const scrollLoc = gl.getUniformLocation(program, "uScroll");
    const brightnessLoc = gl.getUniformLocation(program, "uBrightness");
    const contrastLoc = gl.getUniformLocation(program, "uContrast");
    if (darkenedLoc) gl.uniform1f(darkenedLoc, darkened ? 1.0 : 0.0);
    if (brightnessLoc) gl.uniform1f(brightnessLoc, brightnessBoost);
    if (contrastLoc) gl.uniform1f(contrastLoc, contrastBoost);

    const scrollEl = document.getElementById("app-scroll-container");
    const readNormalizedScroll = () => {
      if (!scrollReactive) return 0;
      const elY = scrollEl ? Math.max(0, scrollEl.scrollTop || 0) : 0;
      if (elY > 0 && scrollEl) {
        return elY / Math.max(scrollEl.clientHeight, 1);
      }
      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      return y / Math.max(window.innerHeight, 1);
    };

    let targetScroll = readNormalizedScroll();
    let currentScroll = targetScroll;
    if (scrollLoc) gl.uniform1f(scrollLoc, currentScroll);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, darkened ? 1.5 : 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(
        1,
        Math.floor((rect.width > 0 ? rect.width : window.innerWidth) * dpr)
      );
      const height = Math.max(
        1,
        Math.floor((rect.height > 0 ? rect.height : window.innerHeight) * dpr)
      );
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      if (resLoc) gl.uniform2f(resLoc, width, height);
    };

    resize();
    window.addEventListener("resize", resize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => resize())
        : null;
    resizeObserver?.observe(canvas);

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const handleScroll = () => {
      targetScroll = readNormalizedScroll();
      if (reducedMotion && scrollLoc) {
        currentScroll = targetScroll;
        gl.uniform1f(scrollLoc, currentScroll);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };

    if (scrollReactive) {
      window.addEventListener("scroll", handleScroll, { passive: true });
      scrollEl?.addEventListener("scroll", handleScroll, { passive: true });
    }

    let lastNow = performance.now();
    let elapsed = timeOffset;
    let rafId = 0;

    if (reducedMotion) {
      if (timeLoc) gl.uniform1f(timeLoc, timeOffset);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      const render = (now: number) => {
        const dt = Math.min(0.1, Math.max(0, (now - lastNow) * 0.001));
        lastNow = now;
        elapsed += dt * speedRef.current;
        if (timeLoc) gl.uniform1f(timeLoc, elapsed);
        if (scrollReactive) {
          currentScroll += (targetScroll - currentScroll) * 0.14;
          if (scrollLoc) gl.uniform1f(scrollLoc, currentScroll);
        }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        rafId = window.requestAnimationFrame(render);
      };
      rafId = window.requestAnimationFrame(render);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      resizeObserver?.disconnect();
      if (scrollReactive) {
        window.removeEventListener("scroll", handleScroll);
        scrollEl?.removeEventListener("scroll", handleScroll);
      }
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [darkened, scrollReactive, timeOffset, brightnessBoost, contrastBoost]);

  const fallbackBackground = darkened
    ? brightnessBoost > 1
      ? "linear-gradient(180deg, #43282f 0%, #463527 17%, #433f2a 33%, #284130 50%, #28364a 67%, #2c2d48 83%, #412945 100%)"
      : "linear-gradient(180deg, #352126 0%, #372a20 17%, #353222 33%, #203326 50%, #202b3a 67%, #232438 83%, #342237 100%)"
    : "linear-gradient(180deg, #f3bfc3 0%, #f4d6bc 17%, #f3ecc4 33%, #c1eec8 50%, #c0dbf2 67%, #c8c6f2 83%, #edc5f2 100%)";

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{ background: fallbackBackground }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />
    </div>
  );
}
