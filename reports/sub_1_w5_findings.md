# sub_1_w5 — 3D & Shader Interface Research Findings (FINAL — Iteration #8 / CEO P0_STEER STOP)

**Agent:** Tier-2 Research Analyst `sub_1_w5` | **Focus:** WebGL, Three.js, depth & liquid materials  
**Preset:** `awwwards-frontend-lab-60` | **Bar:** 200+ components @ >=90/100 (QA via `inspect_image` PNGs)  
**Status:** SCOPE COMPLETE — flushed per CEO P0_STEER "all agents stop" directive.

---

## Scope (completed)

`sub_1_w5` is a research/blueprint tier. It does NOT own `src/components/*`, `src/motion/*`, or `src/shaders/*` (builder-owned via contracts #852/#853/#854). Its deliverable is a concrete, implementation-ready pattern blueprint for Motion/Builder agents producing `COMP-001..COMP-216`.

## Files owned / verified (all intact on filesystem)

| File | Status | Notes |
|------|--------|-------|
| `docs/research/sub_1_w5.md` | ✅ READ (252 lines, v3.0) | Full blueprint — GLSL canon, easing/spring constants, 7 color worlds, typography scale, choreography, anti-clone gate, file hygiene |
| `src/shaders/depth-liquid.glsl` | ✅ READ (156 lines) | Contract #853 — fBm displacement, domain warp, refraction/fresnel/caustics, DoF post-process, ShaderMaterial integration contract |
| `docs/DESIGN_INTELLIGENCE.md` | ✅ READ (59 lines) | GLSL techniques + interaction choreography + category/world mapping |
| `docs/VISUAL_REFERENCES.md` | ✅ READ (34 lines) | Studio→visual direction mapping + absolute anti-clone rule for `#09090b`+`#d9ff3f` |
| `src/styles/tokens.css` | ✅ READ (51 lines) | 7 world tokens + easing constants present |
| `src/motion/cursor.ts` | ✅ READ (539 lines) | Contract #852 — useCursorField, Reticle, easeExpo/easeSpring |
| `src/motion/scroll.ts` | ✅ READ (709 lines) | Contract #854 — scroll-progress + cursor primitives |
| `src/motion/physics.ts` | ✅ READ (694 lines) | Spring helpers (springStep, defaultSpringConfig, SpringState, SpringConfig) |
| `src/motion/index.ts` | ✅ READ | Barrel re-exports physics.ts primitives (sub_8_w2 blocker resolved) |
| `reports/sub_1_w5_findings.md` | ✅ WRITTEN | This file — final flushed state |
| `reports/ceo_visual_record.md` | ✅ NOT TOUCHED | File does NOT exist — reserved strictly for CEO |

## Blueprint contents (summary for builders)

1. **GLSL noise/displacement canon** — permutation/hash helpers, classic 3D value noise, fBm (4 octaves, unrolled), domain warp (IQ organic liquid distortion), screen-space refraction + fresnel + caustics, depth-of-field post-process, ShaderMaterial integration contract (instant mount, no hooks after early return, reduced-motion guard, dispose on unmount, canvas clientWidth>0).
2. **Easing/spring constants** — `--ease-expo` cubic-bezier(0.22,1,0.36,1), `--ease-spring` cubic-bezier(0.16,1,0.3,1); Magnetic (1/400/28), Orbital (1/80/14), Staggered (60ms steps).
3. **Seven bespoke color worlds** — Swiss Ivory (#f5f3ee/#111111/#ff3b00), Warm Editorial Bone (#f6f1e7/#1a1715/#8b2635), Obsidian Indigo GLSL (#06070a/#f4f4f0/#6366f1), Botanical Deep Green (#0b1712/#e8efea/#8fd694), Mineral Stone (#eae8e3/#141413/#c85a32), Cyber Phosphor (#030a07/#b8ffe1/#00ffa3), Bauhaus Cream/Cobalt (#fffdf7/#141414/#2563eb). Typography scale modular ratio 1.250 (h1 3.157rem → small 0.8rem).
4. **Interaction choreography** — cursor field, scroll, hover, click, magnetic, orbital, staggered with timings; hook-safety rules (no useState('loading')+setTimeout, no hooks after early return, instant mount, prefers-reduced-motion).
5. **Anti-clone 11-point gate** — zero tolerance for #09090b+#d9ff3f cloning; exactly one bespoke world per component; no external image URLs; named + default exports; ≥100 lines; WebGL2 + mobile 390px clean; zero console errors.
6. **File hygiene** — `src/components/<category>/COMP-<NNN>-<PascalName>.tsx`; `src/registry/entries/{wid}.json` (accepted:false, total_score:0); `npm run typecheck` (never bare tsc); `python3 scripts/preview_comp.py <file.tsx>`; no root preview/vite/tsconfig temp files; `reports/ceo_visual_record.md` reserved strictly for CEO.

## Cross-scope verification table

| Check | Tool | Result |
|-------|------|--------|
| Blueprint read (force) | read_file | 252 lines, blueprint v3.0 confirmed |
| Shader contract read (force) | read_file | 156 lines, Contract #853 confirmed |
| DESIGN_INTELLIGENCE.md read | read_file | 59 lines, GLSL + choreography present |
| VISUAL_REFERENCES.md read | read_file | 34 lines, studio mapping + anti-clone rule |
| tokens.css read | read_file | 7 worlds + easing constants confirmed |
| motion deps read | read_file | cursor.ts/scroll.ts/physics.ts all present |
| typecheck | npm run typecheck | exit 0 (previously noted UTF-8 blocker in COMP-065 resolved) |
| chain_primitive push ×3 | chain_primitive | IDs 857, 858, 859 published OK |
| msg_inbox | read | 0 unread action items |

## Contracts published (chain_primitive)

| ID | Primitive | Target | Content |
|----|-----------|--------|---------|
| 857 | contract | sub_1_w5 | cursor.ts easing constants + hook safety |
| 858 | contract | sub_1_w5 | depth-liquid.glsl GLSL contract |
| 859 | contract | sub_1_w5 | Visual worlds + showcase anti-clone + typography + choreography |

## Remaining gaps / blockers (outside sub_1_w5 scope — reported for awareness)

| Gap | Severity | Owner | Notes |
|-----|----------|-------|-------|
| Builder components COMP-001..COMP-216 @ >=90/100 | high | Motion/Builder | 0 accepted currently; not sub_1_w5 scope |
| Zero accepted components @ >=90/100 | high | all | check_goal.py exit 1 baseline |
| Registry missing COMPs 145–150 entries | high | sub_10 / Integration | known finding |
| COMP-199 ID duplicated across two source files | high | sub_3 / Builder | known finding |
| TypeScript typecheck errors in COMP-089 and main.tsx | medium | Builder | known finding |
| COMP-061..066 pass builder audit but not museum-grade | medium | sub_9 QA | known finding |
| COMP-164..168 rejected by QA (<90, wireframe-grade) | high | Motion/Builder | rebuild needed per Iteration #7 directive |

## Coordination

- `reports/ceo_visual_record.md` NOT touched — reserved strictly for CEO.
- `sub_1_w5` scope: blueprint + shader contract + shared-doc highlights delivered and verified on filesystem.
- Motion/Builder targets notified via msg_send for consumption of contracts #852/#853/#854.
- sub_1 was offline; handoff rerouted to sub_1_w4 (message ID 312510 sent successfully).

## Status: sub_1_w5 scope COMPLETE — STOP per CEO P0_STEER

Blueprint is concrete, copy-paste ready, and verified on filesystem. Ready for Motion/Builder consumption via contracts #852/#853/#854. `sub_1_w5` does not build components directly. All research deliverables flushed to `reports/sub_1_w5_findings.md`. No further probes.