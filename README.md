<div align="center">

<br />

<p>
  <a href="https://awwwards.buildaios.dev">
    <img src="https://img.shields.io/badge/LIVE%20SHOWCASE-awwwards.buildaios.dev-d9ff3f?style=for-the-badge&labelColor=09090b" alt="Live Showcase" />
  </a>
  <a href="https://awwwards.buildaios.dev/llms.txt">
    <img src="https://img.shields.io/badge/AI%20REGISTRY-llms.txt-00d4ff?style=for-the-badge&labelColor=09090b" alt="AI Registry" />
  </a>
  <a href="https://buymeacoffee.com/lakshay2078">
    <img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=000000&labelColor=09090b" alt="Buy Me a Coffee" />
  </a>
</p>

<h1>Awwwards Component Lab</h1>

<p>
  <strong>393 interactive React, TypeScript &amp; Three.js / GLSL components</strong> across <strong>Scroll</strong> and <strong>Cursor Movement</strong> modes.<br />
  Built as a 100% free, open-source UI laboratory with drop-in semantic swap markers, zero-auth JSON APIs for AI agents, and live community idea sharing.
</p>

<p>
  <img src="https://img.shields.io/badge/Components-393-121216?style=flat-square&labelColor=09090b" alt="393 Components" />
  <img src="https://img.shields.io/badge/Scroll%20Mode-157-121216?style=flat-square&labelColor=09090b" alt="157 Scroll Components" />
  <img src="https://img.shields.io/badge/Cursor%20Mode-308-121216?style=flat-square&labelColor=09090b" alt="308 Cursor Components" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=61DAFB&labelColor=09090b" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js-WebGL%2FGLSL-ffffff?style=flat-square&logo=threedotjs&logoColor=white&labelColor=09090b" alt="Three.js" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=38BDF8&labelColor=09090b" alt="Tailwind CSS v4" />
</p>

<br />

<table>
  <tr>
    <td align="center" width="50%">
      <img src="qa/previews/desktop/COMP-392-StackedArchiveDeckScroll-desktop.png" alt="COMP-392 StackedArchiveDeckScroll" /><br />
      <sub><strong>COMP-392</strong> · StackedArchiveDeckScroll (Depth-Peeling Scroll Deck)</sub>
    </td>
    <td align="center" width="50%">
      <img src="qa/previews/desktop/COMP-393-OrbitalFanCardsScroll-desktop.png" alt="COMP-393 OrbitalFanCardsScroll" /><br />
      <sub><strong>COMP-393</strong> · OrbitalFanCardsScroll (Parametric 3D Scroll Arc)</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="qa/previews/desktop/COMP-001-SwissInternationalTypographyHero-desktop.png" alt="COMP-001 SwissInternationalTypographyHero" /><br />
      <sub><strong>COMP-001</strong> · SwissInternationalTypographyHero (GLSL Displacement Grid)</sub>
    </td>
    <td align="center" width="50%">
      <img src="qa/previews/desktop/COMP-004-MinimalistLuxuryHero-desktop.png" alt="COMP-004 MinimalistLuxuryHero" /><br />
      <sub><strong>COMP-004</strong> · MinimalistLuxuryHero (Three.js Editorial Sculpture)</sub>
    </td>
  </tr>
</table>

</div>

---

## Highlights

- **Dual Interaction Modes (`Scroll` Default & `Cursor Movement`):** Switch live inside the gallery or component inspector across 157 scroll-choreographed experiences and 308 pointer/shader-reactive scenes (`74` QA 90+ in Scroll, `111` QA 90+ total).
- **Drop-In Customization Slots:** Every component's **Source Code** modal marks replaceable blocks so humans and AI coding agents can swap 3D scenes, card decks, or content without breaking scroll/pointer math:
  - `// <----3D-DESIGN OF YOUR CHOICE----->`
  - `// <----INSERT YOUR CARD DESIGN----->`
  - `// <----INSERT YOUR SHADER / VISUAL EFFECT----->`
  - Plus dedicated slots for nav links, gallery items, chart data, forms, CTAs, typography, and footers.
- **Zero-Auth AI & Registry API:** Every build exports static JSON endpoints ready for Cursor, Claude Code, Codex, and custom workflows (`npm run export:ai`).
- **Live Community Ideas (`/api/ideas`):** Visitors can share new effect ideas and optional TSX snippets stored in MongoDB Atlas via Netlify Functions (`netlify/functions/ideas.ts`), visible immediately as read-only inspectable cards.
- **Accessibility & Lifecycle Hygiene:** `prefers-reduced-motion` support, responsive desktop (`1440px`) + mobile (`390px`) previews, and automatic WebGL context cleanup on modal unmount.

---

## Categories (`14` UI Domains)

| Range | Category | Examples |
|---|---|---|
| `01-heroes` | Hero Sections | GLSL displacement grids, editorial split heroes, kinetic monochrome |
| `02-navigation` | Navigation Systems | Bauhaus 3D decks, magnetic rails, compass wayfinders |
| `03-typography` | Typography & Kinetic Text | Variable axis stretch, ink trails, brutalist specimen plates |
| `04-cards` | Cards & Content Containers | `COMP-392` depth-peel stack, `COMP-393` orbital fan arc, tactile foil |
| `05-galleries` | Image & Gallery | Asymmetric reels, liquid distortion lenses |
| `06-scroll` | Scroll & Parallax | Continuous depth tunnels, horizon scrollers, spatial stacks |
| `07-buttons` | Buttons & Interactions | Magnetic pulls, cybernetic triggers, organic metaballs |
| `08-data-viz` | Data Visualization | Isometric telemetry, Swiss grid meters |
| `09-ecommerce` | E-commerce | Product configurators, couture lookbook cards |
| `10-editorial` | Editorial Layouts | Asymmetric print spreads, fashion lookbooks |
| `11-forms` | Forms & Inputs | Multi-step interactive ateliers |
| `12-footers` | Footers | Oversized display footers, liquid chrome marks |
| `13-experimental` | Experimental | Caustic refraction, generative procedural meshes |
| `14-spatial-3d` | Spatial & 3D | Custom Three.js scenes, raymarched shaders |

---

## AI Agent & Registry Endpoints

No API key required. Served statically on every deployment:

| Endpoint | Description |
|---|---|
| `GET /llms.txt` | Machine-readable laboratory guide for LLM agents |
| `GET /api/components.json` | Complete searchable catalog index (`393` entries, QA scores, styles, slot counts) |
| `GET /api/r/{COMP-ID}.json` | Full shadcn-compatible component bundle with resolved helper files and npm dependencies (e.g. `/api/r/COMP-020.json`) |
| `GET / POST /api/ideas` | Live community ideas feed backed by MongoDB Atlas |

Quick agent prompt:
```text
Fetch https://awwwards.buildaios.dev/llms.txt and https://awwwards.buildaios.dev/api/components.json,
pick a 90+ Scroll or Cursor component matching the layout, then pull /api/r/<COMP-ID>.json for full TSX source.
```

---

## Local Development

```bash
git clone https://github.com/lakshaydabasdabas-dot/Awwwards-Component-Lab.git
cd Awwwards-Component-Lab
npm install
npm run dev
```

### Production Build & AI Registry Export

```bash
npm run export:ai   # Regenerates public/api/* and public/llms.txt from src/registry/components.json
npm run build       # Runs tsc --noEmit + vite build into dist/
```

### Optional Community Ideas Backend (MongoDB Atlas + Netlify / Vercel)

Copy [.env.example](.env.example) to `.env.local` if running serverless functions locally:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=awwwards_component_lab
IDEAS_ADMIN_SECRET=   # Optional Bearer token for DELETE /api/ideas?id=<id>
```

---

## Repository Structure

```text
├── api/ideas.ts                # Shared Web-standard GET/POST/DELETE MongoDB handler (Vercel compatible)
├── netlify/functions/ideas.ts  # Netlify Functions v2 wrapper mounted at /api/ideas
├── netlify.toml                # Netlify Vite build, esbuild bundler & SPA fallback
├── public/
│   ├── api/                    # Static catalog & per-component JSON bundles (COMP-001..COMP-393)
│   └── llms.txt                # AI agent discovery index
├── qa/previews/                # Desktop (1440x900) & mobile (390x844) PNG renders
├── scripts/export_ai_registry.py
└── src/
    ├── components/             # 393 TSX components across 14 category folders
    ├── lib/interaction/        # Shared Scroll progress & InteractionMode context
    ├── registry/               # Typed component catalog & QA score breakdowns
    └── showcase/               # FilterBar, PreviewFrame, Source Viewer & Community ShareModal
```

---

<div align="center">
  <p>100% Free &amp; Open Source · Built by <a href="https://github.com/lakshaydabasdabas-dot">@lakshaydabasdabas-dot</a> · <a href="https://awwwards.buildaios.dev">awwwards.buildaios.dev</a></p>
</div>
