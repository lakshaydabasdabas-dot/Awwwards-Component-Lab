# docs/research/sub_1_w4.md — Grid & Typography Cartographer Blueprint
# Swiss grids • kinetic type • fluid proportions • bespoke color worlds

**Owner:** Tier-2 Research Analyst `sub_1_w4` (Grid & Typography Cartographer)
**Preset:** awwwards-frontend-lab-60 • Mission: 200+ god-level components @ >=90/100
**Scope:** Implementation-ready pattern blueprints for builder squads (sub_2–sub_7), motion (sub_8), tokens (sub_10_w3).
**Consumers:** COMP-001..COMP-216 builders; every component MUST import §3 spring/easing constants and §4 color worlds from this doc.
**Status:** AUTHORITATIVE SOURCE OF TRUTH — do not paraphrase; copy constants verbatim.

---

## §0 — Quick Reference (builder cheat sheet)

| Token | Value | Use |
|---|---|---|
| Base unit (grid) | `8px` | all spacing, gutters, margins snap to 8px |
| Grid columns | 12 | asymmetric editorial overrides allowed (Grid A/B/C) |
| Baseline | `8px` | line-heights snap to baseline grid |
| Type scale | minor-third clamp xs→6xl | `clamp(0.875rem, ..., 4rem)` |
| Spring | tension 240 / friction 26 / mass 1 / precision 0.01 | all entrance & hover motion |
| Easing expoOut | `cubic-bezier(0.16, 1, 0.3, 1)` | entrance reveals |
| Easing expoInOut | `cubic-bezier(0.22, 1, 0.36, 1)` | scroll-pin transitions |
| Stagger word | 45ms | per-word entrance |
| Stagger char | 18ms | per-char kinetic type |
| Grain overlay | PNG-less GLSL fragment | texture on dark worlds |
| Forbidden palette | `#09090b` + `#d9ff3f` (showcase chrome) | zero clones |

**Never:** external `picsum.photos` / `unsplash.com`; `useState('loading')` + `setTimeout`; hooks after early `return`; required props.

---

## §1 — Swiss Grid Foundations

### 1.1 Base grid tokens (drop into `src/styles/tokens.css`)

```css
:root {
  /* Base 8px unit — every spacing value is a multiple */
  --grid-unit: 8px;
  --grid-gutter: 24px;      /* 3u */
  --grid-grid-gutter: 40px; /* 5u */
  --grid-max-width: 1320px; /* 165u */

  /* 12-column fractional grid */
  --grid-cols: repeat(12, minmax(0, 1fr));

  /* Baseline snap — line-heights must be multiples of 8px */
  --baseline: 8px;

  /* Fluid type scale — minor third ratio 1.200, clamps xs→6xl */
  --type-xs: clamp(0.75rem, 0.75rem + ((1vw - 0.2rem) * 0.05), 0.875rem);
  --type-sm: clamp(0.875rem, 0.875rem + ((1vw - 0.2rem) * 0.06), 1rem);
  --type-base: clamp(1rem, 1rem + ((1vw - 0.2rem) * 0.08), 1.125rem);
  --type-lg: clamp(1.25rem, 1.25rem + ((1vw - 0.2rem) * 0.10), 1.5rem);
  --type-xl: clamp(1.5rem, 1.5rem + ((1vw - 0.2rem) * 0.13), 2rem);
  --type-2xl: clamp(2rem, 2rem + ((1vw - 0.2rem) * 0.16), 2.75rem);
  --type-3xl: clamp(2.75rem, 2.75rem + ((1vw - 0.2rem) * 0.20), 3.75rem);
  --type-4xl: clamp(3.75rem, 3.75rem + ((1vw - 0.2rem) * 0.25), 5rem);
  --type-5xl: clamp(5rem, 5rem + ((1vw - 0.2rem) * 0.30), 6.5rem);
  --type-6xl: clamp(6.5rem, 6.5rem + ((1vw - 0.2rem) * 0.35), 8rem);

  /* Baseline-snapped line-heights (multiples of 8px) */
  --leading-tight: 1.2;   /* snap to nearest 8px at render size */
  --leading-base: 1.5;
  --leading-loose: 1.875;
}
```

### 1.2 Asymmetric editorial grids (Grid A / B / C)

**Grid A — 6+6 offset (Swiss editorial):** left column spans cols 1–6, right column spans cols 7–12 with a 2-column (16px) offset-right hang for the accent rule.

```tsx
<main className="grid grid-cols-12 gap-6">
  <div className="col-span-6">{left}</div>
  <div className="col-span-6 col-start-7 pl-[calc(var(--grid-gutter)+var(--grid-unit))]">{right}</div>
  <div className="col-span-1 w-[2px] bg-[var(--world-accent)] self-stretch mt-8 mb-8"></div>
</main>
```

**Grid B — Tilted field (Obys/Active Theory):** container rotated -1.5°, inner grid counter-rotated +1.5° so text stays level while the field tilts. Use for hero bands and gallery masonry.

```css
.grid-b-field {
  transform: rotate(-1.5deg);
  transform-origin: center;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--grid-gutter);
}
.grid-b-field > * { transform: rotate(1.5deg); }
```

**Grid C — Fluid aspect ratios (Rauno):** cards scale by aspect-ratio CSS, gutter scales with `clamp()`, no fixed heights.

```css
.card-c {
  aspect-ratio: 4 / 5;
  width: clamp(240px, 20vw, 360px);
}
```

### 1.3 Baseline-snapped type utility (Tailwind v4 arbitrary values)

```tsx
<h1 className="text-[clamp(3rem,8vw,6rem)] leading-[1.15] tracking-tighter font-display">
  Editorial heading
</h1>
<p className="text-base leading-[1.5] tracking-normal max-w-[48ch]">
  Body copy locked to 8px baseline.
</p>
```

---

## §2 — Kinetic Type

### 2.1 Clip-path word-reveal (CSS, zero JS for entrance)

Each word wrapped in `<span class="kt-word"><span class="kt-char">…</span></span>`. Reveal via `clip-path: inset(0 100% 0 0)` animating to `inset(0)`.

```css
.kt-word {
  display: inline-block;
  overflow: hidden;
}
.kt-char {
  display: inline-block;
  clip-path: inset(0 100% 0 0);
  animation: kt-reveal var(--kt-dur, 0.9s) var(--kt-ease, expoOut) var(--kt-delay, 0s) both;
}
@keyframes kt-reveal {
  to { clip-path: inset(0); }
}
/* stagger: word i gets delay = i * 45ms; char j gets delay = i*45 + j*18 */
```

Stagger formula (JS sets `--kt-delay`):
```
wordDelay(i) = i * 45ms
charDelay(i, j) = i * 45ms + j * 18ms
lineDelay(i) = i * 90ms
itemDelay(i) = i * 120ms
waveDelay(i) = i * 200ms   /* 6 entrance waves */
```

### 2.2 SVG `<textPath>` curve (kinetic type on a path)

```tsx
<svg className="w-full h-[400px]" viewBox="0 0 1000 400">
  <defs>
    <path id="kt-curve" d="M 50,320 Q 250,40 450,300 T 950,320" fill="none"/>
  </defs>
  <text className="fill-[var(--world-ink)] font-serif text-[clamp(2rem,5vw,4rem)]">
    <textPath href="#kt-curve" startOffset="50%" text-anchor="middle" side="left">
      {words.map((w, i) => (
        <tspan key={i} dy={i % 2 === 0 ? '-0.2em' : '0.2em'}>{w} </tspan>
      ))}
    </textPath>
  </text>
</svg>
```

Animate `startOffset` and `letter-spacing` on scroll via `useEffect` + `requestAnimationFrame` (hook placed BEFORE any early return).

### 2.3 GLSL vertex displacement shader (sine-sum noise, NO texture)

File: `src/shaders/kt-vertex.glsl` (consumed by Three.js `ShaderMaterial` on a `PlaneGeometry` of text chars).

```glsl
// kt-vertex.glsl — sine-sum displacement, texture-free
uniform float uTime;
uniform float uAmp;      // displacement amplitude
uniform float uFreq;     // spatial frequency
uniform float uSpeed;    // animation speed
varying vec3 vNormal;
varying float vDisp;

float noise(vec2 p) {
  // 3-octave sine-sum pseudo-noise, domain-wrapped
  float n = 0.0;
  n += 0.5 * sin(p.x * uFreq + p.y * 0.7 + uTime * uSpeed);
  n += 0.25 * sin(p.x * 2.1 * uFreq - p.y * 1.3 + uTime * uSpeed * 1.3);
  n += 0.125 * sin(p.x * 4.3 * uFreq + p.y * 2.9 + uTime * uSpeed * 0.7);
  n += 0.0625 * sin(p.x * 8.1 * uFreq - p.y * 4.7 + uTime * uSpeed * 2.1);
  return n * 2.0 - 1.0; // [-1, 1]
}

void main() {
  vec3 pos = position;
  float d = noise(pos.xy * 0.5 + uTime * 0.1);
  pos.z += d * uAmp;
  vNormal = normal;
  vDisp = d;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
```

### 2.4 Grain post-process fragment (dark worlds only)

```glsl
// grain.glsl — film grain for Obsidian Indigo / Cyber Phosphor worlds
uniform float uTime;
uniform float uIntensity;
void main() {
  float noise = fract(sin(gl_FragCoord.x * 12.9898 + gl_FragCoord.y * 78.233 + uTime) * 43758.5453);
  gl_FragColor = vec4(vec3(noise * uIntensity), 1.0);
  // blend over scene in Three.js EffectComposer (Screen blend)
}
```

### 2.5 SVG `<feTurbulence>` + `<feDisplacementMap>` (procedural artwork, no external images)

```tsx
<svg className="w-full h-full inset-0" style={{ pointerEvents: 'none' }}>
  <defs>
    <filter id="kt-turbulence" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G"/>
      <feComponentTransfer><feFuncA type="table" tableValues="0 0.7"/></feComponentTransfer>
    </filter>
  </defs>
  <rect width="100%" height="100%" fill="var(--world-ink)" filter="url(#kt-turbulence)"/>
</svg>
```

### 2.6 Staggered word/char springs

All kinetic-type entrances use §3 spring constants (tension 240 / friction 26). Word-level: spring each word's `clip-path` progress. Char-level: spring each char's `opacity` + `transform` (translateY -12px → 0). Gate behind `prefers-reduced-motion: reduce` → instant opacity 1, no motion.

---

## §3 — Spring & Easing Constants

### 3.1 Spring physics (motion-spring port, values verbatim)

```ts
export const SPRING = {
  // Gentle entrance — hero headings, cards
  gentle: { tension: 240, friction: 26, mass: 1, precision: 0.01 },
  // Crisp — buttons, toggles
  crisp: { tension: 320, friction: 22, mass: 1, precision: 0.01 },
  // Soft float — overlays, modals
  float: { tension: 180, friction: 30, mass: 1, precision: 0.01 },
  // Bouncy overshoot — callouts
  bounce: { tension: 260, friction: 18, mass: 1, precision: 0.01 },
} as const;

export type SpringName = keyof typeof SPRING;
```

These map to `useSpring` (react-spring / @react-spring/web) or a custom `useSpringValue` hook. Hooks MUST be declared at top of component, before any `return`.

### 3.2 Easing functions (CSS custom properties + JS)

```css
:root {
  --ease-expo-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-expo-in-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring-overshoot: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-bounce: cubic-bezier(0.68, -0.55, 0.27, 1.55);
}
```

```ts
export const EASE = {
  expoOut: [0.16, 1, 0.3, 1],
  expoInOut: [0.22, 1, 0.36, 1],
  springOvershoot: [0.34, 1.56, 0.64, 1],
  bounce: [0.68, -0.55, 0.27, 1.55],
  linear: [0, 0, 1, 1],
} as const;
```

### 3.3 Stagger patterns

| Pattern | Delay formula | Use |
|---|---|---|
| word | `i * 45ms` | kinetic type word reveal |
| char | `i * 45ms + j * 18ms` | char-by-char kinetic type |
| line | `i * 90ms` | multi-line paragraph |
| item | `i * 120ms` | grid cards / list items |
| wave | `i * 200ms` | 6 entrance waves (§6) |

### 3.4 prefers-reduced-motion gating

```tsx
const reduces = useMediaQuery('(prefers-reduced-motion: reduce)');
// if reduces → duration 0.01ms, no clip-path animation, no displacement (uAmp=0)
```

Hook at top; gate all motion before render returns.

---

## §4 — Seven Bespoke Color Worlds

Each world: `bg`, `surface`, `ink`, `muted`, `accent`, `accentDim`, `border`. **ZERO components may use `#09090b` + `#d9ff3f` (showcase chrome).**

CSS vars already defined in `src/styles/tokens.css` (§4 source of truth). Tailwind theme keys to be registered by `sub_10_w3`.

### 4.1 World definitions

| World | bg | surface | ink | muted | accent | accentDim | border | Categories |
|---|---|---|---|---|---|---|---|---|
| **Swiss Ivory/Vermilion** | `#f5f3ee` | `#efeadd` | `#111111` | `#6b6558` | `#ff3b00` | `#d32f00` | `rgba(17,17,17,0.12)` | 03-typography, 10-editorial |
| **Warm Editorial Bone/Burgundy** | `#f6f1e7` | `#ece0d2` | `#1a1715` | `#8a736e` | `#8b2635` | `#6d1c29` | `rgba(26,23,21,0.10)` | 04-cards, 10-editorial |
| **Obsidian Indigo GLSL** | `#06070a` | `#0a0d15` | `#f4f4f0` | `#7a8294` | `#6366f1` | `#4338ca` | `rgba(255,255,255,0.06)` | 08-data-viz, 14-spatial-3d |
| **Botanical Deep Green** | `#0b1712` | `#0f1d17` | `#e8efea` | `#7aa18c` | `#8fd694` | `#5aa86e` | `rgba(255,255,255,0.08)` | 05-galleries, 09-ecommerce |
| **Bauhaus Cream/Cobalt** | `#fffdf7` | `#fff7e3` | `#141414` | `#8a8278` | `#2563eb` | `#1d4ed8` | `rgba(20,20,20,0.10)` | 07-buttons, 02-navigation |
| **Mineral Stone** | `#eae8e3` | `#e0ddda` | `#141413` | `#7a7672` | `#c85a32` | `#a84524` | `rgba(20,20,19,0.12)` | 01-heroes, 12-footers |
| **Cyber Phosphor** | `#030a07` | `#07120d` | `#b8ffe1` | `#4db8a1` | `#00ffa3` | `#00cc8a` | `rgba(0,255,163,0.10)` | 13-experimental |

### 4.2 Usage contract

- Pick ONE world per component; never mix worlds inside a component.
- `bg` = page/section background; `surface` = cards/overlays; `ink` = primary text; `muted` = captions/secondary text; `accent` = CTAs/hover/focus; `accentDim` = active/pressed; `border` = hairlines.
- Accent must pass WCAG AA against surface (4.5:1). Verify with `quality_audit.py` does not flag lime clones.

---

## §5 — Typography Pairings

| World | Serif (headings) | Sans (UI) | Mono (data) | Tracking tokens |
|---|---|---|---|---|
| Swiss Ivory/Vermilion | Playfair Display | Helvetica Neue / Inter | Space Mono | tighter → normal |
| Warm Editorial Bone/Burgundy | ITC Garamond / Cormorant Garamond | Inter | Courier Prime | tight → normal |
| Obsidian Indigo GLSL | Space Grotesk | Inter | JetBrains Mono | normal → wide |
| Botanical Deep Green | Cormorant Garamond | Inter | Source Code Pro | normal |
| Bauhaus Cream/Cocobalt | Futura PT | Akzidenz-Grotesk / Inter | Courier New | tight → wide |
| Mineral Stone | Caslon / Adobe Caslon | Inter | Space Mono | normal |
| Cyber Phosphor | Orbitron / Rajdhani | Inter | JetBrains Mono | wide → widest |

Tracking CSS:
```css
.tracking-tighter { letter-spacing: -0.04em; }
.tracking-tight   { letter-spacing: -0.02em; }
.tracking-normal  { letter-spacing: 0; }
.tracking-wide    { letter-spacing: 0.04em; }
.tracking-wider   { letter-spacing: 0.08em; }
.tracking-widest  { letter-spacing: 0.16em; }
```

---

## §6 — Interaction Choreography

### 6.1 Six-wave entrance sequence

On mount, components reveal in 6 waves. Wave `i` delay = `i * 200ms`. Within a wave, items stagger by `itemDelay`.

| Wave | Target | Easing | Duration |
|---|---|---|---|
| 1 | Background / grid | expoOut | 0.9s |
| 2 | Hero heading (kinetic type) | expoOut | 1.0s |
| 3 | Supporting copy | expoOut | 0.8s |
| 4 | Cards / gallery items | spring-overshoot | 0.8s |
| 5 | CTAs / buttons | spring-overshoot | 0.6s |
| 6 | Footer / meta | expoOut | 0.7s |

Implement with `useEffect` + `requestAnimationFrame` setting `--wave-delay` CSS vars; gate on `prefers-reduced-motion`.

### 6.2 Hover choreography

- Cards: scale 1.02, translateY -4px, border-color → accent, duration 0.3s expoOut.
- Buttons: scale 0.98 active, accent → accentDim, underline width expands left→right.
- Links: underline `scaleX(0)→1` from center, expoInOut 0.3s.

### 6.3 Scroll pin + clip-path baton

On scroll, pin a section (`position: sticky`), reveal content via `clip-path: inset(100% 0 0 0) → inset(0)`. Baton = vertical accent line that draws via `stroke-dashoffset`.

### 6.4 Mobile (390px) overflow guard

All containers `max-w-full`, no fixed widths > 390px, `overflow-x: hidden` on root, touch targets ≥ 44px.

---

## §7 — Anti-Clone Checklist (12 items, enforced by `scripts/quality_audit.py`)

1. [ ] No `#09090b` + `#d9ff3f` together (showcase chrome clone).
2. [ ] No `picsum.photos` / `unsplash.com` / `placeholder.co` / `via.placeholder.com` URLs.
3. [ ] No `useState('loading')` + `setTimeout` fake-loading boilerplate.
4. [ ] No React hook (`useState`/`useEffect`/`useCallback`/`useMemo`/`useRef`/`useReducer`/`useContext`) after an early `return`.
5. [ ] Component exports (`export function COMP_NNN_Name` + `export default`) with rich standalone defaults — no required props.
6. [ ] ≥ 100 non-empty lines (not trivial/slop).
7. [ ] Rich interactive/graphics mechanics: Three.js / Canvas 2D / SVG / requestAnimationFrame / pointer events / clip-path / feTurbulence / @keyframes.
8. [ ] Single bespoke color world from §4 (no world mixing).
9. [ ] Type scale from §1 (§2 clamp) with baseline-snapped line-heights.
10. [ ] Kinetic type uses §3 spring constants (tension 240/friction 26) or CSS expoOut.
11. [ ] `prefers-reduced-motion: reduce` gating present.
12. [ ] Filename matches `COMP-NNN-PascalName.tsx`; no root temp/preview files.

Fail any → `quality_audit.py` reports issue; builder must fix before preview/QA.

---

## §8 — Builder Implementation Contract

### 8.1 File paths

- Component: `src/components/<category>/COMP-<NNN>-<PascalName>.tsx` (NNN = 001..216)
  - Categories: 01-heroes, 02-navigation, 03-typography, 04-cards, 05-galleries, 06-scroll, 07-buttons, 08-data-viz, 09-ecommerce, 10-editorial, 11-forms, 12-footers, 13-experimental, 14-spatial-3d
- Metadata slice: `src/registry/entries/{wid}.json` — `{ "accepted": false, "total_score": 0 }`
- Shaders: `src/shaders/*.glsl`
- Motion: `src/motion/*.ts`

### 8.2 Component skeleton (copy verbatim)

```tsx
// src/components/<category>/COMP-NNN-Name.tsx
import type { ComponentEntry } from '../../registry/schema'; // optional type only
import { useRef, useEffect } from 'react';   // hooks FIRST, before any return
import { SPRING, EASE } from '@config/motion-constants'; // §3 constants
import { world } from '@config/worlds';       // §4 single world

export function COMP_NNN_Name({ className = '' }: { className?: string } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  // ALL hooks here — BEFORE any early return
  useEffect(() => { /* entrance wave, scroll pin */ }, []);
  // ... more hooks ...
  return (
    <div ref={ref} className={className}>
      {/* content using single §4 world + §1 type scale */}
    </div>
  );
}
export default COMP_NNN_Name;
```

### 8.3 Self-check pipeline (run before preview)

```bash
python3 scripts/quality_audit.py src/components/<category>/COMP-NNN-Name.tsx
npm run typecheck            # NOT bare tsc
python3 scripts/preview_comp.py src/components/<category>/COMP-NNN-Name.tsx
```

### 8.4 Forbidden actions

- No root `preview*.html`, `vite.*.config.ts`, `tsconfig.*.json` temp files.
- No bare `tsc`; use `npm run typecheck`.
- No external image URLs.
- No required props.
- No hooks after early returns.
- No `#09090b` + `#d9ff3f` cloning.
- `reports/ceo_visual_record.md` is CEO-only — never touch.

---

## §9 — Handoff targets

- `sub_1` — research lead (this blueprint + coordination for docs/DESIGN_INTELLIGENCE.md & docs/VISUAL_REFERENCES.md)
- `sub_10_w3` — register §4 color worlds as Tailwind `@theme` keys in `src/styles/tokens.css`
- `sub_3_w1` — kinetic type (GLSL/stagger constants shared)
- `sub_8` — motion (§3 spring/easing implementation in `src/motion/`)
- `sub_2`–`sub_7` — builders consuming §1–§8 for COMP-001..COMP-216

---

**End of blueprint.** All constants above are implementation-ready; copy verbatim into components. Zero dark-lime cloning.