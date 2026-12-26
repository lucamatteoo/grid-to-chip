import { formatPercent, formatPower } from '../engine/format';
import type { ArchitectureSimulationResult } from '../engine/physics';

interface SankeyDiagramProps {
  result: ArchitectureSimulationResult;
  selectedStageId: string | null;
  customizedStageIds: ReadonlySet<string>;
  onSelectStage: (stageId: string | null) => void;
}

const VIEW_WIDTH = 1120;
const VIEW_HEIGHT = 390;
const FLOW_TOP = 104;
const MAX_BAND_HEIGHT = 148;
const GRID_X = 36;
const GPU_X = 1048;
const NODE_WIDTH = 14;
const LOSS_DROP_Y = 314;

function cubicBandPath(
  x0: number,
  y0Top: number,
  y0Bottom: number,
  x1: number,
  y1Top: number,
  y1Bottom: number,
): string {
  const cx = (x0 + x1) / 2;
  return [
    `M ${x0.toFixed(1)} ${y0Top.toFixed(1)}`,
    `C ${cx.toFixed(1)} ${y0Top.toFixed(1)}, ${cx.toFixed(1)} ${y1Top.toFixed(1)}, ${x1.toFixed(1)} ${y1Top.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${y1Bottom.toFixed(1)}`,
    `C ${cx.toFixed(1)} ${y1Bottom.toFixed(1)}, ${cx.toFixed(1)} ${y0Bottom.toFixed(1)}, ${x0.toFixed(1)} ${y0Bottom.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function lossBranchPath(
  xStart: number,
  yTop: number,
  yBottom: number,
  xEnd: number,
  yEnd: number,
  thickness: number,
): string {
  const half = thickness / 2;
  const xLeft = xEnd - half;
  const xRight = xEnd + half;
  const midY = yBottom + (yEnd - yBottom) * 0.52;

  return [
    `M ${xStart.toFixed(1)} ${yTop.toFixed(1)}`,
    `C ${(xStart + 28).toFixed(1)} ${yTop.toFixed(1)}, ${xRight.toFixed(1)} ${midY.toFixed(1)}, ${xRight.toFixed(1)} ${yEnd.toFixed(1)}`,
    `L ${xLeft.toFixed(1)} ${yEnd.toFixed(1)}`,
    `C ${xLeft.toFixed(1)} ${midY.toFixed(1)}, ${(xStart + 14).toFixed(1)} ${yBottom.toFixed(1)}, ${xStart.toFixed(1)} ${yBottom.toFixed(1)}`,
    'Z',
  ].join(' ');
}

export function SankeyDiagram({
  result,
  selectedStageId,
  customizedStageIds,
  onSelectStage,
}: SankeyDiagramProps) {
  const { stages, gridPowerInMW, deliveredComputeMW, totalConversionLossMW } = result;
  const stageCount = stages.length;

  // Evenly distribute stage columns between Grid entry and GPU core output
  const firstStageX = 166;
  const lastStageX = 910;
  const stageStep = stageCount > 1 ? (lastStageX - firstStageX) / (stageCount - 1) : 0;

  const scaleHeight = (mw: number): number =>
    gridPowerInMW > 0 ? Math.max((mw / gridPowerInMW) * MAX_BAND_HEIGHT, 2) : 2;

  const gridHeight = scaleHeight(gridPowerInMW);
  const gpuHeight = scaleHeight(deliveredComputeMW);

  const stageNodes = stages.map((stageFlow, index) => {
    const x = firstStageX + index * stageStep;
    const inH = scaleHeight(stageFlow.inputMW);
    const outH = scaleHeight(stageFlow.outputMW);
    const lossH = Math.max(inH - outH, 2.5);
    return {
      stageFlow,
      x,
      inH,
      outH,
      lossH,
      yTop: FLOW_TOP,
      yOutBottom: FLOW_TOP + outH,
      yInBottom: FLOW_TOP + inH,
    };
  });

  const firstNode = stageNodes[0];
  const lastNode = stageNodes[stageNodes.length - 1];

  return (
    <div className="sankey-frame">
      <div className="sankey-header">
        <div>
          <span className="sankey-title">{result.architecture.name}</span>
          <span className="sankey-meta">{result.architecture.semiconductorStack}</span>
        </div>
        <div className="sankey-legend">
          <span className="legend-item">
            <span className="legend-swatch swatch-flow" />
            Delivered power
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-loss" />
            Thermal conversion loss ({formatPower(totalConversionLossMW)})
          </span>
        </div>
      </div>

      <svg
        className="sankey-svg"
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-label={`Grid-to-Chip energy flow for ${result.architecture.name}: ${formatPower(gridPowerInMW)} entering power chain, ${formatPower(deliveredComputeMW)} delivered to GPU silicon, ${formatPower(totalConversionLossMW)} lost as conversion heat.`}
      >
        <defs>
          <linearGradient id="flow-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1f2937" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="loss-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b45309" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* Subtle reference rail at top of power band */}
        <line
          x1={GRID_X}
          y1={FLOW_TOP}
          x2={GPU_X + NODE_WIDTH}
          y2={FLOW_TOP}
          stroke="#e4e4dd"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Entry ribbon: Grid -> Stage 1 */}
        {firstNode && (
          <g>
            <path
              className="sankey-ribbon"
              d={cubicBandPath(
                GRID_X + NODE_WIDTH,
                FLOW_TOP,
                FLOW_TOP + gridHeight,
                firstNode.x,
                firstNode.yTop,
                firstNode.yInBottom,
              )}
              fill="url(#flow-fill)"
            />
            <path
              className="sankey-edge"
              d={`M ${GRID_X + NODE_WIDTH} ${FLOW_TOP} L ${firstNode.x} ${firstNode.yTop}`}
              stroke="#1f2937"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
          </g>
        )}

        {/* Inter-stage ribbons & downward copper thermal loss branches */}
        {stageNodes.map((node, index) => {
          const nextNode = stageNodes[index + 1];
          const isSelected = selectedStageId === node.stageFlow.stage.id;
          const lossEndX = node.x + NODE_WIDTH + 24;
          const visualLossWidth = Math.min(Math.max(node.lossH * 0.9, 4), 22);

          return (
            <g key={node.stageFlow.stage.id}>
              {/* Continuing delivered flow ribbon to next stage */}
              {nextNode && (
                <path
                  className="sankey-ribbon"
                  d={cubicBandPath(
                    node.x + NODE_WIDTH,
                    node.yTop,
                    node.yOutBottom,
                    nextNode.x,
                    nextNode.yTop,
                    nextNode.yInBottom,
                  )}
                  fill="url(#flow-fill)"
                />
              )}

              {/* Thermal heat loss branch peeling downward */}
              <path
                className={`sankey-loss-branch ${isSelected ? 'is-selected' : ''}`}
                d={lossBranchPath(
                  node.x + NODE_WIDTH,
                  node.yOutBottom,
                  node.yInBottom,
                  lossEndX,
                  LOSS_DROP_Y,
                  visualLossWidth,
                )}
                fill="url(#loss-fill)"
              />

              {/* Loss numeric label below branch */}
              <text
                x={lossEndX}
                y={LOSS_DROP_Y + 18}
                textAnchor="middle"
                className="svg-mono svg-loss-value"
              >
                −{formatPower(node.stageFlow.lossMW)}
              </text>
              <text
                x={lossEndX}
                y={LOSS_DROP_Y + 34}
                textAnchor="middle"
                className="svg-mono svg-loss-sub"
              >
                {formatPercent(1 - node.stageFlow.efficiency)} loss
                {node.stageFlow.stage.location === 'outdoor' ? ' · outdoor' : ''}
              </text>
            </g>
          );
        })}

        {/* Final ribbon: Last stage -> GPU Silicon */}
        {lastNode && (
          <path
            className="sankey-ribbon"
            d={cubicBandPath(
              lastNode.x + NODE_WIDTH,
              lastNode.yTop,
              lastNode.yOutBottom,
              GPU_X,
              FLOW_TOP,
              FLOW_TOP + gpuHeight,
            )}
            fill="url(#flow-fill)"
          />
        )}

        {/* Utility Grid Source Bar */}
        <g>
          <rect
            x={GRID_X}
            y={FLOW_TOP}
            width={NODE_WIDTH}
            height={gridHeight}
            rx={3}
            fill="#1f2937"
          />
          <text x={GRID_X} y={FLOW_TOP - 32} className="svg-sans svg-endpoint-title">
            Grid In
          </text>
          <text x={GRID_X} y={FLOW_TOP - 13} className="svg-mono svg-endpoint-value">
            {formatPower(gridPowerInMW)}
          </text>
          <text x={GRID_X} y={FLOW_TOP + gridHeight + 18} className="svg-mono svg-endpoint-sub">
            100.0%
          </text>
        </g>

        {/* Interactive Stage Nodes */}
        {stageNodes.map((node) => {
          const { stage, efficiency } = node.stageFlow;
          const isSelected = selectedStageId === stage.id;
          const isCustomized = customizedStageIds.has(stage.id);
          const centerX = node.x + NODE_WIDTH / 2;

          return (
            <a
              key={`node-${stage.id}`}
              href={`#stage-${stage.id}`}
              className={`sankey-node ${isSelected ? 'is-selected' : ''}`}
              aria-current={isSelected ? 'step' : undefined}
              aria-label={`Inspect ${stage.name}, efficiency ${formatPercent(efficiency)}`}
              onClick={(event) => {
                event.preventDefault();
                onSelectStage(isSelected ? null : stage.id);
              }}
            >
              {/* Invisible generous hit target for effortless clicking */}
              <rect
                x={node.x - 24}
                y={FLOW_TOP - 68}
                width={NODE_WIDTH + 48}
                height={node.inH + 84}
                fill="transparent"
              />

              {/* Stage node bar: top portion continues, bottom cap represents lost slice */}
              <rect
                x={node.x}
                y={node.yTop}
                width={NODE_WIDTH}
                height={node.outH}
                rx={2}
                fill={isSelected ? '#0f766e' : '#334155'}
              />
              <rect
                x={node.x}
                y={node.yOutBottom}
                width={NODE_WIDTH}
                height={Math.max(node.inH - node.outH, 2)}
                rx={1}
                fill="#b45309"
              />

              {/* Subtle selection halo */}
              {isSelected && (
                <rect
                  x={node.x - 4}
                  y={node.yTop - 4}
                  width={NODE_WIDTH + 8}
                  height={node.inH + 8}
                  rx={5}
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="1.5"
                />
              )}

              {/* Stage labels above node */}
              <text
                x={centerX}
                y={FLOW_TOP - 44}
                textAnchor="middle"
                className="svg-sans svg-stage-name"
              >
                {stage.shortName}
                {isCustomized ? ' •' : ''}
              </text>
              <text
                x={centerX}
                y={FLOW_TOP - 26}
                textAnchor="middle"
                className="svg-mono svg-stage-eff"
              >
                {formatPercent(efficiency)}
              </text>
              <text
                x={centerX}
                y={FLOW_TOP - 11}
                textAnchor="middle"
                className="svg-mono svg-stage-mw"
              >
                {formatPower(node.stageFlow.outputMW)}
              </text>
            </a>
          );
        })}

        {/* GPU Silicon Destination Bar */}
        <g>
          <rect
            x={GPU_X}
            y={FLOW_TOP}
            width={NODE_WIDTH}
            height={gpuHeight}
            rx={3}
            fill="#0f766e"
          />
          <text
            x={GPU_X + NODE_WIDTH}
            y={FLOW_TOP - 32}
            textAnchor="end"
            className="svg-sans svg-endpoint-title"
          >
            GPU Silicon
          </text>
          <text
            x={GPU_X + NODE_WIDTH}
            y={FLOW_TOP - 13}
            textAnchor="end"
            className="svg-mono svg-endpoint-value svg-endpoint-gpu"
          >
            {formatPower(deliveredComputeMW)}
          </text>
          <text
            x={GPU_X + NODE_WIDTH}
            y={FLOW_TOP + gpuHeight + 18}
            textAnchor="end"
            className="svg-mono svg-endpoint-sub"
          >
            {formatPercent(result.endToEndEfficiency)}
          </text>
        </g>
      </svg>

      <p className="sankey-hint">
        Click any stage above to inspect its topology or fine-tune its efficiency live.
      </p>
    </div>
  );
}
