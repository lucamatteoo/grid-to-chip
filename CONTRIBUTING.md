# Contributing to `grid-to-chip`

Contributions are very welcome—especially new publicly documented power topologies, regional grid presets, and physics improvements.

## Data Policy (Important)

- **Public data only.** Every efficiency range, busbar voltage, or copper benchmark must come from publicly available standards, whitepapers, or engineering literature (e.g., OCP, IEEE, 80 PLUS, public vendor whitepapers, EEA/EIA grid data).
- Never submit confidential, NDA-covered, or unpublished internal vendor measurements.

---

## Easiest Contribution: Add a Power Architecture or Grid Preset

Most contributions only need changes in [`src/data/architectures.json`](./src/data/architectures.json):

1. Fork the repository and create a branch (`git checkout -b feat/add-400v-dc-preset`).
2. Add your entry to `architectures`, `scalePresets`, or `regionPresets` in `src/data/architectures.json`:
   - Include at least 2 conversion stages with realistic `minEfficiency <= defaultEfficiency <= maxEfficiency` (all in `(0.5, 1.0]`).
   - Tag each stage accurately as `"outdoor"` (does not load indoor chillers) or `"indoor"` (triggers cooling cascade).
   - Cite at least one public engineering reference in `references`.
3. Run the deterministic verification suite:

   ```bash
   npm run check
   ```

   This automatically runs:
   - Strict TypeScript typechecking (`tsc --noEmit`)
   - Biome linting & formatting (`biome check .`)
   - Zod schema validation + physics conservation & Sankey layout tests (`vitest run`)
   - Production bundle build (`vite build`)
4. Open a Pull Request describing the topology and its public sources.

---

## Engineering Conventions

- **Derived state over effects:** Keep physics and formatting pure in `src/engine/`; avoid `useEffect` in UI components (enforced by Biome).
- **Wayne Research Monochrome UI:** Keep visual additions pure monochrome (`#FFFFFF` / `#030303`), `0px` corners, `iA Writer` typography, and free of decorative clutter.
- **Keep `docs/feature-map.md` updated** when adding new user-facing controls or modes.
