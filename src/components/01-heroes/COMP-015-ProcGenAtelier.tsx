import * as React from 'react';

/**
 * COMP-015 ProcGenAtelier — Generative & procedural visuals hero.
 * Palette: Obsidian Indigo #06070A / Mercury #6366F1 / Cyan #67E8F9.
 * Custom WebGL2/WebGL fragment shader raymarching orbiting SDF metaballs with
 * smooth-min union, volumetric halo, Fresnel rim light, and film grain.
 * Self-contained procedural artwork — zero external assets.
 */

// <----3D-DESIGN OF YOUR CHOICE----->
const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// <----3D-DESIGN OF YOUR CHOICE----->
const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform float uSeed;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uGrain;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdSphere(vec3 p, vec3 c, float r) {
  return length(p - c) - r;
}

float mapWorld(vec3 p) {
  float t = uTime * 0.72 + uSeed * 2.1;
  vec3 anchor = vec3(0.62, 0.0, 0.0);

  vec3 c1 = anchor + vec3(sin(t * 0.9) * 0.95, cos(t * 0.65) * 0.72, sin(t * 0.45) * 0.55);
  vec3 c2 = anchor + vec3(cos(t * 0.55 + 1.8) * 1.05, sin(t * 0.85 + 0.9) * 0.78, cos(t * 0.35) * 0.6);
  vec3 c3 = anchor + vec3(sin(t * 0.45 + 3.4) * 0.85, cos(t * 0.95 + 2.1) * 0.62, sin(t * 0.65 + 1.2) * 0.5);
  vec3 c4 = anchor + vec3(uMouse.x * 1.15, uMouse.y * 0.85, 0.25);

  float d1 = sdSphere(p, c1, 0.68);
  float d2 = sdSphere(p, c2, 0.62);
  float d3 = sdSphere(p, c3, 0.56);
  float d4 = sdSphere(p, c4, 0.44);

  float m = smin(d1, d2, 0.48);
  m = smin(m, d3, 0.48);
  m = smin(m, d4, 0.42);
  return m;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0025, 0.0);
  return normalize(vec3(
    mapWorld(p + e.xyy) - mapWorld(p - e.xyy),
    mapWorld(p + e.yxy) - mapWorld(p - e.yxy),
    mapWorld(p + e.yyx) - mapWorld(p - e.yyx)
  ));
}

float randGrain(vec2 uv) {
  return fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uResolution * 0.5) / max(uResolution.y, 1.0);
  vec3 ro = vec3(0.0, 0.0, -3.8);
  vec3 rd = normalize(vec3(uv, 1.35));

  float t = 0.0;
  float minDist = 100.0;
  bool hit = false;

  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t;
    float d = mapWorld(p);
    minDist = min(minDist, d);
    if (d < 0.002) {
      hit = true;
      break;
    }
    t += d;
    if (t > 12.0) break;
  }

  vec3 obsidian = vec3(0.024, 0.027, 0.039);
  vec3 indigoDeep = vec3(0.118, 0.106, 0.294);
  vec3 mercury = vec3(0.388, 0.400, 0.945);
  vec3 cyanRim = vec3(0.404, 0.910, 0.976);

  // Volumetric aura around metaball silhouette
  float halo = exp(-max(minDist, 0.0) * 3.8) * 0.55;
  vec3 col = obsidian + mercury * halo * 0.65;

  if (hit) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    vec3 v = -rd;

    vec3 keyDir = normalize(vec3(sin(uTime * 0.4) * 1.2 + 1.2, 1.5, -2.0));
    vec3 fillDir = normalize(vec3(-1.4, -0.8, -1.0));

    float diffKey = max(dot(n, keyDir), 0.0);
    float diffFill = max(dot(n, fillDir), 0.0);
    float spec = pow(max(dot(reflect(-keyDir, n), v), 0.0), 36.0);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.8);

    vec3 surface = mix(indigoDeep, mercury, 0.35 + 0.65 * diffKey);
    surface += mercury * diffFill * 0.35;
    surface = mix(surface, cyanRim, clamp(fresnel * 0.9, 0.0, 1.0));
    surface += vec3(0.92, 0.96, 1.0) * spec * 0.85;
    col = surface;
  }

  float g = (randGrain(gl_FragCoord.xy + fract(uTime) * 47.0) - 0.5) * uGrain;
  col += g;

  float vig = 1.0 - dot(uv, uv) * 0.28;
  col *= clamp(vig, 0.35, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function COMP_015_ProcGenAtelier() {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [seed, setSeed] = React.useState(1);
  const [sourceOpen, setSourceOpen] = React.useState(false);

  const seedRef = React.useRef(1);
  const mouseRef = React.useRef({ x: 0.15, y: 0.1 });

  const reduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#06070A';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      return undefined;
    }

    let disposed = false;
    let rafId = 0;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return undefined;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return undefined;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return undefined;
    }

    gl.useProgram(program);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uSeed = gl.getUniformLocation(program, 'uSeed');
    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uGrain = gl.getUniformLocation(program, 'uGrain');

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    if (posLoc >= 0) {
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    }

    const resize = () => {
      if (disposed) return;
      const r = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor((r.width || container.clientWidth || 1280) * dpr));
      const h = Math.max(1, Math.floor((r.height || container.clientHeight || 720) * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mouseRef.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseRef.current.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    let smoothSeed = seedRef.current;
    let smoothMx = mouseRef.current.x;
    let smoothMy = mouseRef.current.y;
    const start = performance.now();

    const renderFrame = () => {
      if (disposed || gl.isContextLost()) return;
      const t = reduced ? 0.8 : (performance.now() - start) * 0.001;
      smoothSeed += (seedRef.current - smoothSeed) * 0.18;
      smoothMx += (mouseRef.current.x - smoothMx) * 0.18;
      smoothMy += (mouseRef.current.y - smoothMy) * 0.18;

      gl.uniform1f(uTime, t);
      gl.uniform1f(uSeed, smoothSeed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smoothMx, smoothMy);
      gl.uniform1f(uGrain, reduced ? 0.0 : 0.032);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const animate = () => {
      if (disposed || gl.isContextLost()) return;
      renderFrame();
      if (!reduced) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      container.removeEventListener('pointermove', onPointerMove);
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduced]);

  return (
    <section
      ref={containerRef}
      className="relative isolate w-full min-h-screen bg-[#06070A] text-[#F5F3EE] overflow-hidden selection:bg-[#6366F1] selection:text-white flex items-center"
      role="region"
      aria-label="ProcGenAtelier — generative procedural raymarched metaballs hero"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="sr-only" aria-live="polite">
        ProcGen Atelier — obsidian indigo generative hero with raymarched metaballs and volumetric grain.
      </div>

      <div className="relative z-10 w-full mx-auto max-w-[1200px] px-6 lg:px-12 py-16 lg:py-24 pointer-events-none">
        <div className="max-w-xl pointer-events-auto">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="inline-block rounded px-3 py-1 text-xs font-mono font-bold tracking-widest uppercase text-[#C7D2FE] bg-[#0B0D18]/85 border border-[#818CF8]/45 backdrop-blur-sm">
              Generative visuals · Seed #{String(seed).padStart(2, '0')}
            </span>
          </div>

          <h1
            className="text-[#F5F3EE] font-serif italic tracking-tighter leading-none mb-6"
            style={{
              fontSize: 'clamp(2.6rem, 6.2vw, 5.25rem)',
              lineHeight: 0.94,
              letterSpacing: '-0.03em',
            }}
          >
            Code that <span className="text-[#818CF8] not-italic font-bold">flows</span>
          </h1>

          <p className="text-base sm:text-lg text-[#D4D8F0]/90 leading-relaxed mb-8">
            A custom WebGL2 fragment shader raymarches orbiting metaballs through a signed-distance
            field. Each frame blends the implicit surface with a smooth-min union, lights it with a
            moving directional source, and lays down volumetric grain and a cyan-mercury Fresnel rim.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="rounded-full px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-widest text-[#F5F3EE] bg-[#6366F1] hover:bg-[#4F46E5] transition-colors shadow-[0_0_24px_rgba(99,102,241,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67E8F9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070A]"
            >
              Generate again
            </button>
            <button
              type="button"
              onClick={() => setSourceOpen((v) => !v)}
              aria-expanded={sourceOpen}
              className="rounded-full px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-widest text-[#C7D2FE] bg-[#0B0D18]/85 border border-[#818CF8]/45 hover:border-[#67E8F9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67E8F9]"
            >
              {sourceOpen ? 'Hide shader SDF' : 'Shader source'}
            </button>
          </div>

          {sourceOpen && (
            <pre className="mt-6 p-4 rounded-lg bg-[#0B0D18]/90 border border-[#818CF8]/35 text-[#C7D2FE] text-xs font-mono overflow-x-auto leading-relaxed backdrop-blur-sm">
              {`// Smooth-min SDF union (seed=${seed})\nfloat h = clamp(0.5 + 0.5 * (b - a) / 0.48, 0.0, 1.0);\nreturn mix(b, a, h) - 0.48 * h * (1.0 - h);`}
            </pre>
          )}
        </div>
      </div>
    </section>
  );
}

export default COMP_015_ProcGenAtelier;
