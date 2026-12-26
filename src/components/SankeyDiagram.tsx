import { formatPercent, formatPower } from '../engine/format';
import type { ArchitectureSimulationResult } from '../engine/physics';
import {
  computeSankeyLayout,
  SANKEY_FLOW_TOP,
  SANKEY_GPU_X,
  SANKEY_GRID_X,
  SANKEY_LOSS_DROP_Y,
  SANKEY_NODE_WIDTH,
  SANKEY_VIEW_HEIGHT,
  SANKEY_VIEW_WIDTH,
} from '../engine/sankeyLayout';

interface SankeyDiagramProps {
  result: ArchitectureSimulationResult;
  selectedStageId: string | null;
  customizedStageIds: ReadonlySet<string>;
  onSelectStage: (stageId: string | null) => void;
}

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

function cubicEdgePath(x0: number, y0: number, x1: number, y1: number): string {
  const cx = (x0 + x1) / 2;
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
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
  const {
    gridPowerInMW,
    deliveredComputeMW,
    totalConversionLossMW,
    totalFacilityMW,
    totalCoolingMW,
  } = result;
  const layout = computeSankeyLayout(result);
  const firstNode = layout.nodes[0];
  const lastNode = layout.nodes[layout.nodes.length - 1];

  return (
    <div className="sankey-frame">
      <div className="sankey-header">
        <div className="sankey-heading">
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
            Heat loss ({formatPower(totalConversionLossMW)})
          </span>
          <span className="tabular legend-substation">
            Substation: {formatPower(totalFacilityMW)} (incl. {formatPower(totalCoolingMW)} cooling)
          </span>
        </div>
      </div>

      <div className="sankey-scroll">
        <svg
          className="sankey-svg"
          viewBox={`0 0 ${SANKEY_VIEW_WIDTH} ${SANKEY_VIEW_HEIGHT}`}
          role="img"
          aria-label={`Grid-to-Chip energy flow for ${result.architecture.name}: ${formatPower(gridPowerInMW)} entering power chain, ${formatPower(deliveredComputeMW)} delivered to GPU silicon, ${formatPower(totalConversionLossMW)} lost as conversion heat.`}
        >
          <defs>
            {/* Pure monochrome architectural diagonal hatch for thermal heat losses */}
            <pattern
              id="loss-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="var(--fg-strong)"
                strokeWidth="1.4"
                strokeOpacity="0.48"
              />
            </pattern>
          </defs>

          {/* Subtle top reference rail */}
          <line
            x1={SANKEY_GRID_X}
            y1={SANKEY_FLOW_TOP}
            x2={SANKEY_GPU_X + SANKEY_NODE_WIDTH}
            y2={SANKEY_FLOW_TOP}
            stroke="var(--rule)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Entry ribbon: Grid -> Stage 1 */}
          {firstNode && (
            <g>
              <path
                d={cubicBandPath(
                  SANKEY_GRID_X + SANKEY_NODE_WIDTH,
                  SANKEY_FLOW_TOP,
                  SANKEY_FLOW_TOP + layout.gridHeight,
                  firstNode.x,
                  firstNode.yTop,
                  firstNode.yInBottom,
                )}
                fill="var(--fg-strong)"
                fillOpacity="0.08"
              />
              <path
                d={cubicEdgePath(
                  SANKEY_GRID_X + SANKEY_NODE_WIDTH,
                  SANKEY_FLOW_TOP,
                  firstNode.x,
                  firstNode.yTop,
                )}
                fill="none"
                stroke="var(--fg-strong)"
                strokeWidth="1"
                strokeOpacity="0.55"
              />
              <path
                d={cubicEdgePath(
                  SANKEY_GRID_X + SANKEY_NODE_WIDTH,
                  SANKEY_FLOW_TOP + layout.gridHeight,
                  firstNode.x,
                  firstNode.yInBottom,
                )}
                fill="none"
                stroke="var(--fg-strong)"
                strokeWidth="1"
                strokeOpacity="0.35"
              />
            </g>
          )}

          {/* Inter-stage ribbons & hatched monochrome downward thermal loss branches */}
          {layout.nodes.map((node, index) => {
            const nextNode = layout.nodes[index + 1];
            const isSelected = selectedStageId === node.stageFlow.stage.id;

            return (
              <g key={node.stageFlow.stage.id}>
                {nextNode && (
                  <>
                    <path
                      d={cubicBandPath(
                        node.x + SANKEY_NODE_WIDTH,
                        node.yTop,
                        node.yOutBottom,
                        nextNode.x,
                        nextNode.yTop,
                        nextNode.yInBottom,
                      )}
                      fill="var(--fg-strong)"
                      fillOpacity="0.08"
                    />
                    <path
                      d={cubicEdgePath(
                        node.x + SANKEY_NODE_WIDTH,
                        node.yTop,
                        nextNode.x,
                        nextNode.yTop,
                      )}
                      fill="none"
                      stroke="var(--fg-strong)"
                      strokeWidth="1"
                      strokeOpacity="0.55"
                    />
                    <path
                      d={cubicEdgePath(
                        node.x + SANKEY_NODE_WIDTH,
                        node.yOutBottom,
                        nextNode.x,
                        nextNode.yInBottom,
                      )}
                      fill="none"
                      stroke="var(--fg-strong)"
                      strokeWidth="1"
                      strokeOpacity="0.35"
                    />
                  </>
                )}

                <path
                  className={`sankey-loss-branch ${isSelected ? 'is-selected' : ''}`}
                  d={lossBranchPath(
                    node.x + SANKEY_NODE_WIDTH,
                    node.yOutBottom,
                    node.yInBottom,
                    node.lossEndX,
                    SANKEY_LOSS_DROP_Y,
                    node.visualLossWidth,
                  )}
                  fill="url(#loss-hatch)"
                  stroke="var(--fg-muted)"
                  strokeWidth={isSelected ? '1.1' : '0.7'}
                  strokeOpacity={isSelected ? '0.9' : '0.55'}
                />

                <text
                  x={node.lossEndX}
                  y={SANKEY_LOSS_DROP_Y + 18}
                  textAnchor="middle"
                  className="svg-mono svg-loss-value"
                >
                  −{formatPower(node.stageFlow.lossMW)}
                </text>
                <text
                  x={node.lossEndX}
                  y={SANKEY_LOSS_DROP_Y + 34}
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
            <g>
              <path
                d={cubicBandPath(
                  lastNode.x + SANKEY_NODE_WIDTH,
                  lastNode.yTop,
                  lastNode.yOutBottom,
                  SANKEY_GPU_X,
                  SANKEY_FLOW_TOP,
                  SANKEY_FLOW_TOP + layout.gpuHeight,
                )}
                fill="var(--fg-strong)"
                fillOpacity="0.11"
              />
              <path
                d={cubicEdgePath(
                  lastNode.x + SANKEY_NODE_WIDTH,
                  lastNode.yTop,
                  SANKEY_GPU_X,
                  SANKEY_FLOW_TOP,
                )}
                fill="none"
                stroke="var(--fg-strong)"
                strokeWidth="1"
                strokeOpacity="0.7"
              />
              <path
                d={cubicEdgePath(
                  lastNode.x + SANKEY_NODE_WIDTH,
                  lastNode.yOutBottom,
                  SANKEY_GPU_X,
                  SANKEY_FLOW_TOP + layout.gpuHeight,
                )}
                fill="none"
                stroke="var(--fg-strong)"
                strokeWidth="1"
                strokeOpacity="0.5"
              />
            </g>
          )}

          {/* Utility Grid Source Bar */}
          <g>
            <rect
              x={SANKEY_GRID_X}
              y={SANKEY_FLOW_TOP}
              width={SANKEY_NODE_WIDTH}
              height={layout.gridHeight}
              fill="var(--fg-strong)"
            />
            <text
              x={SANKEY_GRID_X}
              y={SANKEY_FLOW_TOP - 32}
              className="svg-mono svg-endpoint-title"
            >
              Power Chain In
            </text>
            <text
              x={SANKEY_GRID_X}
              y={SANKEY_FLOW_TOP - 13}
              className="svg-mono svg-endpoint-value"
            >
              {formatPower(gridPowerInMW)}
            </text>
            <text
              x={SANKEY_GRID_X}
              y={SANKEY_FLOW_TOP + layout.gridHeight + 18}
              className="svg-mono svg-endpoint-sub"
            >
              100.0%
            </text>
          </g>

          {/* Interactive Stage Nodes */}
          {layout.nodes.map((node) => {
            const { stage, efficiency } = node.stageFlow;
            const isSelected = selectedStageId === stage.id;
            const isCustomized = customizedStageIds.has(stage.id);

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
                <rect
                  x={node.x - 24}
                  y={SANKEY_FLOW_TOP - 68}
                  width={SANKEY_NODE_WIDTH + 48}
                  height={node.inH + 84}
                  fill="transparent"
                />

                {/* Continuing delivered slice: solid ink */}
                <rect
                  className="stage-bar-main"
                  x={node.x}
                  y={node.yTop}
                  width={SANKEY_NODE_WIDTH}
                  height={node.outH}
                  fill="var(--fg-strong)"
                />

                {/* Lost slice cap: crisp hollow outlined + hatched */}
                <rect
                  x={node.x}
                  y={node.yOutBottom}
                  width={SANKEY_NODE_WIDTH}
                  height={Math.max(node.inH - node.outH, 3)}
                  fill="url(#loss-hatch)"
                  stroke="var(--fg-strong)"
                  strokeWidth="1"
                />

                {isSelected && (
                  <rect
                    x={node.x - 4}
                    y={node.yTop - 4}
                    width={SANKEY_NODE_WIDTH + 8}
                    height={node.inH + 8}
                    fill="none"
                    stroke="var(--fg-strong)"
                    strokeWidth="1.25"
                    strokeDasharray="3 2"
                  />
                )}

                <text
                  x={node.centerX}
                  y={SANKEY_FLOW_TOP - 46}
                  textAnchor="middle"
                  className="svg-mono svg-stage-name"
                >
                  {isSelected ? `[ ${stage.shortName} ]` : stage.shortName}
                  {isCustomized ? ' *' : ''}
                </text>
                <text
                  x={node.centerX}
                  y={SANKEY_FLOW_TOP - 28}
                  textAnchor="middle"
                  className="svg-mono svg-stage-eff"
                >
                  {formatPercent(efficiency)}
                </text>
                <text
                  x={node.centerX}
                  y={SANKEY_FLOW_TOP - 12}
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
              x={SANKEY_GPU_X}
              y={SANKEY_FLOW_TOP}
              width={SANKEY_NODE_WIDTH}
              height={layout.gpuHeight}
              fill="var(--fg-strong)"
            />
            <text
              x={SANKEY_GPU_X + SANKEY_NODE_WIDTH}
              y={SANKEY_FLOW_TOP - 32}
              textAnchor="end"
              className="svg-mono svg-endpoint-title"
            >
              GPU Silicon
            </text>
            <text
              x={SANKEY_GPU_X + SANKEY_NODE_WIDTH}
              y={SANKEY_FLOW_TOP - 13}
              textAnchor="end"
              className="svg-mono svg-endpoint-value"
            >
              {formatPower(deliveredComputeMW)}
            </text>
            <text
              x={SANKEY_GPU_X + SANKEY_NODE_WIDTH}
              y={SANKEY_FLOW_TOP + layout.gpuHeight + 18}
              textAnchor="end"
              className="svg-mono svg-endpoint-sub"
            >
              {formatPercent(result.endToEndEfficiency)}
            </text>
          </g>
        </svg>
      </div>

      <p className="sankey-hint">
        [ SELECT ANY STAGE BAR TO INSPECT SEMICONDUCTOR TOPOLOGY &amp; TUNE EFFICIENCY LIVE ]
      </p>
    </div>
  );
}
