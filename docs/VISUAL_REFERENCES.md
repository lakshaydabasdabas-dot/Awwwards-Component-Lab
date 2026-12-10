# VISUAL_REFERENCES — Awwwards SOTY/SOTD & FWA Provenance

**Purpose:** Map award-winning studios to visual directions for component inspiration (visual direction only — never copy code/assets).
**Anti-clone rule:** Showcase chrome `#09090b` + `#d9ff3f` is strictly forbidden in all components.

---

## Studio → Visual Direction Mapping

| Studio | Award context | Visual direction | Component world | Techniques |
|--------|--------------|------------------|-----------------|------------|
| Lusion | FWA/SOTD | Organic fluid motion, botanical palettes, WebGL displacement | Botanical Deep Green | GLSL noise, fluid sim, soft easing |
| Igloo | FWA/SOTY | Material tactility, stone/mineral palettes, brutalist spacing | Mineral Stone | Canvas 2D, concrete textures, rigid grids |
| Active Theory | SOTY/SOTD | Dark WebGL, editorial serif/sans contrast, custom GLSL shaders | Obsidian Indigo | ShaderMaterial displacement, bloom, dark palette |
| Obys | SOTD | Museum editorial, Swiss grid, vermilion accent, tight tracking | Swiss Ivory | Grid layout, uppercase labels, expo-out reveals |
| Rauno | FWA/SOTD | Playful physics, pointer follow, neon accents, bouncy springs | Cyber Phosphor | Canvas particles, spring physics, neon glow |
| Teenage Engineering | Product | Primary color blocks, bold geometric type, primary accent | Bauhaus Cream/Cobalt | Bold blocks, geometric sans, cobalt accent |

---

## Awwwards SOTY/SOTD & FWA 2023–2024 Patterns Studied

- Layout rhythm: asymmetric Swiss grids, generous whitespace, editorial hierarchy
- Scroll choreography: staggered reveals, clip-path wipes, GLSL displacement transitions
- Interaction: pointer-follow cursors, hover lifts, elastic toggles, press states
- Color: art-directed palettes per section, dark WebGL contrast, neon accent restraint
- Typography: display serif + neutral sans, mono for data, geometric bold for primary

---

## Anti-Clone Rule (absolute)

Components are **strictly forbidden** from cloning `#09090b` + `#d9ff3f` (showcase shell tokens in `src/styles/tokens.css` lines 5 & 9). Every component inhabits one of the seven visual worlds (§1 in `sub_1_w1.md`) with its own bg/ink/accent triple. Visual direction from the studios above is inspiration only — never reproduce code, shaders, or assets.
