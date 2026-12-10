# sub_1_w6 — Scroll & Cursor Choreographer Research Blueprint

**Role:** Tier-2 Research Analyst `sub_1_w6` in `sub_1` (Research & Visual Intelligence Lead)
**Focus:** Scrollytelling, hover states & page transitions
**Mission:** 200+ Awwwards SOTY-caliber React 19 + TypeScript + Tailwind v4 + Three.js components @ >=90/100
**Deliverable status:** Implementation-ready pattern blueprint for builders (sub_2–sub_7)

---

## 0. Status & compliance record

- `docs/research/sub_1_w6.md` — THIS FILE (written fresh, prior run erased).
- `docs/DESIGN_INTELLIGENCE.md` and `docs/VISUAL_REFERENCES.md` are owned by `sub_1_w1`; sub_1_w6 does NOT edit them directly. Highlights are described below for `sub_1` to coordinate/append.
- `reports/ceo_visual_record.md` — RESERVED strictly for CEO. NOT touched.
- `src/components/` — NOT touched (owned by builders).
- No root temp files (`preview*.html`, `vite.*.config.ts`, `tsconfig.*.json`) created.
- No `picsum.photos` / `unsplash.com` external images; no `useState('loading')`+`setTimeout` mount; no hooks after early `return`.

---

## 1. Color worlds (bespoke, zero #09090b + #d9ff3f cloning)

Showcase chrome is `#09090b/#d9ff3f`. Components are STRICTLY FORBIDDEN from cloning that pairing. Each component picks ONE world:

| World | bg | ink | accent | Tone |
|---|---|---|---|---|
| Swiss Ivory / Vermilion | #f5f3ee | #111111 | #ff3b00 | Neutral, kinetic, editorial |
| Warm Editorial Bone / Burgundy | #f6f1e7 | #1a1715 | #8b2635 | Warm, humanist, luxury |
| Obsidian Indigo GLSL | #06070a | #f4f4f0 | #6366f1 | Dark, shader-forward, deep |
| Botanical Deep Green | #0b1712 | #e8efea | #8fd694 | Organic, fluid, alive |
| Mineral Stone | #eae8e3 | #141413 | #c85a32 | Matte, tactile, earth |
| Cyber Phosphor | #030a07 | #b8ffe1 | #00ffa3 | Neon, high-contrast, digital |
| Bauhaus Cream / Cobalt | #fffdf7 | #141414 | #2563eb | Geometric, primary, bold |

**Typography scales (clamp-based fluid, anchored 320–1440px, no fixed px):**

```css
/* Display */
--fs-display: clamp(2.5rem, 5vw + 1rem, 5rem);
/* Section */
--fs-section: clamp(1.75rem, 3vw + 0.75rem, 3rem);
/* Body */
--fs-body: clamp(1rem, 1.2vw + 0.5rem, 1.25rem);
/* Small */
--fs-small: clamp(0.75rem, 0.8vw + 0.25rem, 0.875rem);
/* Mono */
--fs-mono: clamp(0.75rem, 0.8vw + 0.25rem, 0.875rem);
/* Overline */
--fs-overline: clamp(0.625rem, 0.6vw + 0.2rem, 0.75rem);
```

Line-height: display 1.0–1.1, section 1.15–1.25, body 1.5–1.6. Letter-tight on display (-0.02em), airy on body.

---

## 2. GLSL / displacement techniques (procedural, no external images)

All shaders are Three.js `ShaderMaterial` with `depthWrite: false`, `transparent: true`. No textures — everything is procedural (`snoise`, `fBm`, domain-warp).

### 2.1 Gustavson Simplex 2D + fBm (4-octave) noise source

```glsl
// 2D simplex noise (Gustavson)
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x, 289.0);}
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 a  = v - i + dot(i, C.xx);
  vec2 o  = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b  = v - o + C.sx + C.sy * o;
  vec2 k  = (i.x > i.y) ? vec2(i.x + i.y * 0.0, i.y + i.x * 0.0) : vec2(i.y + i.x * 0.0, i.x + i.y * 0.0);
  k = mod(k, 289.0);
  vec4 p = permute(permute(k.yy + vec2(0.0, 1.0)) + k.xx + vec2(0.0, 1.0));
  float m = max(0.5 - vec4(dot(a, a), dot(b, b), dot(a - C.zz, a - C.zz), dot(b - C.zz, b - C.zz)), 0.0);
  m = m * m; m = m * m;
  return 42.0 * dot(m * m, vec4(dot(a, C.xy), dot(b, C.xy), dot(a - C.zz, C.zz), dot(b - C.zz, C.zz)));
}

// fBm 4 octaves
float fbm(vec2 p){
  float v = 0.0; float a = 0.5; vec2 shift = vec2(100.0);
  for(int i=0;i<4;i++){
    v += a * snoise(p); p = p * 2.0 + shift; a *= 0.5;
  }
  return v;
}
```

Mobile caps: 3 octaves, amplitude ≤ 0.25, 30fps throttle (`requestAnimationFrame` frame skip).

### 2.2 Domain-warp liquid displacement (`p + fBm(p)` warped again)

```glsl
float domainWarp(vec2 p){
  vec2 q = vec2(
    fbm(p + vec2(0.0, 0.0)),
    fbm(p + vec2(5.2, 1.3))
  );
  vec2 r = vec2(
    fbm(p + 4.0 * q + vec2(1.7, 9.2)),
    fbm(p + 4.0 * q + vec2(8.3, 2.8))
  );
  return fbm(p + 4.0 * r);
}
```

Use as vertex displacement `position.z = domainWarp(uv * scale) * amplitude` mixed with `uProgress` for scroll-driven reveals.

### 2.3 Scroll-driven vertex displacement (`uProgress` → `z` + color mix)

Uniforms: `uProgress` (0–1 normalized scroll), `uTime`, `uMouse` (normalized), `uResolution`.

```glsl
uniform float uProgress;   // 0..1 from useScrollProgress
uniform vec2  uMouse;      // normalized 0..1
uniform float uTime;
uniform vec2  uResolution;

varying vec3 vPosition;
varying vec2  vUv;

void main(){
  vUv = uv;
  vec3 pos = position;
  // Scroll-driven lift: 0..1 → 0..0.6 z-lift
  float lift = smoothstep(0.0, 1.0, uProgress) * 0.6;
  pos.z += lift + domainWarp(uv * 3.0 + uTime * 0.1) * 0.15;
  // Color mix drifts with progress
  vPosition = pos;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
```

### 2.4 Hover-distance distortion field (`uMouse` → `distance()` falloff → UV offset)

```glsl
uniform vec2 uMouse;       // normalized cursor 0..1
uniform float uTime;
varying vec2 vUv;

void mainImage(out vec4 fragColor, in vec2 fragCoord){
  vec2 uv = fragCoord.xy / uResolution.xy;
  // Distance field from cursor
  float d = distance(uv, uMouse);
  float distort = exp(-d * 8.0) * 0.03; // falloff radius ~0.125
  vec2 offset = vec2(sin(uTime * 2.0 + uv.x * 10.0), cos(uTime * 3.0 + uv.y * 10.0)) * distort;
  vec2 warped = uv + offset;
  float n = domainWarp(warped * 4.0);
  vec3 col = mix(vec3(0.1), vec3(0.9), n);
  fragColor = vec4(col, 1.0);
}
```

### 2.5 Page-transition GLSL wipe mask (`smoothstep` + `snoise` discard)

Full-screen plane wipe on route change:

```glsl
uniform float uProgress; // 0→1 over transition
varying vec2 vUv;
void main(){
  float mask = smoothstep(0.0, 1.0, uProgress + snoise(vUv * 6.0) * 0.15);
  if(mask > 0.5) discard; // wipe reveals next page
  gl_FragColor = vec4(0.0);
}
```

---

## 3. Easing & spring constants

| Use | Duration | Easing | Notes |
|---|---|---|---|
| Hero reveal | 900ms | `cubic-bezier(0.22, 1, 0.36, 1)` (expo) | `--ease-expo` |
| Section scroll | 700ms | `cubic-bezier(0.16, 1, 0.3, 1)` (spring) | `--ease-spring` |
| Hover | 450ms | `cubic-bezier(0.4, 0, 0.2, 1)` | snappy |
| Page transition | 850ms | `cubic-bezier(0.23, 1, 0.32, 1)` | wipe |
| Magnetic | — | mass=1, damp=400, stiff=28 | `useSpring` |
| Orbital | — | mass=1, damp=80, stiff=14 | float |
| Stagger | 60ms | per-child | cascade |
| Reduced-motion | 0.01ms | `animation-duration: 0.01ms !important` | respects `prefers-reduced-motion` |

Tailwind tokens already defined: `--ease-expo`, `--ease-spring`.

---

## 4. Interaction choreography

### 4.1 Scroll → `uProgress` (IntersectionObserver)
- Consume `src/motion/scroll.ts` `useScrollProgress` → normalized `uProgress` per section.
- Drive vertex displacement `z`, color mix, opacity, and blur.
- Throttle: update uniform on RAF, not every scroll event.

### 4.2 Pointer → `uMouse` + custom cursor
- `cursor: none` on interactive plane; custom cursor element (reticle) follows pointer with spring lag.
- Reticle states: default / hover / click / drag / hidden.
- Hover-distance distortion field displaces geometry under cursor (`domainWarp` + `distance()` falloff).
- Hover scale 1.4 on cards; `mix-blend-mode: difference` on overlap layers.
- Click: scale 0.6 + expanding SVG ring (`<circle>` stroke-dasharray animate).
- Magnetic targets ≤ 60px snap radius.

### 4.3 Page transition
- Wipe plane: full-screen Three.js plane with `smoothstep` + `snoise` discard mask driven by `uProgress` (0→1 over 850ms).
- Outgoing content fades as wipe crosses; incoming content reveals behind.

### 4.4 Staggered scroll reveal
- IntersectionObserver per child; `uProgress` staggered by index × 60ms.
- Each child: opacity 0→1, translateY 20px→0, scale 0.9→1.

---

## 5. Hook safety & mount rules (zero tolerance)

1. NO `useState('loading')` + `setTimeout` mount boilerplate — components mount interactive instantly.
2. NO React hooks (`useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`) after early `return` — causes runtime hook-order crash.
3. NO required props — `export function COMP_NNN_Name({ ...defaults })` + `export default COMP_NNN_Name` with rich standalone defaults.
4. NO external images — synthesize Three.js GLSL, Canvas 2D fluid/particles, procedural SVG `<feTurbulence>`.
5. ≥100 non-empty lines of rich mechanics.
6. Respect `prefers-reduced-motion`.
7. WebGL2 + mobile 390px clean (no horizontal overflow, canvas clientWidth > 0).
8. Zero console errors; passes `npm run typecheck` and `quality_audit.py`.

---

## 6. Anti-clone checklist (11-point gate)

1. No `#09090b` + `#d9ff3f` pairing (showcase chrome only).
2. One art-directed world per component (from table in §1).
3. No external image URLs (`picsum`, `unsplash`, placeholder).
4. No `status='loading'` + `setTimeout` mount.
5. No hooks after early `return`.
6. `export function` + `export default`, no required props.
7. ≥100 lines rich mechanics.
8. GLSL / Canvas / SVG procedural art present.
9. Reduced-motion respected.
10. WebGL2 + mobile 390px clean.
11. Zero console errors + passes `typecheck` + `quality_audit.py`.

---

## 7. Contracts (motion / shaders)

### Consumed by sub_1_w6
- `src/motion/scroll.ts` → `useScrollProgress` (delivered by `sub_8_w3`). Provides normalized `uProgress` per section for vertex displacement & color mix.

### Pushed by sub_1_w6 → dependencies
- **#852** `src/motion/cursor.ts` → `useCursorField`, `CursorFieldState`, `Reticle`, `easeExpo`, `easeSpring`, `noise2D` glsl → owner `sub_8_w4`.
- **#853** `src/shaders/depth-liquid.glsl` → fBm displacement, `ShaderMaterial` → owner `sub_1_w5`.

These are downstream dependencies owned by other agents; sub_1_w6 does NOT create them. Builders consume `scroll.ts` for `uProgress` and implement against the cursor/shader contracts.

---

## 8. Builder handoff

- Consume `src/motion/scroll.ts` for `uProgress`.
- Implement cursor.ts (#852) and depth-liquid.glsl (#853) contracts via their owners.
- Pick ONE world per component (§1).
- Preview via `python3 scripts/preview_comp.py <file.tsx>` (headless Chrome `/?preview=` + WebGL2 + mobile 390px + PNG capture).
- Self-check via `python3 scripts/quality_audit.py <file.tsx>` and `npm run typecheck`.

---

## 9. Highlights for shared docs (coordinate via `sub_1`)

For `docs/DESIGN_INTELLIGENCE.md` and `docs/VISUAL_REFERENCES.md` (owned by `sub_1_w1`; sub_1_w1/sub_1 to append after the `<!-- sub_1_w1 section end — other sub_1 slices append below -->` marker):

**DESIGN_INTELLIGENCE.md — sub_1_w6 slice:** scroll/cursor canon — displacement techniques (§2), easing table (§3), interaction choreography (§4), color worlds (§1), typography scales (§1), anti-clone checklist (§5), contracts (§7).

**VISUAL_REFERENCES.md — sub_1_w6 slice:** 5 visual patterns — (1) displacement hero plane, (2) hover-distance distortion field, (3) noise-wipe page transition, (4) custom cursor/reticle with spring states, (5) staggered scroll reveal — plus color world table + typography table + anti-clone visual checklist.

---

## 10. Remaining gaps / blockers (downstream, not owned by sub_1_w6)

1. `src/motion/cursor.ts` (#852) not created — owned by `sub_8_w4`.
2. `src/shaders/depth-liquid.glsl` (#853) not created — owned by `sub_1_w5`.
3. Zero components built (`COMP-001`..`COMP-216`) — owned by builders sub_2–sub_7.
4. `src/registry/entries/` empty — metadata slices owned by builders/sub_10.
5. Zero QA slices / preview PNGs — owned by sub_9_w1..sub_9_w6 and builders.
6. `reports/visual_reviews.jsonl` missing — CEO vision review log needed.
7. `docs/DESIGN_INTELLIGENCE.md` / `docs/VISUAL_REFERENCES.md` not yet created (owned by `sub_1_w1`) — needs `sub_1` coordination to append sub_1_w6 slices.

None of these block the sub_1_w6 research slice; they are downstream dependencies for the broader 200-component goal.