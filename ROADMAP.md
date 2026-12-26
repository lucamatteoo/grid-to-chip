# `grid-to-chip` — Project Blueprint & Living Roadmap

![Grid-to-Chip Blueprint & Roadmap](./docs/roadmap.svg)

## Vision

An open-source, interactive **AI Data Center Grid-to-Chip Power-Chain Visualizer** comparing **Legacy AC (54V, Silicon)** against **Modern 800V HVDC (SiC / GaN)** — translating electrical conversion physics into clear management KPIs (OpEx, CO₂, copper mass, and unlocked GPU compute MW under fixed grid limits).

- **UI Language:** English
- **Visual Direction:** Pure Monochrome **Wayne Research** Design System (`iA Writer Quattro` & `iA Writer Mono`, `#FFFFFF` / `#030303` Light & Dark mode, `[ BRACKETED ]` controls, `0px` corners — aligned with [wayneresearch.com](https://wayneresearch.com/))
- **Companion Research:** [_Are Solid-State Transformers Ready for 800 VDC Data Centers?_](https://wayneresearch.com/research/solid-state-transformers-800-vdc) & [_The Anatomy of AI Power_](https://wayneresearch.com/research/anatomy-of-ai-power)
- **Data Policy:** Publicly available engineering literature & industry benchmarks only (NVIDIA, OCP, Infineon public publications, Schneider Electric Energy Logic, SemiAnalysis).

---

## Step-by-Step Build Checklist

- [x] **Step 0 — Research, Skills & Spec** _(Done — Green in SVG)_
  - Synthesized 7 design/product skills (`frontend-design`, `canvas-design`, `quieter`, `distill`, `apple-design`, `animation-vocabulary`, `grill-me`)
  - Validated market gap & public Grid-to-Chip engineering benchmarks
  - Locked English UI & Wayne Research pure monochrome design direction
- [x] **Step 1 — Scaffold & Git Setup** _(Done — Green in SVG)_
  - Initialized Vite 8 + React 19 + Strict TypeScript + Biome 2.6 (`@poteto` hard guardrails)
  - Added single verification gate (`npm run check`), GitHub Actions CI + Pages deploy, and compact `docs/feature-map.md`
  - Set up Wayne Research monochrome design tokens (`src/styles/tokens.css`), Git identity (`lucamatteoo`), MIT license, `.gitignore`
- [x] **Step 2 — Physics & TCO Engine** _(Done — Green in SVG)_
  - Created `src/data/architectures.json` with 3 public topologies (Legacy AC 54V, Modern AC 80 PLUS Ruby 54V, 800V HVDC SiC/GaN) citing OCP, NVIDIA, 80 PLUS Ruby, Infineon public papers, Schneider Electric & SemiAnalysis
  - Added strict `zod` schema guardrail (`src/engine/schema.ts`) & pure TypeScript physics/TCO engine (`src/engine/physics.ts`)
  - Verified with 8 automated unit tests (`src/engine/physics.test.ts`) proving energy conservation, indoor-only cooling cascade, copper physics, and +MW unlocked under fixed grid feed
- [x] **Step 3 — Live Sankey & Hero UI** _(Done — Green in SVG)_
  - Built custom responsive SVG Sankey power-flow diagram (`src/components/SankeyDiagram.tsx`) with thermal loss branches and keyboard/click stage selection
  - Built monochrome Control Bar (`src/components/ControlBar.tsx`), hairline tabular KPI Strip (`src/components/KpiStrip.tsx`), and number formatters with unit tests (`src/engine/format.ts`)
  - Verified with `npm run check` (11/11 tests passing, zero `useEffect`, zero lint/type errors)
- [x] **Step 4 — Compare Mode & Stage Inspector** _(Done — Green in SVG)_
  - Built interactive `StageInspector` (`src/components/StageInspector.tsx`) for live per-stage efficiency tuning, thermal cascade readouts, and single-stage reset
  - Built executive `ComparePanel` (`src/components/ComparePanel.tsx`) with Baseline ↔ Target pickers, dual-lens delta KPIs (OpEx savings vs. `+MW` unlocked GPU compute), visual loss-ratio bars, spec table, and public engineering source citations
  - Wired per-architecture efficiency overrides & tuned-stage markers in `SankeyDiagram` + `App`
- [x] **Step 5 — Quieter & Distill Design Pass** _(Done — Green in SVG)_
  - Extracted pure Sankey layout math (`src/engine/sankeyLayout.ts`) with automated non-overlap layout invariant tests (`src/engine/sankeyLayout.test.ts`)
  - Crafted pure monochrome Wayne Research sliders, hatched SVG Sankey rails, `[ DARK ]` mode, mobile horizontal scroll support, substation cooling readout, and 1-click executive summary copy
  - Verified live GitHub Pages deployment (`HTTP 200`) and full `npm run check` (12/12 tests passing, 0 errors/warnings)
- [x] **Step 6 — GitHub Launch & Live Deploy** _(Done — Green in SVG)_
  - Published live at `https://lucamatteoo.github.io/grid-to-chip/` with automated GitHub Actions CI & Pages deployment
  - Added full `README.md` (equations, OCP/NVIDIA/80 PLUS Ruby/Infineon/Schneider/SemiAnalysis citations) & `CONTRIBUTING.md`
  - Configured GitHub repo homepage, discoverable topics, and starter `good first issue` tickets for v2+ contributors

---

## Future Expansion Track (`v2+`)

- [ ] **Air vs. Liquid Cooling PUE Module** (Direct-to-Chip vs. Air Cooling TCO)
- [ ] **Additional Topologies** (`±400V DC`, `MVDC`, `ORv3 48V`, `BESS Peak-Shaving`)
- [ ] **Site Location Presets** (Frankfurt, Stockholm, Texas, Ireland — electricity price, CO₂ intensity, free-cooling hours)
- [ ] **Management Export** (One-click PDF/CSV summary for presentations & thesis work)
