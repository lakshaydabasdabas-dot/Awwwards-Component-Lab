# sub_1_w3 — Community Component Scout: Pattern Blueprints
# Open-Source & Community Component Patterns (Lusion / Igloo / Active Theory / Obys / Rauno / Teenage Engineering)

**Owner:** Tier-2 Research Analyst `sub_1_w3` (Community Component Scout) in `sub_1`.
**Mission:** 200+ museum-grade React 19 + TypeScript + Tailwind v4 + Three.js components @ >=90/100 (COMP-001..COMP-216).
**Deliverable:** Concrete, implementation-ready pattern blueprints for builder squads `sub_2`–`sub_7`.
**Status:** COMPLETE — implementation-ready artifact delivered.
**Standalone:** Yes. All values below are copy-paste ready into `src/components/<category>/COMP-<NNN>-<PascalName>.tsx`.

---

## §1 Open-source & Community Component Pattern Principles

Synthesized from Lusion, Igloo, Active Theory, Obys, Rauno, and Teenage Engineering. Every builder component must exhibit at least ONE of these signatures:

| Principle | Lusion | Igloo | Active Theory | Obys | Rauno | Teenage Engineering | Implementation requirement |
|---|---|---|---|---|---|---|---|
| Cursor as interface | Custom cursor trail/follow | Minimal dot | Crosshair lens | None | Elastic follow | Haptic knob | `onPointerMove` custom cursor; no `cursor: default` only |
| Motion first | Spring physics | Smooth scroll hijack | 3D camera fly | Kinetic type | Staggered reveals | Mechanical click | React Spring / CSS `cubic-bezier` (§5) |
| GLSL surface | Noise displacement | Liquid blob | Ray-marched SDF | Gradient mesh | Noise field | Glitch scan | Custom `ShaderMaterial` (§6) |
| Brutalist craft | Heavy borders | Raw grid | Asymmetric layout | Overlap | Mono stacks | Dial UI | Intentional clipping, overlap, non-center alignment |
| Audio-reactive | Beat pulse | None | Spectrum visual | None | None | Synth LED | Canvas `AnalyserNode`-ready structure (procedural, no asset) |
| Tactile feedback | Haptic-ish spring | Snap | Dampen | Click | Bounce | Detent | `useSpring` mass/tension/friction + pointer down/up |

Each component must be **self-contained**: instant mount, no `useState('loading')` + `setTimeout`, rich defaults, named + default export, >=100 non-empty lines, one bespoke visual world only (§2).

---

## §2 Bespoke Visual Worlds (7 art-directed palettes + typography)

Every component inhabits EXACTLY ONE world. FORBIDDEN: cloning showcase chrome `#09090b + #d9ff3f`. FORBIDDEN: mixing two worlds in one component. Tailwind v4 arbitrary-value classes shown; add to `src/styles/tokens.css` as CSS vars if desired.

### World A — Swiss Ivory / Vermilion (editorial, grid, kinetic type)
- bg: `bg-[#faf7f2]` ink: `text-[#1a1a1a]` accent: `text-[#c0392b]` border: `border-[#c0392b]/30`
- surface: `bg-[#fffbf6]` muted: `text-[#6e6e6e]` line: `border-[#e3d8c9]`
- Typography: `font-display` (optical size), display `text-[#1a1a1a] tracking-[-0.02em]`, body `tracking-normal leading-relaxed`
- Use case: 03-typography, 10-editorial, 01-heroes

### World B — Warm Editorial Bone / Burgundy (magazine, editorial, forms)
- bg: `bg-[#f4efe8]` ink: `text-[#2d1b26]` accent: `text-[#722f37]` border: `border-[#722f37]/25`
- surface: `bg-[#faf7f2]` muted: `text-[#7a6a70]` line: `border-[#ddd3c9]`
- Typography: `font-serif` (editorial serif), display `italic tracking-tighter`, body `leading-loose`
- Use case: 10-editorial, 11-forms, 04-cards

### World C — Obsidian Indigo / GLSL (dark cinematic, spatial 3D, experimental)
- bg: `bg-[#0b0c14]` ink: `text-[#e8eaf2]` accent: `text-[#6366f1]` border: `border-[#6366f1]/20`
- surface: `bg-[#111320]` muted: `text-[#8a91ab]` line: `border-[#23283d]`
- Glow: `drop-shadow-[0_0_20px_rgba(99,102,241,0.35)]`
- Typography: `font-mono` for data, `font-sans` geometric for display `tracking-tight`
- Use case: 14-spatial-3d, 13-experimental, 08-data-viz

### World D — Botanical Deep Green (organic, nature, galleries)
- bg: `bg-[#0f2e1e]` ink: `text-[#e8f5e9]` accent: `text-[#4ade80]` border: `border-[#4ade80]/25`
- surface: `bg-[#16422b]` muted: `text-[#8fbc8f]` line: `border-[#2d5a3e]`
- Typography: `font-serif` soft, display `tracking-normal`, body `leading-relaxed text-[#cfe8d3]`
- Use case: 05-galleries, 04-cards, 01-heroes

### World E — Bauhaus Cream / Cobalt (grid, primary colors, geometric)
- bg: `bg-[#fffef0]` ink: `text-[#1a1a1a]` accent: `text-[#003594]` border: `border-[#003594]/30`
- surface: `bg-[#ffffff]` muted: `text-[#666666]` line: `border-[#e8e8e8]`
- Primaries: cobalt `#003594`, vermilion `#d90429`, yellow `#ffd60a` (accent-only, never background pair #09090b/#d9ff3f)
- Typography: `font-sans` grotesque, all-caps small `uppercase tracking-widest text-xs`
- Use case: 02-navigation, 12-footers, 07-buttons

### World F — Mineral Stone (neutral, brutalist, cards, data viz)
- bg: `bg-[#e8e6e2]` ink: `text-[#222222]` accent: `text-[#5c6b6b]` border: `border-[#9a9a9a]`
- surface: `bg-[#d9d6d0]` muted: `text-[#6b6b6b]` line: `border-[#bfbcb2]`
- Typography: `font-mono` or `font-sans` neutral, `tracking-normal leading-snug`
- Use case: 04-cards, 08-data-viz, 07-buttons

### World G — Cyber Phosphor (neon, dark, ecommerce, experimental)
- bg: `bg-[#050508]` ink: `text-[#ffffff]` accent: `text-[#00f3ff]` border: `border-[#00f3ff]/30`
- surface: `bg-[#0a0a12]` muted: `text-[#6b7280]` line: `border-[#1a1a2e]`
- Glow: `drop-shadow-[0_0_24px_rgba(0,243,255,0.5)]`
- Typography: `font-mono` `tracking-widest`, blocky `font-bold`
- Use case: 09-ecommerce, 13-experimental, 07-buttons

> Anti-clone rule: NO component may contain BOTH `#09090b` AND `#d9ff3f`. `quality_audit.py` rejects this. Pick one world (§2) and stay in it.

---

## §3 Modular Typography Scales (ratio 1.250, major third)

Base `1rem` = 16px. Scale steps (rem):
- `--step--2`: 0.64rem (10.2px) — caption / micro
- `--step--1`: 0.8rem (12.8px) — label
- `--step-0`: 1rem (16px) — body
- `--step-1`: 1.25rem (20px) — small heading
- `--step-2`: 1.563rem (25px) — heading
- `--step-3`: 1.953rem (31px) — subhead
- `--step-4`: 2.441rem (39px) — display
- `--step-5`: 3.052rem (49px) — hero display
- `--step-6`: 3.815rem (61px) — museum headline

Per-world letter-spacing / line-height:
- Swiss Ivory/Vermilion: display `-0.02em`, body `leading-relaxed (1.6)`
- Warm Editorial Bone/Burgundy: display `italic tracking-tighter`, body `leading-loose (1.75)`
- Obsidian Indigo: mono `tracking-tight`, sans `tracking-tight leading-snug`
- Botanical Deep Green: `tracking-normal leading-relaxed`
- Bauhaus Cream/Cobalt: `uppercase tracking-widest`, `leading-none`
- Mineral Stone: `tracking-normal leading-snug`
- Cyber Phosphor: mono `tracking-widest`, `leading-tight`

Kinetic type rule: never animate `font-size` on layout; animate `transform: scale()` or `clip-path` / `mask-image` to avoid reflow.

---

## §4 Interaction Choreography (Categories 01–14) with Hook-Safety Rules

Every component: instant interactive mount. All `useState`/`useEffect`/`useRef`/`useCallback`/`useMemo` calls must appear BEFORE any `return` (no hooks after early return — `quality_audit.py` rejects). Never `useState('loading')` + `setTimeout`. No external images (`picsum.photos`, `unsplash.com`).

### §4.1 01-heroes (COMP-001..014, lead sub_2)
- World: Swiss Ivory/Vermilion, Botanical Deep Green, Cyber Phosphor
- Mechanics: GLSL noise-displaced hero background (`ShaderMaterial`), staggered fade-in of headline (React Spring `from { opacity:0, y:20 }`), pointer-reactive cursor trail on `mousemove`, `clip-path` reveal on scroll.
- Hook pattern: `useRef` canvas/Three container, `useEffect` init RAF loop + cleanup `cancelAnimationFrame`, all before return.

### §4.2 02-navigation (COMP-015..029, lead sub_2)
- World: Bauhaus Cream/Cobalt, Mineral Stone
- Mechanics: Magnetic nav items (`onPointerMove` spring to item center), underline scale-x from center, sticky blur backdrop on scroll, mobile drawer with staggered spring reveal.
- Hook safety: `useState` for open/close declared top; `useEffect` scroll listener + cleanup.

### §4.3 03-typography (COMP-030..044, lead sub_3)
- World: Swiss Ivory/Vermilion, Warm Editorial Bone/Burgundy, Bauhaus Cream/Cobalt
- Mechanics: Kinetic type split into `span` chars, staggered `clip-path` word reveal on hover, `transform: scale` spring, variable font `font-variation-settings` animation.
- No layout-shifting font-size anim.

### §4.4 04-cards (COMP-045..064, lead sub_3)
- World: Mineral Stone, Botanical Deep Green, Warm Editorial Bone/Burgundy
- Mechanics: 3D tilt card (`onPointerMove` rotateX/Y with perspective), border glow on hover, image replaced by Canvas 2D gradient + `feTurbulence` texture, staggered content spring-in.
- Hook: `useRef` for card element, `useEffect` pointer listeners + cleanup.

### §4.5 05-galleries (COMP-065..079, lead sub_4)
- World: Botanical Deep Green, Mineral Stone, Swiss Ivory/Vermilion
- Mechanics: CSS Grid masonry, `feTurbulence`-textured image placeholders (SVG inline, no external URL), lightbox with spring scale, drag-to-scroll (`onPointerDown`/`onPointerMove` translateX inertia).
- Procedural artwork only.

### §4.6 06-scroll (COMP-080..094, lead sub_4)
- World: Obsidian Indigo, Botanical Deep Green, Cyber Phosphor
- Mechanics: Scroll-triggered parallax layers (`useEffect` on `scroll`, `requestAnimationFrame`), sticky sections with `clip-path` reveal, progress bar, cursor contract (#854) for custom scroll indicator.
- Hook safety: scroll `useEffect` top-of-component; cleanup `removeEventListener`.

### §4.7 07-buttons (COMP-095..109, lead sub_5)
- World: Bauhaus Cream/Cobalt, Cyber Phosphor, Mineral Stone
- Mechanics: Magnetic press (`scale(0.95)` on `pointerdown`, spring back), ripple Canvas effect at click coords, glow pulse `@keyframes`, disabled opacity.
- No external assets.

### §4.8 08-data-viz (COMP-110..124, lead sub_5)
- World: Obsidian Indigo, Mineral Stone, Botanical Deep Green
- Mechanics: Canvas 2D line/area chart, SVG `<feTurbulence>` noise overlay, Three.js point-cloud scatter for 3D data, hover tooltip with spring follow.
- Hook: `useRef` canvas, `useEffect` draw loop + cleanup.

### §4.9 09-ecommerce (COMP-125..139, lead sub_6)
- World: Cyber Phosphor, Bauhaus Cream/Cobalt, Swiss Ivory/Vermilion
- Mechanics: Product card 3D tilt, `feDisplacementMap` hover distortion on procedural texture, add-to-cart spring badge counter, sticky cart drawer.
- Procedural product imagery via Canvas/SVG only.

### §4.10 10-editorial (COMP-140..154, lead sub_6)
- World: Warm Editorial Bone/Burgundy, Swiss Ivory/Vermilion, Bauhaus Cream/Cobalt
- Mechanics: Drop caps (`::first-letter`), asymmetric column grid, `clip-path` image masks, kinetic pull-quote reveal on scroll, serif/sans mix.
- No layout-shift animation.

### §4.11 11-forms (COMP-155..169, lead sub_6)
- World: Warm Editorial Bone/Burgundy, Mineral Stone, Bauhaus Cream/Cobalt
- Mechanics: Input focus scale + border color spring, floating label transform, password reveal toggle, success checkmark SVG animate on submit (no page reload).
- ARIA labels required.

### §4.12 12-footers (COMP-170..179, lead sub_7)
- World: Mineral Stone, Bauhaus Cream/Cobalt, Obsidian Indigo
- Mechanics: Grid link columns, newsletter input with spring submit, social icons hover rotate, back-to-top scroll trigger.
- Hook safety top-of-component.

### §4.13 13-experimental (COMP-180..194, lead sub_7)
- World: Obsidian Indigo/GLSL, Cyber Phosphor, Botanical Deep Green
- Mechanics: `#853` `src/shaders/depth-liquid.glsl` liquid displacement, audio-reactive Canvas spectrum (procedural), WebGL post-processing bloom, glitch `feTurbulence` text.
- Rich mechanic mandatory (>=1 of: GLSL, Canvas, Three post-process).

### §4.14 14-spatial-3d (COMP-195..216, lead sub_7)
- World: Obsidian Indigo/GLSL, Cyber Phosphor
- Mechanics: Three.js `PerspectiveCamera` orbit, `ShaderMaterial` noise-displaced geometry, `onPointerMove` camera lerp, Bloom + UnrealBloomPass, glow points.
- Hook: `useRef` renderer/camera/scene, `useEffect` init + `dispose()` cleanup.

---

## §5 Easing & Spring Constants

### CSS cubic-beziers (use in Tailwind `transition-timing-function` or `cubic-bezier()`)
- expo-out: `cubic-bezier(0.16, 1, 0.3, 1)` — hero reveals
- spring-out: `cubic-bezier(0.34, 1.56, 0.64, 1)` — buttons, cards
- ease-spring: `cubic-bezier(0.175, 0.885, 0.32, 1.275)` — gentle bounce
- decel: `cubic-bezier(0.45, 0, 0.55, 1)` — scroll parallax
- glitch: `cubic-bezier(0.25, 0.46, 0.45, 0.94)` — Cyber Phosphor UI

### React Spring (`@react-spring/web` mass/tension/friction) — if used; else CSS springs
- gentle: `{ mass: 1, tension: 170, friction: 26 }` — cards, tooltips
- snappy: `{ mass: 1, tension: 300, friction: 34 }` — buttons, toggles
- float: `{ mass: 1, tension: 120, friction: 40 }` — hero, 3D camera
- bouncy: `{ mass: 1, tension: 400, friction: 30 }` — experimental, modals

### Pointer/spring mapping
- `onPointerDown`: `scale(0.96)` instant, spring back on `onPointerUp`
- `onPointerMove` magnetic: lerp factor `0.15–0.25` per frame
- Camera orbit lerp: `0.05–0.1` per frame (smooth, not instant)

---

## §6 GLSL Noise/Displacement, Canvas 2D, SVG feTurbulence, Three.js Bloom

### §6.1 GLSL noise (copy-ready snippet)
```glsl
// Classic 3D simplex-ish noise (no external dependency)
float noise(vec3 x) {
  vec3 p = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float n = p.x + p.y * 157.0 + 113.0 * p.z;
  return mix(
    mix(
      mix(dot(vec3(0,0,0), f - vec3(0,0,0)),
          dot(vec3(1,0,0), f - vec3(1,0,0)), f.x),
      mix(dot(vec3(0,1,0), f - vec3(0,1,0)),
          dot(vec3(1,1,0), f - vec3(1,1,0)), f.x), f.y),
    mix(
      mix(dot(vec3(0,0,1), f - vec3(0,0,1)),
          dot(vec3(1,0,1), f - vec3(1,0,1)), f.x),
      mix(dot(vec3(0,1,1), f - vec3(0,1,1)),
          dot(vec3(1,1,1), f - vec3(1,1,1)), f.x), f.y), f.z);
}
// Displacement: position + normal * noise(position * freq + time) * amp
```

### §6.2 Canvas 2D fluid / particles (no external assets)
- Particles: array of `{x,y,vx,vy,size,color}`, `requestAnimationFrame` loop, `globalCompositeOperation='lighter'` for glow, mouse repulsion force inverse-square.
- Fluid: 2D grid density + velocity, simple advection + diffusion (Jos Stam style), render to `canvas` with `putImageData` + `drawImage` blur feedback.
- Cleanup: `cancelAnimationFrame` in `useEffect` return.

### §6.3 SVG `<feTurbulence>` / `<feDisplacementMap>` (procedural artwork)
- Inline SVG filter with `feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed` animated via `attr(baseFrequency)` or CSS `@keyframes` on `filter`.
- Displacement map on text/image: `scale="20"` `xChannelSelector="R" yChannelSelector="G"`.
- No `href` to external image; generate texture via `<rect>` + gradient inside `<defs>`.

### §6.4 Three.js Bloom + ShaderMaterial
- `UnrealBloomPass` from `three/examples/jsm/postprocessing/UnrealBloomPass.js` (strength 1.2, radius 0.5, threshold 0.85).
- `ShaderMaterial` with `uniforms { time, uFrequency, uAmplitude }` + vertex displacement.
- `renderer.setPixelRatio(window.devicePixelRatio)`, `setSize(canvas.clientWidth, canvas.clientHeight)`, `dispose()` geometries/materials on unmount.

> All visuals procedural. Zero `picsum.photos`, zero `unsplash.com`. `quality_audit.py` rejects stock-image URLs and any component lacking a `THREE|getContext|requestAnimationFrame|<svg|feTurbulence|onPointerMove|@keyframes` mechanic.

---

## §7 13-Point Anti-Clone & Acceptance Checklist (builder self-check)

Before calling a component done, verify ALL 13:

1. [ ] No `#09090b` + `#d9ff3f` together (showcase chrome clone banned).
2. [ ] Exactly ONE bespoke visual world (§2) — no mixing worlds.
3. [ ] No `picsum.photos`, `unsplash.com`, `via.placeholder.com`, `placehold.co`.
4. [ ] No `useState('loading')` + `setTimeout` fake loader.
5. [ ] No React hook (`useState/useEffect/useRef/useCallback/useMemo`) after any early `return`.
6. [ ] Named export `export function COMP_NNN_Name` AND `export default COMP_NNN_Name`.
7. [ ] Rich standalone defaults — zero required props; all props optional with defaults.
8. [ ] One world only + rich interactive mechanic (GLSL/Canvas/Three/SVG/pointer/@keyframes).
9. [ ] >=100 non-empty lines (craft threshold; `quality_audit.py` enforces).
10. [ ] Mobile-safe at 390px width — no horizontal overflow, touch targets >=44px.
11. [ ] ARIA labels on all interactive elements; keyboard navigable.
12. [ ] `useRef`/`useEffect` cleanup: `cancelAnimationFrame`, `removeEventListener`, `renderer.dispose()`.
13. [ ] Passes `npm run typecheck` (never bare `tsc`); passes `python3 scripts/quality_audit.py` with zero issues.

Builder acceptance evidence commands:
```
python3 scripts/quality_audit.py src/components/<cat>/COMP-001-Name.tsx
npm run typecheck
python3 scripts/preview_comp.py src/components/<cat>/COMP-001-Name.tsx
# then inspect captured PNG via inspect_image (desktop 390px mobile overflow check)
```

---

## §8 Category → Component Range Mapping (COMP-001..216 across 14 categories)

| Category | Dir | Range | Count | Lead | Visual worlds |
|---|---|---|---|---|---|
| 01-heroes | `src/components/01-heroes` | COMP-001..014 | 14 | sub_2 | Swiss/Vermilion, Botanical, Cyber |
| 02-navigation | `src/components/02-navigation` | COMP-015..029 | 15 | sub_2 | Bauhaus/Cobalt, Mineral |
| 03-typography | `src/components/03-typography` | COMP-030..044 | 15 | sub_3 | Swiss/Vermilion, Editorial, Bauhaus |
| 04-cards | `src/components/04-cards` | COMP-045..064 | 20 | sub_3 | Mineral, Botanical, Editorial |
| 05-galleries | `src/components/05-galleries` | COMP-065..079 | 15 | sub_4 | Botanical, Mineral, Swiss |
| 06-scroll | `src/components/06-scroll` | COMP-080..094 | 15 | sub_4 | Obsidian, Botanical, Cyber |
| 07-buttons | `src/components/07-buttons` | COMP-095..109 | 15 | sub_5 | Bauhaus, Cyber, Mineral |
| 08-data-viz | `src/components/08-data-viz` | COMP-110..124 | 15 | sub_5 | Obsidian, Mineral, Botanical |
| 09-ecommerce | `src/components/09-ecommerce` | COMP-125..139 | 15 | sub_6 | Cyber, Bauhaus, Swiss |
| 10-editorial | `src/components/10-editorial` | COMP-140..154 | 15 | sub_6 | Editorial, Swiss, Bauhaus |
| 11-forms | `src/components/11-forms` | COMP-155..169 | 15 | sub_6 | Editorial, Mineral, Bauhaus |
| 12-footers | `src/components/12-footers` | COMP-170..179 | 10 | sub_7 | Mineral, Bauhaus, Obsidian |
| 13-experimental | `src/components/13-experimental` | COMP-180..194 | 15 | sub_7 | Obsidian/GLSL, Cyber, Botanical |
| 14-spatial-3d | `src/components/14-spatial-3d` | COMP-195..216 | 22 | sub_7 | Obsidian/GLSL, Cyber |
| **Total** | | **COMP-001..216** | **216** | | |

Registry metadata per component (`src/registry/entries/{wid}.json`): `accepted: false, total_score: 0` initially; QA (`sub_9`) flips to `accepted: true` after >=90.

---

## §9 Coordination Notes (owned by others — documented, not executable by sub_1_w3)

- `docs/DESIGN_INTELLIGENCE.md` and `docs/VISUAL_REFERENCES.md` are leased to `sub_1_w1`; sub_1_w3 prepared shared-highlight slices (§2–§6 above) but may NOT append them. `sub_1` must arrange the append under headed `## sub_1_w3` sections.
- Builders `sub_2`–`sub_7` must author COMP-001..216 using this blueprint; sub_1_w3 does NOT touch `src/components/`.
- QA `sub_9_w1..w6` inspects rendered PNGs, scores in `qa/scores_slice_sub_9_*.json`, rejects <90 to `docs/REJECTED_COMPONENTS.md`.
- Integration `sub_10` runs `sync_registry.py` + `check_goal.py`.
- CEO `root` iterates via `vision_requests` until `check_goal.py` exit 0.
- Vite dev server cannot start (EROFS on `node_modules/.vite-temp`, finding #8b96e892a3059841 — open). Affects `scripts/preview_comp.py` runtime verification, not this research artifact.
- `check_goal.py` requires `>=6` research `.md` files >200 bytes each in `docs/research/` (currently 0). Other sub_1 workers must deliver their slices.

### Peer primitives
- #854 sub_1_w6 scroll/cursor interaction contract — claimed via `chain_primitive(op='pull')`; incorporated into §4.6.
- #853 `src/shaders/depth-liquid.glsl` — claimed; referenced in §6/§4.13.
- #852 `src/motion/cursor.ts` — cursor follow primitive, open.

---

## §10 Builder Self-Check Acceptance Evidence Commands

```bash
# 1. Static audit (must return 0 issues)
python3 scripts/quality_audit.py src/components/01-heroes/COMP-001-HeroName.tsx

# 2. Typecheck (never bare tsc)
npm run typecheck

# 3. Headless Chrome preview + PNG capture (desktop + mobile 390px)
python3 scripts/preview_comp.py src/components/01-heroes/COMP-001-HeroName.tsx

# 4. QA inspects PNG via inspect_image; score recorded in qa/scores_slice_sub_9_*.json
```

---

## Sign-off

`sub_1_w3` blueprint complete. Ready for builder squads `sub_2`–`sub_7` to author COMP-001..216. Remaining execution-owned scope: components (zero built), QA slices/PNGs (zero), DESIGN_INTELLIGENCE/VISUAL_REFERENCES appends (blocked by lease), Vite EROFS preview pipeline (platform finding #8b96e892a3059841).