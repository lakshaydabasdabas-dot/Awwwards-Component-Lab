#!/usr/bin/env python3
"""Static anti-slop & React hook-safety auditor for Awwwards Component Lab."""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

_HOOK_RE = re.compile(r"\buse(?:State|Effect|LayoutEffect|Callback|Memo|Ref|Reducer|Context)\s*\(")
_STOCK_RE = re.compile(r"(?:picsum\.photos|unsplash\.com|via\.placeholder\.com|placehold\.co)", re.I)
_CRAFT_RE = re.compile(
    r"(?:THREE\.|from\s+['\"]three['\"]|getContext\s*\(|requestAnimationFrame|<svg|ShaderMaterial|"
    r"onPointerMove|onPointerDown|onMouseMove|addEventListener\s*\(\s*['\"]pointer|"
    r"clipPath|clip-path|feTurbulence|feDisplacementMap|@keyframes)"
)
_COMP_DECL_RE = re.compile(
    r"(?:export\s+(?:default\s+)?)?(?:function|const)\s+([A-Z][A-Za-z0-9_]*)\b"
)


def _has_hook_after_early_return(src: str) -> bool:
    """Detect component-level early `return` followed by a top-level hook call."""
    lines = src.splitlines()
    # Track top-level PascalCase React component bodies by simple brace scanning.
    in_comp = False
    comp_brace = 0
    saw_top_return = False
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("//") or stripped.startswith("*"):
            continue
        if not in_comp and _COMP_DECL_RE.search(stripped) and "{" in stripped:
            in_comp = True
            comp_brace = stripped.count("{") - stripped.count("}")
            saw_top_return = False
            if comp_brace <= 0:
                in_comp = False
            continue
        if not in_comp:
            continue
        if comp_brace == 1:
            if saw_top_return and _HOOK_RE.search(stripped):
                return True
            if re.search(r"\bif\s*\([^)]*\)\s*return\b", stripped) or stripped.startswith("if ") and "return" in stripped:
                saw_top_return = True
        elif comp_brace >= 2 and re.search(r"\b(?:React\.)?use(?:Effect|Callback|Memo|State|Ref|LayoutEffect)\s*\(", stripped):
            return True
        comp_brace += stripped.count("{") - stripped.count("}")
        if comp_brace <= 0:
            in_comp = False
            saw_top_return = False
    return False


def audit_component(path: Path) -> list[str]:
    """Return a list of anti-slop / runtime-hazard violations for a TSX component."""
    issues: list[str] = []
    if not path.is_file():
        return [f"Missing file: {path}"]
    src = path.read_text(encoding="utf-8", errors="ignore")
    non_empty = [l for l in src.splitlines() if l.strip()]
    if len(non_empty) < 100:
        issues.append(f"Too small/trivial ({len(non_empty)} non-empty lines < 100)")
    if not re.search(r"\bexport\s+(?:default\s+|function\s+|const\s+)", src):
        issues.append("Missing React component export")
    if _has_hook_after_early_return(src):
        issues.append("React hook called after early return (causes runtime hook-order crash)")
    if re.search(r"useState\s*<[^>]*>\(\s*['\"]loading['\"]\s*\)", src) and "setTimeout" in src:
        issues.append("Fake initial status='loading' + setTimeout wrapper boilerplate")
    if _STOCK_RE.search(src):
        issues.append("Uses forbidden external placeholder image URL (picsum/unsplash/placeholder)")
    lower = src.lower()
    if "#09090b" in lower and "#d9ff3f" in lower:
        issues.append("Clones Showcase dark-lime palette (#09090b + #d9ff3f); use bespoke art-directed colors")
    if (
        re.search(r"new\s+THREE\.WebGLRenderer\s*\(\s*\{\s*[^}]*\bcanvas\b", src)
        and re.search(r"\bcanvas(?:Ref\.current)?\??\.getContext\s*\(\s*['\"]2d['\"]\s*\)", src)
        and src.count("<canvas") == 1
    ):
        issues.append("Shares single <canvas> element between 2D getContext('2d') and THREE.WebGLRenderer (throws WebGL context error)")
    if not _CRAFT_RE.search(src):
        issues.append("Lacks rich interactive/graphics mechanics (WebGL/Canvas/SVG/RAF/pointer physics)")
    return issues


def main() -> int:
    args = [Path(a) for a in sys.argv[1:] if not a.startswith("-")]
    if not args:
        print("Usage: python3 scripts/quality_audit.py <file.tsx> [...]")
        return 2
    bad = 0
    for arg in args:
        p = arg if arg.is_absolute() else (ROOT / arg)
        issues = audit_component(p)
        if issues:
            bad += 1
            print(f"FAIL {arg}: " + "; ".join(issues))
        else:
            print(f"OK   {arg}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
