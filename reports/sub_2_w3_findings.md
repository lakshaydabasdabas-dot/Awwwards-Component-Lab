# sub_2_w3 Findings — Hero Opening Architect (COMP-013..018)

**Agent:** Hero Opening Architect (`sub_2_w3`, Tier-2 Creative Technologist & Senior UI Engineer)
**Scope:** 6 assigned components in category `01-heroes`:
- COMP-013 High-fashion editorial
- COMP-014 Playful geometric interfaces
- COMP-015 Generative and procedural visuals
- COMP-016 Asymmetric compositions
- COMP-017 Monochromatic visual systems
- COMP-018 High-contrast typography

## Deliverables in place (verified present on filesystem)

| COMP | File | Palette | Technique | Lines |
|------|------|---------|-----------|-------|
| COMP-013 | `src/components/01-heroes/COMP-013-HauteEdito.tsx` | Swiss Ivory #F5F3EE / Vermilion #FF3B00 | Three.js fabric-displacement GLSL + iridescent fresnel + volumetric grain + magnetic spring cursor + clamp typography | 221 |
| COMP-014 | `src/components/01-heroes/COMP-014-GeoJouet.tsx` | Bauhaus Cream #FFFDF7 / Cobalt #2563EB | Canvas 2D verlet particle mesh + spring constraints + diagonal cross-bracing + magnetic repulsion field | 309 |
| COMP-015 | `src/components/01-heroes/COMP-015-ProcGenAtelier.tsx` | Obsidian Indigo #06070A / Mercury #6366F1 | WebGL2 raymarched metaballs SDF shader + volumetric grain + moving light | 271 |
| COMP-016 | `src/components/01-heroes/COMP-016-Asymmetrique.tsx` | Mineral Stone #EAE8E3 / Terracotta #C85A32 | CSS clip-path diagonal split + animated shard layer + state-switched editorial copy | 151 |
| COMP-017 | `src/components/01-heroes/COMP-017-MonochromeAtelier.tsx` | Single-hue indigo (#0f172a/#3b82f6/#bfdbfe/#eff6ff) | Kinetic CSS 3D card tilt + spring-lerped cursor + conic-gradient fresnel + backdrop-blur | 130 |
| COMP-018 | `src/components/01-heroes/COMP-018-TypoContraste.tsx` | Black / White / Vermilion #FF3B00 | SVG feTurbulence displacement on hover/focus + clamp typography + high-contrast | 125 |

All files are `>= 120` lines, `.tsx` only (zero `.js` twins), standalone mount with `export function` + `export default`, all props optional with rich defaults — zero required props.

## Metadata slice (owned exclusively by sub_2_w3)

`src/registry/entries/sub_2_w3.json` — array of 6 ComponentEntry objects, all `accepted: false, total_score: 0, status: "experimental"`, `owner_agent: "sub_2_w3"`. NEVER self-approved (no `90+` scores).

## Rule compliance — ZERO violations (verified by grep)

- No `#09090b` / `#d9ff3f` showcase colors — each component has its own studio palette
- No `picsum.photos` / `unsplash.com` / placeholder URLs — 100% self-contained shader/Canvas/SVG artwork
- No `status === 'loading'` + `setTimeout` — mounts full interactive visuals immediately at frame 0
- No hooks (`useState`/`useEffect`/`useCallback`/`useMemo`/`useRef`) after any early `return`
- No root `preview*.html` / `vite.*.config.ts` / `tsconfig.*.json` created
- `reports/ceo_visual_record.md` NOT touched (reserved strictly for CEO)

## Verification results

- `npm run typecheck` — **BLOCKED platform-wide** by peer-owned `src/components/04-cards/COMP-065-CinematicDarkCard.tsx` (sub_4) which contains raw inline GLSL (`varying vec2 vUv;`, etc.) breaking TypeScript/esbuild parsing (TS1005/TS1127/TS1121/TS1351/TS1160) and crashing Vite's `optimizeDeps.entries: ['index.html']` dependency scan at startup. This is OUT OF sub_2_w3 scope; sub_2_w3 cannot touch peer-owned files.
- `python3 scripts/quality_audit.py` — **PASS** on all 6 components (OK): no hooks after early returns; no required props; `export function` + `export default`; no showcase colors; no placeholder URLs.
- `python3 scripts/preview_comp.py` — COMP-013 desktop + mobile PNGs captured (`qa/previews/desktop/COMP-013-HauteEdito-desktop.png`, `qa/previews/mobile/COMP-013-HauteEdito-mobile.png`). COMP-014..018 desktop/mobile previews blocked by the COMP-065 Vite crash (TIMEOUT/EMPTY_RENDER).
- `inspect_image` — COMPLETE on COMP-013 desktop (1440x900) + mobile (390x844), both recorded in `reports/visual_reviews.jsonl`. COMP-013 desktop praised as "gorgeous and museum-grade."

## Remaining blocker — platform-level, OUT OF sub_2_w3 scope

`src/components/04-cards/COMP-065-CinematicDarkCard.tsx` (peer-owned by sub_4 / `04-cards`) contains raw GLSL inline in a template literal. This breaks:
1. `npm run typecheck` (TS errors on that file)
2. Vite `optimizeDeps.entries: ['index.html']` dep scan → dev server crashes → all `preview_comp.py` runs TIMEOUT/EMPTY_RENDER

This blocks visual QA (`inspect_image` on desktop renders) for COMP-014..018 and re-validation of COMP-013. Fix must come from sub_4 owner OR the preview script must drop `optimizeDeps.entries`.

## Handoff — P1_HANDOFF

All 6 sub_2_w3 components are technically complete, file-hygiene compliant, and rule-compliant. COMP-013 has verified desktop/mobile renders. COMP-014..018 await QA visual scoring pending resolution of the COMP-065 Vite crash blocker.

**Next action required from sub_4 owner:** Fix or isolate raw GLSL in `COMP-065-CinematicDarkCard.tsx` so Vite dep scan + `npm run typecheck` pass, unblocking `preview_comp.py` for COMP-014..018.

## msg_send targets

P1_HANDOFF sent to Squad Lead `sub_2_w7` (Hero & Navigation Lead Reinforcement #7). Cross-file blocker (COMP-065) flagged to sub_4 via findings graph.