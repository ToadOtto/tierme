"use client";

import React, { useEffect, useRef } from "react";
import { Layers } from "lucide-react";
import { useApp } from "./AppProvider";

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
    float xnoise = snoise(vec2(uv.x, iGlobalTime / 5.0 + 17.3));
    float ynoise = snoise(vec2(uv.y, iGlobalTime / 5.0 + 41.7));
    vec2 t = vec2(xnoise, ynoise);
    float s1 = snoise(uv + t / 2.0 + snoise(uv + snoise(uv + t / 3.0) / 5.0));
    float s2 = snoise(uv + snoise(uv + s1) / 7.0);

    float phase = fract((1.0 - uv.y) * 0.55 + s1 * 0.45 + 0.15);
    vec3 col = samplePastelTierPalette(phase);
    float lum = mix(0.88, 1.04, clamp(0.5 - s2 * 0.38, 0.0, 1.0));
    vec3 rgb = mix(col * lum, vec3(0.99, 0.98, 1.0), 0.12);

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

export function LoadingScreen({ label }: { label?: string }) {
  const { t } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(window.innerWidth * dpr));
      const height = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      if (resLoc) gl.uniform2f(resLoc, width, height);
    };

    resize();
    window.addEventListener("resize", resize);

    const startTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      if (timeLoc) gl.uniform1f(timeLoc, (now - startTime) * 0.001);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #ffb0b5 0%, #ffd1ab 17%, #fff5b8 33%, #b5f5bf 50%, #b3dbff 67%, #bfbdff 83%, #fabdff 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-black/35 backdrop-blur-md border border-white/25 shadow-2xl text-white">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-300 via-amber-200 to-sky-300 flex items-center justify-center shadow-sm">
            <Layers className="w-5 h-5 text-slate-900" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-white/85">
          <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-pulse" />
          <span>{label ?? t.loading}</span>
        </div>
      </div>
    </div>
  );
}
