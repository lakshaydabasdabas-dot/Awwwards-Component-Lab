# DESIGN_INTELLIGENCE — Shared Visual Intelligence for Builder Squads

**Consumers:** `sub_2` (heroes/navigation), `sub_4` (typography/cards/galleries/scroll), `sub_7` (buttons/data-viz/ecommerce/editorial/forms/footers/experimental/spatial-3d)
**Source of truth:** `src/styles/tokens.css` + `docs/research/sub_1_w1.md`
**Rule:** Components must NOT clone showcase chrome `#09090b` + `#d9ff3f`

---

## Seven Visual Worlds (exact tokens from `src/styles/tokens.css`)

| World | bg | ink | accent | Studio direction | Best categories |
|-------|-----|-----|--------|------------------|-----------------|
| Swiss Ivory | `#f5f3ee` | `#111111` | `#ff3b00` | Obys museum editorial | heroes, typography, editorial |
| Warm Editorial Bone | `#f6f1e7` | `#1a1715` | `#8b2635` | Active Theory editorial | editorial, ecommerce, cards |
| Obsidian Indigo GLSL | `#06070a` | `#f4f4f0` | `#6366f1` | Active Theory dark WebGL | galleries, data-viz, experimental, spatial-3d |
| Botanical Deep Green | `#0b1712` | `#e8efea` | `#8fd694` | Lusion organic fluid | cards, footers, spatial-3d, galleries |
| Mineral Stone | `#eae8e3` | `#141413` | `#c85a32` | Igloo material tactility | navigation, cards, data-viz, footers, forms |
| Cyber Phosphor | `#030a07` | `#b8ffe1` | `#00ffa3` | Rauno playful physics | scroll, buttons, experimental |
| Bauhaus Cream/Cobalt | `#fffdf7` | `#141414` | `#2563eb` | Teenage Engineering primary | navigation, buttons, forms, experimental |

Each component: exactly ONE world color triple. Accent ≤15% of pixels. Zero `#09090b`/`#d9ff3f`.

---

## Easing & Spring Constants (`src/styles/tokens.css`)

- `--ease-expo: cubic-bezier(0.22, 1, 0.36, 1)` — hero/page reveals
- `--ease-spring: cubic-bezier(0.16, 1, 0.3, 1)` — hover lifts, elastic bounces
- Reduced-motion: all animations/transitions `0.01ms` (respect `prefers-reduced-motion`)

Interaction durations: hero entrance 1100ms, hover lift 300ms, modal fade 600ms, staggered reveal 700ms+60ms, elastic bounce 900ms, scroll reveal 800ms+40ms, click press 150ms, image reveal 900ms+50ms.

---

## GLSL Techniques (implementation-ready)

- Simplex + FBM noise (see `docs/research/sub_1_w1.md` §3.1)
- Displacement plane: `PlaneGeometry(1,1,128,128)` + `ShaderMaterial`, `u_time`/`u_mouse`/`u_amplitude`/`u_freq`
- SVG `<feTurbulence>`/`<feDisplacementMap>` fallback for non-WebGL
- Bloom reserved for dark worlds only (Obsidian, Botanical, Cyber); never `#d9ff3f`

---

## Interaction Choreography

Hero entrance (expo-out 1100ms) → image reveal (expo-out 900ms) → hover lift (spring 300ms) → click press (spring 150ms) → scroll reveal (expo-out 800ms+40ms) → pointer follow (spring decay) → modal fade (expo-out 600ms). All respect reduced-motion.

---

## Category → World Mapping (COMP-001..COMP-216)

heroes→Obsidian/Swiss; navigation→Bauhaus/Mineral; typography→Swiss/Warm Editorial; cards→Mineral/Botanical; galleries→Obsidian/Botanical; scroll→Cyber/Swiss; buttons→Bauhaus/Cyber; data-viz→Obsidian/Mineral; ecommerce→Swiss/Warm Editorial; editorial→Warm Editorial/Swiss; forms→Bauhaus/Mineral; footers→Mineral/Botanical; experimental→Cyber/Obsidian; spatial-3d→Obsidian/Botanical.

---

## Builder Self-Audit (pre-submission)

1 world only · no `#09090b`+`#d9ff3f` · no external images · instant mount (no loading/setTimeout) · no hooks after early return · `export function COMP_NNN_Name` + default, zero required props · ≥100 lines · mobile 390px safe · reduced-motion respected · metadata slice `accepted: false, total_score: 0`
