import type { ArchitectureSimulationResult, StageFlowResult } from './physics';

export const SANKEY_VIEW_WIDTH = 1120;
export const SANKEY_VIEW_HEIGHT = 396;
export const SANKEY_FLOW_TOP = 108;
export const SANKEY_MAX_BAND_HEIGHT = 148;
export const SANKEY_GRID_X = 36;
export const SANKEY_GPU_X = 1048;
export const SANKEY_NODE_WIDTH = 14;
export const SANKEY_LOSS_DROP_Y = 318;

export interface SankeyStageLayout {
  stageFlow: StageFlowResult;
  x: number;
  centerX: number;
  inH: number;
  outH: number;
  lossH: number;
  yTop: number;
  yOutBottom: number;
  yInBottom: number;
  lossEndX: number;
  visualLossWidth: number;
}

export interface SankeyLayout {
  gridHeight: number;
  gpuHeight: number;
  stageStep: number;
  nodes: SankeyStageLayout[];
}

export function computeSankeyLayout(result: ArchitectureSimulationResult): SankeyLayout {
  const { stages, gridPowerInMW, deliveredComputeMW } = result;
  const stageCount = stages.length;

  const firstStageX = 172;
  const lastStageX = 906;
  const stageStep = stageCount > 1 ? (lastStageX - firstStageX) / (stageCount - 1) : 0;

  const scaleHeight = (mw: number): number =>
    gridPowerInMW > 0 ? Math.max((mw / gridPowerInMW) * SANKEY_MAX_BAND_HEIGHT, 2) : 2;

  const gridHeight = scaleHeight(gridPowerInMW);
  const gpuHeight = scaleHeight(deliveredComputeMW);

  const nodes: SankeyStageLayout[] = stages.map((stageFlow, index) => {
    const x = firstStageX + index * stageStep;
    const inH = scaleHeight(stageFlow.inputMW);
    const outH = scaleHeight(stageFlow.outputMW);
    const lossH = Math.max(inH - outH, 2.5);
    return {
      stageFlow,
      x,
      centerX: x + SANKEY_NODE_WIDTH / 2,
      inH,
      outH,
      lossH,
      yTop: SANKEY_FLOW_TOP,
      yOutBottom: SANKEY_FLOW_TOP + outH,
      yInBottom: SANKEY_FLOW_TOP + inH,
      lossEndX: x + SANKEY_NODE_WIDTH + 24,
      visualLossWidth: Math.min(Math.max(lossH * 0.9, 4), 22),
    };
  });

  return {
    gridHeight,
    gpuHeight,
    stageStep,
    nodes,
  };
}
