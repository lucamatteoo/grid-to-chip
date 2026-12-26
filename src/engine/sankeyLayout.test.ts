import { describe, expect, it } from 'vitest';
import { type SimulationParams, simulateArchitecture } from './physics';
import {
  computeSankeyLayout,
  SANKEY_GPU_X,
  SANKEY_GRID_X,
  SANKEY_LOSS_DROP_Y,
  SANKEY_NODE_WIDTH,
  SANKEY_VIEW_HEIGHT,
  SANKEY_VIEW_WIDTH,
} from './sankeyLayout';
import { CATALOG } from './schema';

const PARAMS: SimulationParams = {
  targetMW: 100,
  rackPowerKW: 600,
  coolingOverheadFactor: 0.2,
  electricityPricePerKWh: 0.18,
  gridCarbonGPerKWh: 380,
  hoursPerYear: 8760,
  mode: 'fixed-it-load',
};

describe('Sankey SVG layout invariants', () => {
  it('guarantees non-overlapping horizontal spacing and bounds for all shipped architectures', () => {
    for (const arch of CATALOG.architectures) {
      const sim = simulateArchitecture(arch, PARAMS);
      const layout = computeSankeyLayout(sim);

      // Adjacent stages always have >= 120px spacing so labels never overlap
      expect(layout.stageStep).toBeGreaterThanOrEqual(120);

      for (const node of layout.nodes) {
        expect(node.x).toBeGreaterThan(SANKEY_GRID_X + SANKEY_NODE_WIDTH + 60);
        expect(node.lossEndX).toBeLessThan(SANKEY_GPU_X - 40);
        expect(node.lossEndX).toBeLessThan(SANKEY_VIEW_WIDTH - 40);
        expect(node.outH).toBeLessThanOrEqual(node.inH);
        expect(node.yInBottom).toBeLessThan(SANKEY_LOSS_DROP_Y);
      }

      expect(SANKEY_LOSS_DROP_Y + 40).toBeLessThan(SANKEY_VIEW_HEIGHT);
      expect(layout.gpuHeight).toBeLessThanOrEqual(layout.gridHeight);
    }
  });
});
