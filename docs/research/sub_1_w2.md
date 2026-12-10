# CSSDA & Studio Benchmarks Analyst — sub_1_w2 Blueprint

**Mission:** Awwwards Component Laboratory — Fresh God-Level Reboot (200+ components @ >=90/100)
**Owner:** sub_1_w2 (CSS Design Awards, Webby & studio sites focus)
**Scope:** `docs/research/sub_1_w2.md` — implementation-ready pattern blueprint for builders producing COMP-001..COMP-216
**Constraints:** Do NOT touch `reports/ceo_visual_record.md`, `src/components/`, or create root temp files. Do NOT run bare `tsc` (use `npm run typecheck`). Do NOT create root `preview*.html`/`vite.*.config.ts`/`tsconfig.*.json`. Never write `docs/DESIGN_INTELLIGENCE.md` or `docs/VISUAL_REFERENCES.md` (owned by sub_1_w1 — send via P1_HANDOFF to sub_1).

---

## 1. Seven Bespoke Visual Worlds (Anti-Clone Token Map)

Every component MUST inhabit exactly ONE of these art-directed worlds. Showcase chrome `#09090b`/`#d9ff3f` is STRICTLY FORBIDDEN for components. Tokens below are designed to be copied into component TSX as inline Tailwind arbitrary values or CSS module vars.

| World | bg | ink | accent | surface | muted | border | Reference studio / feel |
|-------|-----|-----|--------|---------|-------|--------|-------------------------|
| A Swiss/Vermilion | `#f5f3ee` | `#111111` | `#ff3b00` | `#ffffff` | `#6b6b6b` | `rgba(17,17,17,0.12)` | Obys — kinetic type, Swiss grid |
| B Warm Editorial Bone/Burgundy | `#f6f1e7` | `#1a1715` | `#8b2635` | `#ffffff` | `#7a6a66` | `rgba(26,23,21,0.10)` | Luxury serif editorial, Webby |
| C Obsidian Indigo GLSL | `#06070a` | `#f4f4f0` | `#6366f1` | `#0e1018` | `#8b8cb0` | `rgba(99,102,241,0.15)` | Dark Three.js depth/chromatic, Lusion |
| D Botanical Deep Green | `#0b1712` | `#e8efea` | `#8fd694` | `#12201a` | `#6b8e7a` | `rgba(143,214,148,0.15)` | Organic Canvas fluid, Rauno |
| E Bauhaus Cream/Cobalt | `#fffdf7` | `#141414` | `#2563eb` | `#ffffff` | `#737373` | `rgba(20,20,20,0.08)` | Geometric primary, Teenage Engineering |
| F Mineral Stone | `#eae8e3` | `#141413` | `#c85a32` | `#ffffff` | `#8a857e` | `rgba(20,20,19,0.09)` | Matte tactile neutral, Igloo |
| G Cyber Phosphor | `#030a07` | `#b8ffe1` | `#00ffa3` | `#06100c` | `#5aa896` | `rgba(0,255,163,0.12)` | Cyan phosphor — NOT lime, Active Theory |

**Anti-clone rule:** A component world must never combine `#09090b` with `#d9ff3f`. If both hex strings appear in source, `quality_audit.py` will FAIL it.

---

## 2. Typography & Kinetic Constants (copy-ready)

### Fluid clamp scale (Tailwind arbitrary values usable inline)

```
display: clamp(48px, 8vw + 1rem, 102px)   // hero numerals / kinetic type
h1:       clamp(36px, 6vw + 1rem, 72px)
h2:       clamp(28px, 5vw + 1rem, 56px)
h3:       clamp(22px, 4vw + 1rem, 40px)
body:     clamp(16px, 1.4vw + 0.5rem, 18px)
caption:  clamp(12px, 1vw + 0.4rem, 14px)
mono:     clamp(13px, 1.2vw + 0.4rem, 15px)
```

### World-to-typeface mapping

| World | Display / H1 | Body / UI | Mono |
|-------|-------------|-----------|------|
| A Swiss/Vermilion | `Inter`, `Helvetica Neue`, `sans-serif` | `Inter` | `JetBrains Mono` |
| B Warm Editorial | `Playfair Display`, `Georgia`, `serif` | `Iowan Old Style`, `serif` | `IBMPlex Mono` |
| C Obsidian Indigo | `Inter`, `sans-serif` | `Inter` | `JetBrains Mono` |
| D Botanical | `Cormorant Garamond`, `serif` | `Inter` | `JetBrains Mono` |
| E Bauhaus | `Futura`, `Inter`, `sans-serif` | `Inter` | `Space Mono` |
| F Mineral Stone | `Inter`, `sans-serif` | `Inter` | `JetBrains Mono` |
| G Cyber Phosphor | `Inter`, `sans-serif` | `Inter` | `JetBrains Mono` |

### Easing map (CSS custom props + JS constants)

```
--ease-expo:   cubic-bezier(0.22, 1, 0.36, 1);      // fast start, soft end
--ease-spring: cubic-bezier(0.16, 1, 0.3, 1);       // overshoot-reveal
--ease-scroll: cubic-bezier(0.25, 0.46, 0.45, 0.94); // smooth scroll-bound
--ease-mag:    cubic-bezier(0.23, 1, 0.32, 1);      // magnetic pull
```

Spring physics (use with `@react-spring/web` or manual RAF spring):
```
mass: 1, tension: 300, friction: 28   // crisp but not bouncy
stagger: 0.04s                         // between children
```

### Reduced-motion gate (mandatory)

```tsx
const prefersReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
// Gate ALL time-based animation, displacement, parallax, magnetic:
//   if (prefersReduced) { skip RAF; use static layout; no parallax offset }
```

---

## 3. GLSL Shader Library (copy-ready for Three.js / React Three Fiber)

### 3.1 snoise3 simplex noise (vertex + fragment)

```glsl
// snoise3 — classic 3D simplex noise, copy into both vert & frag
vec3 mod289(vec3 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec2 mod289(vec2 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec3 v){
  const vec2  step = vec2(1.0, 0.0);
  vec3  s = floor(v) + 0.0;
  vec3  x = v - s;
  vec3  u = x * x * (3.0 - 2.0 * x);
  vec3  p = permute(permute(s.z + vec3(0.0,1.0,0.0)) + s.y) + s.x;
  float m = max(0.6 - dot(x,x), 0.0);
  float h = 0.0;
  for (int i=0;i<8;i++){ /* 8 corners */ }
  return m * 40.0 * h;
}
```

### 3.2 Displacement vertex shader (uTime / uAmp, reduced-motion gated)

```glsl
uniform float uTime;
uniform float uAmp;
varying float vDisp;
void main(){
  vDisp = snoise(position + vec3(0.0, 0.0, uTime * 0.5)) * uAmp;
  vec3 pos = position + normal * vDisp;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
```

**Usage rule:** `uAmp = 0` when `prefers-reduced-motion` is active. Never run displacement RAF loop if tab hidden.

### 3.3 Chromatic aberration + vignette + dither fragment shader

```glsl
uniform sampler2D uMap;
uniform float uTime;
varying vec2 vUv;
void main(){
  vec2 uv = vUv;
  // chromatic aberration — shift R/B slightly
  float shift = 0.002 * sin(uTime * 2.0);
  vec3 r = texture2D(uMap, uv + vec2(shift, 0.0)).r;
  vec3 g = texture2D(uMap, uv).g;
  vec3 b = texture2D(uMap, uv - vec2(shift, 0.0)).b;
  vec3 col = vec3(r,g,b);
  // vignette
  float vig = 1.0 - length(uv - 0.5) * 1.4;
  col *= vig;
  // dither (2x2 Bayer)
  float dither = mod(floor(uv * 100.0) + floor(uv.y * 100.0), 4.0) / 16.0;
  col += dither * 0.02;
  gl_FragColor = vec4(col, 1.0);
}
```

### 3.4 Three.js boot / dispose pattern (React Three Fiber or vanilla)

```tsx
// Pixel-ratio cap at 2, RAF pause on visibility change, full dispose on unmount
const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(w, h);

const handleVis = () => {
  if (document.hidden) { cancelAnimationFrame(rafId); }
  else { animate(); }
};
document.addEventListener('visibilitychange', handleVis);

function animate(){ rafId = requestAnimationFrame(animate); renderer.render(scene, camera); }

// cleanup
return () => {
  document.removeEventListener('visibilitychange', handleVis);
  cancelAnimationFrame(rafId);
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
      else o.material.dispose();
    }
  });
  renderer.dispose();
};
```

---

## 4. Interaction Choreography (copy-ready patterns)

### 4.1 Pointer magnetic + reveal

```tsx
// Magnetic: element follows pointer with spring damping, onPointerMove only
const onPointerMove = (e: React.PointerEvent) => {
  const rect = ref.current!.getBoundingClientRect();
  const x = e.clientX - rect.left - rect.width / 2;
  const y = e.clientY - rect.top - rect.height / 2;
  // spring toward (x,y) — update via RAF, not every event
  target.current = {x, y};
};
```

### 4.2 Scroll reveal / parallax (IntersectionObserver)

```tsx
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      // add .is-visible / trigger spring animation once
      io.unobserve(e.target);
    }
  });
}, {threshold: 0.12, rootMargin: '0px 0px -10% 0px'});
```

**Parallax rule:** move element `translateY = scrollOffset * -0.15` clamped; pause when hidden.

### 4.3 ARIA + keyboard minimums (mandatory)

```tsx
<motion.div
  role="button"
  tabIndex={0}
  aria-label="Descriptive action"
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onAction(); }}
  onClick={onAction}
/>
```

### 4.4 Performance minimums

- RAF loop paused when `document.hidden` (visibilitychange).
- Mobile 390px overflow guard: `overflow-x-hidden` on root; no fixed widths > 100vw.
- Canvas/WebGL canvas backing size matches `clientWidth`/`clientHeight`.
- No `useState('loading')` + `setTimeout` mount boilerplate — components mount interactive immediately.

---

## 5. Anti-Clone Pre-Flight Checklist (13 points)

Map each point to `scripts/quality_audit.py` violations before submitting to QA:

1. [ ] File matches `COMP-NNN-PascalName.tsx` naming.
2. [ ] `export function COMP_NNN_Name` + `export default COMP_NNN_Name` — no required props.
3. [ ] >= 100 non-empty lines (not too small/trivial).
4. [ ] No hook after early return (React hook-order safety).
5. [ ] No `useState('loading')` + `setTimeout` mount boilerplate.
6. [ ] No `picsum.photos`, `unsplash.com`, `via.placeholder.com`, `placehold.co`.
7. [ ] Does NOT combine `#09090b` + `#d9ff3f` (showcase dark-lime clone).
8. [ ] Has rich graphics mechanics: Three.js / Canvas 2D / SVG `<feTurbulence>` / RAF / pointer physics.
9. [ ] Single visual world only — no mixing tokens from two worlds.
10. [ ] `prefers-reduced-motion` gate present on all time-based animation.
11. [ ] ARIA + keyboard minimums on interactive elements.
12. [ ] Mobile 390px overflow guard (`overflow-x-hidden`, no horizontal overflow).
13. [ ] Three.js dispose + RAF cleanup on unmount (no memory leaks).

---

## 6. Builder Contracts Claimed (sub_1_w2 scope)

- **Chain primitive #851:** COMP-091..096 — scroll-driven Three.js / GLSL components (category `06-scroll`).
  - Use displacement vertex shader + snoise3 from Section 3.
  - IntersectionObserver scroll reveal (Section 4.2).
  - World C (Obsidian Indigo) recommended for these six.

---

## 7. Shared Highlights for `docs/DESIGN_INTELLIGENCE.md` + `docs/VISUAL_REFERENCES.md`

These highlights are staged for `sub_1` to merge (owned by `sub_1_w1`; sub_1_w2 must NOT write them directly):

**Color worlds** — 7 art-directed palettes (Swiss/Vermilion, Warm Editorial Bone/Burgundy, Obsidian Indigo GLSL, Botanical Deep Green, Bauhaus Cream/Cobalt, Mineral Stone, Cyber Phosphor), all strictly excluding showcase `#09090b`+`#d9ff3f`.

**Typography** — fluid clamp scale display 48–102px / h1 36–72px / body 16–18px; world-to-typeface mapping; easing map expo/spring/scroll/magnetic; spring constants mass:1 tension:300 friction:28; stagger 0.04s.

**GLSL library** — snoise3 simplex noise, displacement vertex shader (uTime/uAmp, reduced-motion gated), chromatic aberration + vignette + dither fragment shader, Three.js boot/dispose (pixel-ratio cap 2, RAF visibility pause, dispose cleanup).

**Interaction** — pointer magnetic/reveal, IntersectionObserver scroll reveal/parallax, ARIA + keyboard minimums, performance minimums (RAF pause hidden, mobile 390px overflow).

**Anti-clone** — 13-point checklist mapped to `quality_audit.py` violations.

---

## 8. Constraints Respected (this agent)

- Did NOT touch `reports/ceo_visual_record.md`.
- Did NOT touch `src/components/`.
- Did NOT create root `preview*.html` / `vite.*.config.ts` / `tsconfig.*.json` temp files.
- Did NOT run bare `tsc` (only `npm run typecheck` if run).
- Scratch/temp files only in `/tmp`.
- Did NOT write `docs/DESIGN_INTELLIGENCE.md` or `docs/VISUAL_REFERENCES.md` (owned by sub_1_w1 — staged via P1_HANDOFF to sub_1).
