#!/usr/bin/env python3
"""Generate zero-backend static AI API & shadcn-compatible registry JSON endpoints into public/."""
from __future__ import annotations

import json
import re
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENTS_JSON = ROOT / "src/registry/components.json"
PUBLIC_DIR = ROOT / "public"
API_DIR = PUBLIC_DIR / "api"
ITEM_DIR = API_DIR / "r"

REL_IMPORT_RE = re.compile(r"""(?:from|import)\s+['"](\.[^'"]+)['"]""")
PKG_IMPORT_RE = re.compile(r"""from\s+['"]([^./][^'"]*)['"]""")


def resolve_local_file(src_file: Path, spec: str) -> Path | None:
    raw = (src_file.parent / spec).resolve()
    candidates = [raw]
    if not raw.suffix:
        candidates.extend([Path(str(raw) + ".ts"), Path(str(raw) + ".tsx"), raw / "index.ts", raw / "index.tsx"])
    elif raw.suffix == ".ts" and not raw.is_file():
        candidates.append(raw.with_suffix(".tsx"))
    for c in candidates:
        if c.is_file():
            try:
                c.relative_to(ROOT / "src")
                return c
            except ValueError:
                return None
    return None


def collect_component_bundle(entry_file: Path) -> tuple[list[dict[str, str]], list[str]]:
    seen: set[Path] = set()
    queue = deque([entry_file.resolve()])
    files: list[dict[str, str]] = []
    deps: set[str] = set()

    while queue:
        cur = queue.popleft()
        if cur in seen or not cur.is_file():
            continue
        seen.add(cur)
        content = cur.read_text(encoding="utf-8", errors="replace")
        rel_src = str(cur.relative_to(ROOT / "src")).replace("\\", "/")
        files.append({
            "path": rel_src,
            "type": "registry:component" if cur == entry_file.resolve() else "registry:lib",
            "content": content,
        })
        for m in PKG_IMPORT_RE.finditer(content):
            pkg = m.group(1)
            root_pkg = "/".join(pkg.split("/")[:2]) if pkg.startswith("@") else pkg.split("/")[0]
            if root_pkg not in {"react", "react-dom"}:
                deps.add(root_pkg)
        for m in REL_IMPORT_RE.finditer(content):
            resolved = resolve_local_file(cur, m.group(1))
            if resolved and resolved not in seen:
                queue.append(resolved)

    return files, sorted(deps)


def main() -> int:
    data = json.loads(COMPONENTS_JSON.read_text(encoding="utf-8"))
    components = data.get("components", [])

    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    catalog_items = []
    unresolved_count = 0

    for comp in components:
        cid = comp["id"]
        src_rel = comp["source_path"]
        src_abs = ROOT / src_rel
        if not src_abs.is_file():
            unresolved_count += 1
            continue

        files, deps = collect_component_bundle(src_abs)
        main_content = files[0]["content"]
        slot_count_3d = main_content.count("<----3D-DESIGN OF YOUR CHOICE----->")
        slot_count_card = main_content.count("<----INSERT YOUR CARD DESIGN----->")
        slot_count_total = len(re.findall(r"<----(?:3D-DESIGN OF YOUR CHOICE|INSERT YOUR [A-Z0-9 /]+)----->", main_content))
        has_3d = slot_count_3d > 0
        endpoint = f"/api/r/{cid}.json"

        shadcn_payload = {
            "$schema": "https://ui.shadcn.com/schema/registry-item.json",
            "name": cid.lower(),
            "title": comp["name"],
            "type": "registry:component",
            "description": comp.get("description", ""),
            "dependencies": deps,
            "meta": {
                "id": cid,
                "category": comp["category"],
                "interaction_modes": comp.get("interaction_modes", ["cursor"]),
                "total_score": comp.get("total_score", 0),
                "status": comp.get("status", "experimental"),
                "has_3d": has_3d,
                "three_d_slots": slot_count_3d,
                "card_slots": slot_count_card,
                "customization_slots": slot_count_total,
                "free_open_source": True,
                "repository": "https://github.com/lakshaydabasdabas-dot/Awwwards-Component-Lab",
                "support_url": "https://buymeacoffee.com/lakshay2078",
            },
            "files": files,
        }
        (ITEM_DIR / f"{cid}.json").write_text(json.dumps(shadcn_payload, indent=2) + "\n", encoding="utf-8")

        catalog_items.append({
            "id": cid,
            "name": comp["name"],
            "category": comp["category"],
            "visual_style": comp.get("visual_style", ""),
            "interaction_modes": comp.get("interaction_modes", ["cursor"]),
            "total_score": comp.get("total_score", 0),
            "status": comp.get("status", "experimental"),
            "has_3d": has_3d,
            "three_d_slots": slot_count_3d,
            "card_slots": slot_count_card,
            "customization_slots": slot_count_total,
            "dependencies": deps,
            "helper_files": [f["path"] for f in files[1:]],
            "description": comp.get("description", ""),
            "endpoint": endpoint,
        })

    catalog_index = {
        "name": "Awwwards Component Lab",
        "license": "Free & Open Source",
        "repository": "https://github.com/lakshaydabasdabas-dot/Awwwards-Component-Lab",
        "support": "https://buymeacoffee.com/lakshay2078",
        "count": len(catalog_items),
        "accepted_90plus": sum(1 for c in catalog_items if c["total_score"] >= 90),
        "endpoints": {
            "llms_txt": "/llms.txt",
            "catalog": "/api/components.json",
            "item_template": "/api/r/{id}.json",
        },
        "components": catalog_items,
    }
    (API_DIR / "components.json").write_text(json.dumps(catalog_index, indent=2) + "\n", encoding="utf-8")

    llms_txt = f"""# Awwwards Component Lab — AI & Open-Source Registry

> Free, open-source library of {len(catalog_items)} React + TypeScript UI components, custom Three.js/GLSL 3D scenes, Canvas 2D physics, and Cursor/Scroll choreography.
> Repository: https://github.com/lakshaydabasdabas-dot/Awwwards-Component-Lab
> Creator support (optional): https://buymeacoffee.com/lakshay2078

## API Endpoints (Static Read-Only JSON, Zero Auth Required)

- Catalog Index ({len(catalog_items)} components): GET `/api/components.json`
- Full Component + Resolved Helper Files (shadcn registry JSON): GET `/api/r/{{ID}}.json` (e.g. `/api/r/COMP-020.json`)

## Semantic Customization Markers Across All {len(catalog_items)} Components

All component source files mark user-swappable inputs and visual blocks accurately:
- `// <----3D-DESIGN OF YOUR CHOICE----->` (real 3D meshes, geometries, particle fields, volumetric terrain/raymarch scenes)
- `// <----INSERT YOUR CARD DESIGN----->` (cards, card decks, panels, editorial chapters, product cards)
- `// <----INSERT YOUR SHADER / VISUAL EFFECT----->` (2D WebGL shaders & procedural Canvas 2D backdrops)
- `// <----INSERT YOUR NAV LINKS----->`, `// <----INSERT YOUR GALLERY ITEMS----->`, `// <----INSERT YOUR CHART DATA----->`, `// <----INSERT YOUR FORM INPUTS----->`, `// <----INSERT YOUR BUTTON / CTA DESIGN----->`, `// <----INSERT YOUR TYPOGRAPHY / COPY----->`, `// <----INSERT YOUR FOOTER CONTENT----->`, `// <----INSERT YOUR CUSTOM CONTENT / INPUT----->`
AI agents can replace ONLY the marked sections while preserving Cursor/Scroll interaction choreography, accessibility, and cleanup.

## Quick Filtering Tips for AI Agents

1. Fetch `/api/components.json` and filter by:
   - `total_score >= 90` ({sum(1 for c in catalog_items if c['total_score'] >= 90)} production-ready components)
   - `interaction_modes` (`"cursor"` and/or `"scroll"`)
   - `has_3d` (true for Three.js / WebGL scenes) or `category` (`01-heroes` .. `14-spatial-3d`)
2. Fetch `item.endpoint` (`/api/r/{{ID}}.json`) to get complete TSX source plus any transitive helper files (`dependencies` lists required npm packages such as `three` or `lucide-react`).
"""
    (PUBLIC_DIR / "llms.txt").write_text(llms_txt, encoding="utf-8")
    print(f"EXPORTED AI REGISTRY count={len(catalog_items)} unresolved={unresolved_count}")
    return 0 if unresolved_count == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
