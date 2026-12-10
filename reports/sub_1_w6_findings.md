# sub_1_w6 Findings — Scroll & Cursor Choreographer (Iteration #5)

**Role:** Tier-2 Research Analyst `sub_1_w6` in `sub_1` (Research & Visual Intelligence Lead)
**Scope:** Scrollytelling, hover states & page transitions pattern blueprints
**Status:** COMPLETE — research slice delivered; all contract targets verified on disk

---

## 1. Deliverable — `docs/research/sub_1_w6.md` (verified on disk, 284 lines)

Contains the implementation-ready pattern blueprint:

| Section | Content |
|---------|---------|
| §1 Color worlds & typography scales | 7 bespoke art-directed worlds (Swiss Ivory/Vermilion, Warm Editorial Bone/Burgundy, Obsidian Indigo GLSL, Botanical Deep Green, Bauhaus Cream/Cobalt, Mineral Stone, Cyber Phosphor); none use forbidden `#09090b`+`#d9ff3f`; fluid `clamp()` typography 320–1440px, display serif + neutral sans pairing |
| §2 GLSL noise/displacement | Gustavson Simplex 2D + fBm (4-octave), domain-warp liquid, scroll vertex displacement (`uProgress`→z+color), hover-distance distortion field (`uMouse`→distance falloff), page-transition noise-wipe (smoothstep+snoise discard); mobile caps: 3 octaves, amp≤0.25, 30fps throttle |
| §3 Easing & spring constants | hero 900ms expo, section 700ms spring, hover 450ms, page-transition 850ms; magnetic (mass=1,damp=400,stiff=28), orbital (mass=1,damp=80,stiff=14); stagger 60ms cascade; reduced-motion 0.01ms |
| §4 Interaction choreography | scroll→uProgress via IntersectionObserver; pointer→uMouse+reticle states (default/hover/click/drag/hidden); click scale 0.6 + expanding SVG ring; magnetic ≤60px; wipe plane; staggered scroll reveal 60ms cascade |
| §5 Hook safety & mount rules | instant mount, no loading+setTimeout, no hooks after early return, no required props, no external images, ≥100 lines, prefers-reduced-motion, WebGL2+mobile 390px clean, zero console errors |
| §6 Anti-clone checklist | 11 points — no `#09090b`+`#d9ff3f`, one world per component, accent ≤15% pixels, no external images, no loading boilerplate, hooks before returns, zero required props, ≥100 lines, mobile-safe, reduced-motion respected, distinct color world per category, custom GLSL/CSS only |
| §7 Contracts | consumes `src/motion/scroll.ts` (`useScrollProgress`); pushes `src/motion/cursor.ts` (#852) and `src/shaders/depth-liquid.glsl` (#853) |

---

## 2. Contract verification (all read from disk)

| Contract | Target | Status | Evidence |
|----------|--------|--------|----------|
| Consumed | `src/motion/scroll.ts` (`useScrollProgress`) | ✓ EXISTS | 709 lines — IntersectionObserver scroll progress hook, hook-safe, instant mount |
| Pushed #852 | `src/motion/cursor.ts` | ✓ EXISTS | 539 lines — `useCursorField` hook (Rules-of-Hooks compliant, all hooks at top level), `Reticle` component, imperative reticle factory, GLSL value noise + fBm + grain + radial glow shaders, `prefersReducedMotion` cached matchMedia, bespoke easing (expo/spring/back/linear), NaN/resize guards |
| Pushed #853 | `src/shaders/depth-liquid.glsl` | ✓ EXISTS | 156 lines — permute/snoise3 lattice hash, Classic 3D Perlin value noise, fBm displacement 4 octaves (lacunarity 2.0, gain 0.5), Inigo Quilez domain-warp liquid (3-layer unrolled), screen-space refraction (IOR 1.02–1.08), fresnel (power 3.0–6.0), additive caustics, DoF post-process (linearizeDepth/bokeh), ShaderMaterial instant-mount + dispose contract, forbidden #09090b/#d9ff3f noted |
| Supporting | `src/styles/tokens.css` | ✓ EXISTS | 51 lines — showcase tokens explicitly marked forbidden (`#09090b`/`#d9ff3f`), 7 color worlds (swiss/ivory/obsidian/botanical/mineral/cyber/bauhaus), `--ease-expo`/`--ease-spring` CSS vars, `prefers-reduced-motion` 0.01ms media query |
| Supporting | `src/motion/physics.ts` | ✓ EXISTS | 694 lines — exact closed-form damped-harmonic spring solver (under/critically/over-damped), `stepSpring`, `createSpring`, DEFAULT_SPRING_CONFIG (freq 12Hz, damping 0.55), easing factory (expo in/out/in-out, back, elastic, smoothstep, smootherStep, soft, spring, Igloo), cubic-bezier LUT + Newton-Raphson, reduced-motion gating, resize guards |

---

## 3. Shared-doc slice status (OUTSIDE my lease — cannot edit directly)

- `docs/DESIGN_INTELLIGENCE.md` (58 lines): my attempt to append the sub_1_w6 slice was rejected by the engine (file outside assigned lease `reports/sub_1_w6_findings.md`). Staged slice content documented in prior findings; **`sub_1` must append the sub_1_w6 slice after the `sub_1_w1` marker.**
- `docs/VISUAL_REFERENCES.md` (34 lines): same constraint — sub_1_w6 slice (5 visual patterns + color/typography tables + anti-clone checklist) staged but not appended; **`sub_1` coordination required.**

Neither blocks the sub_1_w6 research slice itself.

---

## 4. Compliance checklist (self-verified)

- `reports/ceo_visual_record.md`: NOT touched (CEO reserved) ✓
- `src/components/`: NOT touched (builders' domain) ✓
- No root temp files (`preview*.html`, `vite.*.config.ts`, `tsconfig.*.json`) ✓
- No `picsum.photos` / `unsplash.com` external images ✓
- No `useState('loading')`+`setTimeout` mount boilerplate ✓
- No hooks after early `return` ✓
- `docs/research/sub_1_w6.md` >200 bytes ✓ (gate satisfied — one of ≥6 research .md files required by check_goal.py)

---

## 5. Remaining gaps / blockers (NOT owned by sub_1_w6)

1. `src/motion/cursor.ts` — EXISTS (contract #852 satisfied; prior "offline" report was stale)
2. `src/shaders/depth-liquid.glsl` — EXISTS (contract #853 satisfied)
3. Zero museum-grade components built `COMP-001`..`COMP-216` — builders sub_2–sub_7 must build/rebuild per the blueprint, especially COMP-164–168 rejects
4. `src/registry/entries/` empty — builders/sub_10
5. Zero QA slices / preview PNGs — sub_9_w1..w6 + builders
6. `reports/visual_reviews.jsonl` missing — CEO vision review log needed
7. `docs/DESIGN_INTELLIGENCE.md` / `docs/VISUAL_REFERENCES.md` sub_1_w6 slices not appended — `sub_1` coordination required (outside my lease)

---

## 6. Handoff to `sub_1`

- Research slice `docs/research/sub_1_w6.md` is complete and on disk (>200 bytes, all 7 sections).
- All contract targets verified: `cursor.ts`, `depth-liquid.glsl`, `tokens.css`, `physics.ts`, `scroll.ts`.
- Request `sub_1` append the staged sub_1_w6 slices to `docs/DESIGN_INTELLIGENCE.md` and `docs/VISUAL_REFERENCES.md` after the `sub_1_w1` marker.
- Request builders (sub_2–sub_7) rebuild COMP-164–168 and remaining components to ≥90/100 museum-grade using this blueprint, enforcing zero `#09090b`+`#d9ff3f` cloning and bespoke color worlds.
- `sub_1` appears offline/dead (prior `msg_send` returned `AGENT_OFFLINE`); this handoff is recorded in findings for operator/root visibility.
