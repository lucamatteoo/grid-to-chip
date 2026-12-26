# grid-to-chip — Wayne Research

[![CI Verification](https://github.com/lucamatteoo/grid-to-chip/actions/workflows/ci.yml/badge.svg)](https://github.com/lucamatteoo/grid-to-chip/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-000000.svg)](./LICENSE)

**Live Simulator:** [lucamatteoo.github.io/grid-to-chip](https://lucamatteoo.github.io/grid-to-chip/) · **Research Lab:** [wayneresearch.com](https://wayneresearch.com/)

An open-source, interactive **AI Data Center Power-Chain Visualizer** built as the engineering companion to our [Wayne Research](https://wayneresearch.com/research) publications:

- [_Are Solid-State Transformers Ready for 800 VDC Data Centers?_](https://wayneresearch.com/research/solid-state-transformers-800-vdc)
- [_The Anatomy of AI Power_](https://wayneresearch.com/research/anatomy-of-ai-power)

It compares **Legacy AC (54V, Silicon)**, **Modern AC (80 PLUS Ruby)**, and **Next-Gen 800V HVDC (SiC / GaN)**—translating electrical conversion physics directly into cooling cascade impact, rack busbar copper mass, OpEx, CO₂, and unlocked GPU compute capacity.

---

## Why This Exists

As AI rack power densities scale from 40–120 kW toward **600 kW–1 MW per rack**, conventional multi-stage AC → 54V DC distribution hits two hard walls:

1. **Compounding Conversion & Cooling Losses:** 5–6 conversion stages lose ~16–21% before power reaches GPU silicon, and every indoor watt lost triggers extra chiller load (**Schneider Electric Cascade Effect**).
2. **The 54V Copper Bottleneck:** Delivering 1 MW at 54V requires **~18,500 A** (~200 kg of copper busbars per rack). Moving to **800V HVDC** drops current to **~1,250 A** and cuts distribution copper by ~45%.

In power-constrained data centers waiting years for new utility substations, cutting power-chain losses directly unlocks **megawatts of additional usable GPU compute** on the exact same grid feed.

---

## What It Models

- **Interactive Monochrome SVG Sankey Energy Flow (Light & Dark Mode):** Styled in the [Wayne Research](https://wayneresearch.com/) design system (`iA Writer Quattro` & `iA Writer Mono`), with proportional power ribbons and hatched thermal conversion-loss branches per stage.
- **Two Planning Lenses:**
  - **Fixed IT Load:** Quantifies facility MW saved, cooling cascade avoided, annual & 5-year OpEx savings, and CO₂ reduction.
  - **Fixed Grid Feed (Power-Constrained):** Quantifies **unlocked GPU compute (+MW)** and additional AI racks freed on a fixed substation cap.
- **Outdoor vs. Indoor Cooling Cascade:** Outdoor transformer/SST losses do not load indoor chillers; indoor stage losses add $+(PUE_{\text{cooling}} - 1)\text{ W}$ of chiller electricity per lost watt.
- **Live Stage Efficiency Tuner:** Click any stage in the Sankey to inspect its semiconductor stack and adjust its efficiency within physical bounds.
- **Rack Busbar Physics:** Live $I = P / V$ current calculation and copper mass estimates across 54V vs. 800V architectures.
- **1-Click Executive Summary:** Copies a formatted engineering & business-case readout for slides, notes, or reviews.

---

## Core Equations

| Metric                  | Formula                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| End-to-end efficiency   | $\eta_{\text{total}} = \prod_{i=1}^{N} \eta_i$                                                                                          |
| Stage thermal loss      | $P_{\text{loss},i} = P_{\text{in},i}(1 - \eta_i)$                                                                                       |
| Cooling cascade penalty | $P_{\text{cool,cascade}} = k_{\text{cool}} \cdot \sum_{i \in \text{indoor}} P_{\text{loss},i}$                                          |
| Total substation draw   | $P_{\text{facility}} = P_{\text{in},1} + k_{\text{cool}}\left(P_{\text{compute}} + \sum_{i \in \text{indoor}} P_{\text{loss},i}\right)$ |
| Rack busbar current     | $I_{\text{rack}} = \frac{P_{\text{rack}} \cdot 1000}{V_{\text{bus}}}$                                                                   |

---

## Public Benchmarks & Sources

All presets in [`src/data/architectures.json`](./src/data/architectures.json) use **publicly available industry standards and engineering literature only**:

- **Open Compute Project (OCP):** Open Rack v3 (ORv3) Power Shelf & ±400V / 800V HVDC Power Distribution initiatives
- **NVIDIA:** 800 VDC Architecture for Next-Generation AI Infrastructure
- **CLEAResult:** 80 PLUS Ruby Data Center PSU Standard (96.5% peak efficiency at 50% load)
- **Infineon Technologies:** Public Grid-to-Core Wide-Bandgap (SiC / GaN) AI Data Center publications
- **Schneider Electric:** Data Center Science Center White Paper 15 (_Energy Logic_ — Cascade Effect)
- **SemiAnalysis:** Public AI Rack Power Delivery & 54V vs. 800V copper busbar scaling analyses

---

## Project Blueprint & Roadmap

![Grid-to-Chip Blueprint and Roadmap](./docs/roadmap.svg)

See [ROADMAP.md](./ROADMAP.md) for the v2+ expansion track (Liquid vs. Air Cooling PUE, ±400V / MVDC topologies, BESS peak-shaving, and PDF/CSV export).

---

## Local Development & Verification

```bash
npm install
npm run dev      # Start local dev server
npm run check    # Deterministic gate: tsc + Biome lint + Vitest physics/layout tests + Vite build
```

All presets in `src/data/architectures.json` are schema-validated with **Zod** and verified by automated unit tests checking energy conservation, cooling cascade separation, copper physics, and non-overlapping Sankey SVG layout invariants.

---

## Contributing

Want to add a new power topology (e.g., `±400V DC`, `380V DC`, `MVDC`) or a new regional grid preset?  
Read [CONTRIBUTING.md](./CONTRIBUTING.md)—most architecture additions only require editing a single JSON file and running `npm run check`.

---

## License

[MIT](./LICENSE)
