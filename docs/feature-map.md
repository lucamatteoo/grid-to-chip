# Feature Map & Invariants (`grid-to-chip`)

Compact behavior-level map inspired by `@poteto/verification-skill-example`. Keep this synced with every feature PR.

## Verification Command (Single Source of Truth)

```bash
npm run check
```
Runs `tsc --noEmit` → `biome check .` → `vitest run` → `vite build`.

## Hard Rules (Enforced by Tooling, Not Prose)

1. **Strict TypeScript** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
2. **Biome Hard Guardrails** — bans `any`, non-null `!`, `console.*`, and `useEffect` (all physics & KPIs are pure derived state).
3. **Energy Conservation Invariant** — for every preset and slider position: `gridInputMW === deliveredComputeMW + totalConversionLossMW` within floating-point tolerance (`1e-9`).
4. **Public Data Only** — all preset values in `src/data/architectures.json` cite public benchmarks (NVIDIA, OCP, Infineon public papers, Schneider Electric, SemiAnalysis).

## Feature Surfaces & Sweep Order

1. **Physics & TCO Engine** (`src/engine/`) — Stage cascade, cooling cascade multiplier, `I = P / V` rack current & copper mass, Fixed IT Load vs. Power-Constrained Grid mode.
2. **Hero Sankey Visualizer** (`src/components/SankeyDiagram.tsx`) — Live SVG flow widths scale monotonically with stage MW; zero overlapping labels at desktop (`1280px`) and mobile (`390px`).
3. **Controls & Presets** (`src/components/ControlBar.tsx`) — Instant 1:1 slider updates, `tabular-nums`, preset switches (`120 kW Rack`, `10 MW Cluster`, `100 MW Hyperscale`).
4. **Compare & Stage Inspector** (`src/components/ComparePanel.tsx`) — Legacy AC (54V) vs. 800V HVDC delta KPIs + inline stage efficiency tuning with reset.
