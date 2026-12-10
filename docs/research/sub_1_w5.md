# sub_1_w5 — 3D & Shader Interface Research Blueprint (v3.0)

**Agent:** Tier-2 Research Analyst `sub_1_w5` | **Focus:** WebGL, Three.js, depth & liquid materials
**Preset:** `awwwards-frontend-lab-60` | **Bar:** 200+ components @ >=90/100 (QA via `inspect_image` PNGs)
**Ownership:** Research blueprint only. `sub_1_w5` does NOT create `src/components/*`, `src/motion/*`, or `src/shaders/*` directly — these are builder-owned via contracts #852, #853, #854.

---

## 1. Mission Scope

Blueprints below are intended to be consumed by Motion/Builder agents to produce `COMP-001..COMP-216` (React 19 + TypeScript + Tailwind v4 + Three.js). Every component must satisfy the 11-point anti-clone gate (section 7) and map to exactly one bespoke color world (section 4) and one category tag from `src/showcase/types.ts` CATEGORIES.

---

## 2. GLSL Noise / Displacement Canon (contract #853: `src/shaders/depth-liquid.glsl`)

All shader code must be copy-paste ready into `ShaderMaterial` uniforms. No external textures; all noise is procedural.

### 2.1 Permutation / lattice helpers

```glsl
// 2D permutation hash (no texture)
vec2 permute(vec2 x) { return mod(x * 34.0 + 1.0, 289.0); }
float permute(float x) { return mod(x * 34.0 + 1.0, 289.0); }

// 3D gradient dot for value noise
float grad3(float hash, vec3 p) {
  vec3 h = vec3(mod(hash, 7.0), mod(hash, 5.0), mod(hash, 3.0));
  h = h - floor(h / 4.0) * 4.0;          // map to 0..4
  return dot(p, h - vec3(1.0, 2.0, 3.0)); // gradient dot
}
```

### 2.2 Classic 3D value noise (Perlin-style, hash-based)

```glsl
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);            // smoothstep cubic
  float n = 0.0;
  n += grad3(permute(i.x + permute(i.y + permute(i.z))), f + vec3(0,0,0));
  n += grad3(permute(i.x + 1.0 + permute(i.y + permute(i.z + 1.0))), f + vec3(1,0,0));
  n += grad3(permute(i.x + permute(i.y + 1.0 + permute(i.z))), f + vec3(0,1,0));
  n += grad3(permute(i.x + permute(i.y + permute(i.z + 1.0) + 1.0)), f + vec3(1,1,0));
  n += grad3(permute(i.x + permute(i.y + permute(i.z + 1.0))), f + vec3(0,0,1));
  n += grad3(permute(i.x + 1.0 + permute(i.y + permute(i.z + 1.0) + 1.0)), f + vec3(1,0,1));
  n += grad3(permute(i.x + permute(i.y + 1.0 + permute(i.z + 1.0))), f + vec3(0,1,1));
  n += grad3(permute(i.x + 1.0 + permute(i.y + 1.0 + permute(i.z + 1.0))), f + vec3(1,1,1));
  return n * 32.0;                        // scale to ~[0,1]
}
```

### 2.3 fBm displacement — 4 octaves (unrolled for safety)

```glsl
// fBm: lacunarity 2.0, gain 0.5, hardcoded loop unrolled
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  vec3 shift = vec3(100.0);
  for (int i = 0; i < 4; ++i) {
    v += a * noise(p);
    p = p * 2.0 + shift;
    a *= 0.5;
  }
  return v;
}
```

### 2.4 Domain warp — organic liquid distortion (Inigo Quilez)

```glsl
// uv + amp * noise(uv)  ->  organic liquid swirl
vec2 domainWarp(vec2 uv, float amp) {
  vec2 q = vec2(
    fbm(vec3(uv + 0.0, 0.0)),
    fbm(vec3(uv + vec2(5.2, 1.3), 0.0))
  );
  vec2 r = vec2(
    fbm(vec3(uv + 4.0 * q + vec2(1.7, 9.2), 0.0)),
    fbm(vec3(uv + 4.0 * q + vec2(8.3, 2.8), 0.0))
  );
  return uv + amp * r;
}
```

### 2.5 Screen-space refraction + fresnel + caustics

```glsl
uniform float uIor;        // 1.02 - 1.08
uniform float uFresnel;    // 3.0 - 6.0
uniform float uCaustics;   // 0 - 1

vec3 refractScreen(vec2 uv, vec3 normal, vec3 viewDir) {
  float eta = 1.0 / uIor;
  vec3 r = refract(-viewDir, normal, eta);
  vec2 screenUv = uv + r.xy * 0.015;   // screen offset
  return texture2D(tDiffuse, screenUv).rgb;
}

float fresnelTerm(vec3 normal, vec3 viewDir) {
  return pow(1.0 - max(dot(normal, viewDir), 0.0), uFresnel);
}
```

### 2.6 Depth-of-field post-process

```glsl
uniform sampler2D tDepth;
uniform float uFocus;      // focus distance
uniform float uAperture;   // aperture size
uniform float uNear;
uniform float uFar;

float linearizeDepth(float depth) {
  return (uNear * uFar) / (uFar - depth * (uFar - uNear));
}

float coc(float depth) {
  float d = linearizeDepth(depth);
  return abs(d - uFocus) * uAperture;
}
```

### 2.7 ShaderMaterial integration contract

| Item | Requirement |
|------|-------------|
| Mount | Instant — no `useState('loading')` + `setTimeout` |
| Hooks | No hooks after early `return`; all hooks at top of component |
| Reduced motion | `prefers-reduced-motion` guard via `window.matchMedia`; animation-duration 0.01ms |
| Unmount | `dispose()` geometry, material, renderer; cancel animation frame |
| Canvas | `clientWidth > 0`, no horizontal overflow at 390px mobile |

---

## 3. Easing / Spring Constants

### 3.1 Easing curves (Tailwind tokens in `src/styles/tokens.css`)

| Token | Value | Use |
|-------|-------|-----|
| `--ease-expo` | `cubic-bezier(0.22, 1, 0.36, 1)` | hero reveal, click morph |
| `--ease-spring` | `cubic-bezier(0.16, 1, 0.3, 1)` | hover scale, magnetic |
| Custom | `cubic-bezier(0.16, 1, 0.3, 1)` | hero 900ms |
| Custom | `cubic-bezier(0.22, 1, 0.36, 1)` | hover 450ms |
| Custom | expo-out | click morph 450ms |
| Reduced motion | 0.01ms | `prefers-reduced-motion` |

### 3.2 Spring physics (useSpring / framer-motion style)

| Spring | Stiffness | Damping | Mass | Use |
|--------|-----------|---------|------|-----|
| Magnetic | 1 | 400 | 28 | cursor hover pull |
| Orbital | 1 | 80 | 14 | orbital elements |
| Staggered | — | — | — | 60ms step delays |

---

## 4. Seven Bespoke Color Worlds (exactly one per component)

Match `src/styles/tokens.css` world tokens. Components are FORBIDDEN from cloning showcase chrome `#09090b + #d9ff3f`.

| World | BG | Ink | Accent | Typography scale | Best for |
|-------|-----|-----|--------|------------------|----------|
| Swiss Ivory | `#f5f3ee` | `#111111` | `#ff3b00` | Inter, tight leading, all-caps labels | editorial, typography |
| Warm Editorial Bone | `#f6f1e7` | `#1a1715` | `#8b2635` | Playfair Display + Source Sans, generous leading | editorial, cards |
| Obsidian Indigo GLSL | `#06070a` | `#f4f4f0` | `#6366f1` | JetBrains Mono + Inter, GLSL depth | 3D, spatial, data-viz |
| Botanical Deep Green | `#0b1712` | `#e8efea` | `#8fd694` | Inter, organic rounded | galleries, experimental |
| Mineral Stone | `#eae8e3` | `#141413` | `#c85a32` | Inter, monospace accents | footers, navigation |
| Cyber Phosphor | `#030a07` | `#b8ffe1` | `#00ffa3` | Orbitron / Rajdhani, glowing | buttons, interactions |
| Bauhaus Cream/Cobalt | `#fffdf7` | `#141414` | `#2563eb` | Futura PT + Inter, geometric | heroes, ecommerce |

Typography scales (modular ratio 1.250):
- h1: 3.157rem / 1.1 line-height
- h2: 2.526rem
- h3: 2.021rem
- h4: 1.617rem
- h5: 1.294rem
- body: 1rem / 1.6
- small: 0.8rem

---

## 5. Interaction Choreography

### 5.1 Canon (contract #852: `src/motion/cursor.ts`, contract #854: `src/motion/scroll.ts`)

| Interaction | Trigger | Effect | Timing |
|-------------|---------|--------|--------|
| Cursor field | `useCursorField` → `uMouse` | displacement + reticle follow | spring |
| Scroll | scroll-progress | displacement + parallax | linear |
| Hover | spring scale | scale 1.05 + glow | 450ms `--ease-spring` |
| Click | expo-out morph | 450ms | `--ease-expo` |
| Magnetic | stiffness 1/damping 400/mass 28 | pull to center | spring |
| Orbital | stiffness 1/damping 80/mass 14 | rotate around point | spring |
| Staggered | 60ms steps | sequential reveal | 60ms |

### 5.2 Hook-safety rules (zero tolerance)

1. NEVER `useState('loading')` + `setTimeout` for mount.
2. NEVER place `useState`/`useEffect`/`useCallback`/`useMemo`/`useRef` after an early `return`.
3. Instant mount — component is interactive on first paint.
4. `prefers-reduced-motion` via `window.matchMedia('(prefers-reduced-motion: reduce)')`.

---

## 6. Peer Contracts (owned by Motion/Builder — NOT by sub_1_w5)

| Contract | Target file | Purpose | Owner |
|----------|-------------|---------|-------|
| #852 | `src/motion/cursor.ts` | `useCursorField`, Reticle, easeExpo/easeSpring, noise2D/grain GLSL | Motion |
| #853 | `src/shaders/depth-liquid.glsl` | fBm displacement, ShaderMaterial integration, hook-safe mount, reduced-motion guard | sub_1_w5 (blueprint only) |
| #854 | `src/motion/scroll.ts` | scroll-progress + cursor interaction primitives | sub_1_w6 |

---

## 7. Anti-Clone Checklist (11-point gate — zero tolerance)

1. No `#09090b + #d9ff3f` showcase chrome
2. Exactly one bespoke color world per component
3. No external image URLs (`picsum.photos`, `unsplash.com`); synthesize via Three.js GLSL / Canvas 2D / procedural SVG `<feTurbulence>`
4. No fake-loading `useState` + `setTimeout`
5. No hooks after early `return`
6. Named export + default export (`export function COMP_NNN_Name` + `export default`)
7. Rich standalone defaults (zero required props)
8. ≥ 100 lines substantive TSX
9. One category tag from `src/showcase/types.ts` CATEGORIES
10. WebGL2 + mobile 390px clean (no overflow, canvas `clientWidth > 0`)
11. Zero console errors on mount/unmount

---

## 8. File Hygiene

- Components: `src/components/<category>/COMP-<NNN>-<PascalName>.tsx` (`COMP-001`..`COMP-216`)
- Metadata: `src/registry/entries/{wid}.json` (`accepted: false, total_score: 0`)
- Typecheck: `npm run typecheck` (NEVER bare `tsc`)
- Preview: `python3 scripts/preview_comp.py <file.tsx>` (headless Chrome `/?preview=` + WebGL2 + mobile 390px overflow + PNG capture)
- No root `preview*.html`, `vite.*.config.ts`, `tsconfig.*.json` temp files
- `reports/ceo_visual_record.md` reserved strictly for CEO — NEVER write to it

---

## 9. Research File Requirement

`check_goal.py` requires ≥ 6 research `.md` files (>200 bytes each) in `docs/research/`. `sub_1_w5.md` is one of them; coordinate with `sub_1` for the other slices.

---

**Status:** Blueprint complete (v3.0). Ready for Motion/Builder consumption via contracts #852/#853/#854. `sub_1_w5` does not build components directly.