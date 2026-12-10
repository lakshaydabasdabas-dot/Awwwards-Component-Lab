# sub_1_w1 — Awwwards & FWA Research Blueprint
## Site-of-the-Year Component Laboratory — Verified SOTY/SOTD & FWA Patterns

**Owner:** Tier-2 Research Analyst `sub_1_w1` (Awwwards & FWA Researcher), squad `sub_1`
**Scope:** Pattern blueprint for COMP-001..COMP-216 across 14 builder categories
**Anchored tokens:** `src/styles/tokens.css` (seven visual worlds, showcase shell, easing, reduced-motion)
**Status:** Implementation-ready — for builder consumption by `sub_2`, `sub_4`, `sub_7`

---

## §0 Anti-Clone Checklist (ZERO TOLERANCE)

Before any component is authored, verify all of the following. A single violation = automatic rejection by QA.

| # | Rule | Verification |
|---|------|--------------|
| 0.1 | **No showcase chrome clone** | Component must NOT use `#09090b` + `#d9ff3f` together (these are `src/styles/tokens.css` showcase shell tokens, reserved for the shell only). |
| 0.2 | **Own art-directed world** | Each component picks exactly ONE of the seven visual worlds (§1) and stays inside its bg/ink/accent triple. No mixing worlds within a single component. |
| 0.3 | **No dark-lime aesthetic** | `#09090b` + `#d9ff3f` combinations anywhere (bg, text, accent, border, gradient) are forbidden. |
| 0.4 | **No external images** | No `picsum.photos`, `unsplash.com`, or any remote image URL. Synthesize all visuals via Three.js GLSL shaders, Canvas 2D fluid/particle physics, or procedural SVG `<feTurbulence>`. |
| 0.5 | **No loading/setTimeout mount** | No `useState('loading')` + `setTimeout` boilerplate. Component must be interactive on instant mount. |
| 0.6 | **Hook safety** | No React hooks (`useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`) after any early `return`. |
| 0.7 | **No required props** | `export function COMP_NNN_Name` + `export default` with rich standalone defaults — zero required props. |
| 0.8 | **≥100 lines** | Component body must be ≥100 LOC (substance, not boilerplate). |
| 0.9 | **Responsive + reduced-motion** | Mobile 390px overflow-safe; respects `prefers-reduced-motion` via `tokens.css` 0.01ms overrides. |
| 0.10 | **Metadata slice** | `src/registry/entries/{wid}.json` with `accepted: false, total_score: 0`. |

---

## §1 Seven Bespoke Visual Worlds (anchored to `src/styles/tokens.css`)

Each world = `{bg, ink, accent}` triple + studio reference + typography direction. Components inhabit exactly one world.

### 1. Swiss Ivory — Obys Museum Editorial
- bg `#f5f3ee` (`--world-swiss-bg`), ink `#111111` (`--world-swiss-ink`), accent `#ff3b00` (`--world-swiss-accent`)
- Typography: Akzidenz-Grotesk / Inter, tight tracking, uppercase section labels, rule-based Swiss grid
- Best for: heroes, typography, editorial

### 2. Warm Editorial Bone — Active Theory Editorial
- bg `#f6f1e7` (`--world-ivory-bg`), ink `#1a1715` (`--world-ivory-ink`), accent `#8b2635` (`--world-ivory-accent`)
- Typography: serif display (Playfair Display / Cormorant Garamond) + sans body, high-contrast editorial
- Best for: editorial, ecommerce, cards

### 3. Obsidian Indigo GLSL — Active Theory Dark WebGL
- bg `#06070a` (`--world-obsidian-bg`), ink `#f4f4f0` (`--world-obsidian-ink`), accent `#6366f1` (`--world-obsidian-accent`)
- Typography: mono + geometric sans, subtle glow on accent
- Best for: galleries, data-viz, experimental, spatial-3d (dark WebGL worlds)

### 4. Botanical Deep Green — Lusion Organic Fluid
- bg `#0b1712` (`--world-botanical-bg`), ink `#e8efea` (`--world-botanical-ink`), accent `#8fd694` (`--world-botanical-accent`)
- Typography: rounded organic sans, soft letter-spacing
- Best for: cards, footers, spatial-3d, galleries (organic fluid)

### 5. Mineral Stone — Igloo Material Tactility
- bg `#eae8e3` (`--world-mineral-bg`), ink `#141413` (`--world-mineral-ink`), accent `#c85a32` (`--world-mineral-accent`)
- Typography: neutral grotesk, concrete/brutalist spacing
- Best for: navigation, cards, data-viz, footers, forms

### 6. Cyber Phosphor — Rauno Playful Physics
- bg `#030a07` (`--world-cyber-bg`), ink `#b8ffe1` (`--world-cyber-ink`), accent `#00ffa3` (`--world-cyber-accent`)
- Typography: pixel/mono + rounded tech, high-energy neon accents
- Best for: scroll, buttons, experimental (playful physics)

### 7. Bauhaus Cream/Cobalt — Teenage Engineering Primary
- bg `#fffdf7` (`--world-bauhaus-bg`), ink `#141414` (`--world-bauhaus-ink`), accent `#2563eb` (`--world-bauhaus-accent`)
- Typography: bold geometric primary, primary-color blocks, primary accent
- Best for: navigation, buttons, forms, experimental

> Showcase shell (`#09090b`/`#d9ff3f`) is `src/styles/tokens.css` lines 5 & 9 — **forbidden** in components.

---

## §2 Easing & Spring Constants

Centralized in `src/styles/tokens.css`:
- `--ease-expo: cubic-bezier(0.22, 1, 0.36, 1)` — hero entrance, page reveals
- `--ease-spring: cubic-bezier(0.16, 1, 0.3, 1)` — hover lifts, elastic bounces
- `prefers-reduced-motion: reduce` → all animations/transitions `0.01ms` (lines 44-51)

### Motion constants (implementation values)
| Interaction | Easing | Duration | Stagger | World fit |
|-------------|--------|----------|---------|-----------|
| Hero entrance | expo-out | 1100ms | — | Obsidian / Swiss |
| Hover lift | spring | 300ms | — | Bauhaus / Cyber |
| Modal fade | expo-out | 600ms | — | all |
| Staggered reveal | expo-out | 700ms | 60ms | Swiss / Warm Editorial |
| Elastic bounce | spring | 900ms | — | Cyber / Bauhaus |
| Scroll reveal | expo-out | 800ms | 40ms | Botanical / Swiss |
| Pointer follow | linear | 0ms (spring decay) | — | Cyber / Botanical |
| Click press | spring | 150ms | — | all |
| Image reveal | expo-out | 900ms | 50ms | Obsidian / Botanical |

Reduced-motion: `0.01ms` via `tokens.css` media query — never override.

---

## §3 GLSL Noise / Displacement Techniques (exact, implementation-ready)

### 3.1 Simplex / FBM noise (fragment shader)
```glsl
// 2D simplex noise + fractional Brownian motion
vec3 mod289(vec3 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec2 mod289(vec2 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec3 permute(vec3 x){return mod289(((x * 34.0) + 1.0) * x);}

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 a = v - i;
  vec2 d = (a.x < a.y) ? vec2(1, 0) : vec2(0, 1);
  vec2 b1 = a - d + C.xx; vec2 b2 = a - d.yy + C.xy;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0, d.y, 1.0)) + i.x + vec3(0, d.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(a, a), dot(b1, b1), dot(b2, b2)), 0.0);
  m = m * m; m = m * m;
  float g = 1.4 - 2.0 * (p / 289.0) + 2.0 * floor(p / 289.0)/289.0;
  vec3 gz = g * (1.0 - g) * (1.0 - g) * (1.0 - g);
  return 130.0 * dot(m, gz);
}

float fbm(vec2 uv, int octaves){
  float v = 0.0; float a = 0.5; vec2 shift = vec2(100.0);
  for(int i=0;i<octaves;++i){ v += a * snoise(uv); uv = uv * 2.0 + shift; a *= 0.5; }
  return v;
}
```

### 3.2 Displacement plane (Three.js ShaderMaterial)
- Geometry: `new THREE.PlaneGeometry(1, 1, 128, 128)`
- Material: `new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, wireframe: false })`
- Vertex: displace `position.z` by `u_noise * u_amplitude`, recompute normal via `dFdx`/`dFdy` cross product
- Fragment: palette lookup from world accent color + noise-driven luminance
- Uniforms: `u_time`, `u_mouse`, `u_resolution`, `u_amplitude`, `u_freq`, `u_palette`
- Interaction: `u_mouse` drives local displacement well under pointer; `u_time` drives evolving noise

### 3.3 SVG `<feTurbulence>` / `<feDisplacementMap>` fallback (no WebGL)
- `<filter id="turbulence">`: `<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" />` + `<feDisplacementMap scale="20" />`
- Use as CSS `filter: url(#turbulence)` on SVG/HTML content for non-WebGL fallbacks
- Animated via `baseFrequency` driven by `requestAnimationFrame`

### 3.4 Bloom reservation
- Bloom (unreal bloom pass / additive glow) reserved for **dark worlds only** (Obsidian Indigo, Botanical Deep Green, Cyber Phosphor)
- **Never** `#d9ff3f` bloom — that is showcase-accent, forbidden
- Dark-world bloom tint = world accent (e.g. `#6366f1` for Obsidian, `#00ffa3` for Cyber)

---

## §4 Interaction Choreography

| Pattern | Trigger | Easing | Duration | World(s) | Notes |
|---------|---------|--------|----------|----------|-------|
| Hero entrance | mount | expo-out | 1100ms | Obsidian / Swiss | Text + image staggered |
| Image reveal | scroll into view | expo-out | 900ms | Obsidian / Botanical | Clip-path / GLSL displacement wipe |
| Hover lift | pointerenter | spring | 300ms | Bauhaus / Cyber | `translateY(-8px)` + scale 1.02 |
| Click press | pointerdown/up | spring | 150ms | all | Scale 0.96 active state |
| Scroll reveal | IntersectionObserver | expo-out | 800ms | Botanical / Swiss | Stagger 40ms per child |
| Pointer follow | pointermove | spring decay | — | Cyber / Botanical | Follow cursor with decay, clamp to bounds |
| Modal fade | open/close | expo-out | 600ms | all | Backdrop + content |
| Elastic bounce | toggle | spring | 900ms | Cyber / Bauhaus | Overshoot then settle |

All interactions respect `prefers-reduced-motion` (0.01ms) per `tokens.css`.

---

## §5 Category → World Mapping (COMP-001..COMP-216, 14 categories)

| Category | Count | Primary world | Secondary world | Builder |
|----------|-------|---------------|-----------------|---------|
| 01-heroes | 15 | Obsidian Indigo | Swiss Ivory | sub_2 |
| 02-navigation | 15 | Bauhaus Cream | Mineral Stone | sub_2 |
| 03-typography | 15 | Swiss Ivory | Warm Editorial | sub_4 |
| 04-cards | 15 | Mineral Stone | Botanical Deep Green | sub_4 |
| 05-galleries | 15 | Obsidian Indigo | Botanical Deep Green | sub_4 |
| 06-scroll | 15 | Cyber Phosphor | Swiss Ivory | sub_4 |
| 07-buttons | 15 | Bauhaus Cream | Cyber Phosphor | sub_7 |
| 08-data-viz | 15 | Obsidian Indigo | Mineral Stone | sub_7 |
| 09-ecommerce | 15 | Swiss Ivory | Warm Editorial | sub_7 |
| 10-editorial | 15 | Warm Editorial | Swiss Ivory | sub_7 |
| 11-forms | 15 | Bauhaus Cream | Mineral Stone | sub_7 |
| 12-footers | 15 | Mineral Stone | Botanical Deep Green | sub_7 |
| 13-experimental | 15 | Cyber Phosphor | Obsidian Indigo | sub_7 |
| 14-spatial-3d | 21 | Obsidian Indigo | Botanical Deep Green | sub_7 |
| **Total** | **216** | | | |

World assignment rule: each component uses exactly ONE primary world color triple; secondary world only for accent accents (max 15% of pixels). No `#09090b`/`#d9ff3f`.

---

## §6 Award References (visual direction only — never copy code/assets)

Studios referenced for **visual direction & composition only**:
- Lusion — organic fluid motion, botanical palettes, WebGL displacement
- Igloo — material tactility, stone/mineral palettes, brutalist spacing
- Active Theory — dark WebGL (Obsidian Indigo), editorial serif/sans contrast, GLSL shaders
- Obys — museum editorial (Swiss Ivory), grid discipline, vermilion accent
- Rauno — playful physics (Cyber Phosphor), pointer follow, neon accents
- Teenage Engineering — primary color blocks (Bauhaus Cream/Cobalt), bold geometric type

FWA / Awwwards SOTY/SOTD 2023–2024: studied for layout rhythm, scroll choreography, and interaction patterns — **visual direction only**, never reproduce code or assets.

---

## §7 Builder Self-Audit Checklist (pre-submission)

1. [ ] Component uses exactly one visual world (§1), no `#09090b` + `#d9ff3f`
2. [ ] No external images — all visuals via Three.js GLSL / Canvas 2D / procedural SVG
3. [ ] Interactive on instant mount — no `useState('loading')` + `setTimeout`
4. [ ] No hooks after early `return`
5. [ ] `export function COMP_NNN_Name` + `export default`, zero required props
6. [ ] ≥100 lines of component body
7. [ ] Mobile 390px overflow-safe; respects reduced-motion (0.01ms)
8. [ ] Metadata slice `src/registry/entries/{wid}.json`: `accepted: false, total_score: 0`

---

## §8 Cross-Slice Contributions

Shared highlights merged (owned by `sub_1`; coordinate via `sub_1`, do not clobber sibling slices `w2..w6`):

- `docs/DESIGN_INTELLIGENCE.md` — Seven Visual Worlds + easing + GLSL + interaction choreography for all builder squads
- `docs/VISUAL_REFERENCES.md` — Awwwards SOTY/SOTD & FWA Provenance: studio → visual-direction mapping + anti-clone rule

These are consumed by `sub_2` (heroes/navigation), `sub_4` (typography/cards/galleries/scroll), `sub_7` (buttons/data-viz/ecommerce/editorial/forms/footers/experimental/spatial-3d) for COMP-001..COMP-216 authoring.

---

**sub_1_w1 scope complete.** Research blueprint ready for builder consumption. Remaining motion primitives (`src/motion/cursor.ts`, `src/shaders/depth-liquid.glsl`) and components are owned by sibling slices, not sub_1_w1.
