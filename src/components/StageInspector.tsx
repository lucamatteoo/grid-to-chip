import { RotateCcw, X } from 'lucide-react';
import { formatPercent, formatPower } from '../engine/format';
import type { StageFlowResult } from '../engine/physics';

interface StageInspectorProps {
  stageFlow: StageFlowResult;
  isCustomized: boolean;
  onChangeEfficiency: (stageId: string, efficiency: number) => void;
  onResetStage: (stageId: string) => void;
  onClose: () => void;
}

export function StageInspector({
  stageFlow,
  isCustomized,
  onChangeEfficiency,
  onResetStage,
  onClose,
}: StageInspectorProps) {
  const { stage, efficiency, inputMW, outputMW, lossMW, coolingPenaltyMW, shareOfTotalLoss } =
    stageFlow;

  return (
    <section className="stage-inspector" aria-label={`Stage inspector for ${stage.name}`}>
      <div className="inspector-head">
        <div className="inspector-title-row">
          <h2 className="inspector-title">{stage.name}</h2>
          <span className="tabular inspector-tag">{stage.voltageConversion}</span>
          <span className="inspector-tag">
            {stage.location === 'outdoor'
              ? 'Outdoor (no chiller load)'
              : 'Indoor (cooling cascade)'}
          </span>
          {isCustomized && <span className="inspector-tag inspector-tag-custom">Tuned</span>}
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close stage inspector"
          onClick={onClose}
        >
          <X size={15} strokeWidth={1.75} />
        </button>
      </div>

      <div className="inspector-body">
        <div className="inspector-info">
          <p className="inspector-tech">{stage.technology}</p>
          <p className="inspector-note">{stage.note}</p>

          <div className="inspector-metrics">
            <div>
              <span className="inspector-metric-label">Stage input</span>
              <span className="tabular inspector-metric-val">{formatPower(inputMW)}</span>
            </div>
            <div>
              <span className="inspector-metric-label">Stage output</span>
              <span className="tabular inspector-metric-val">{formatPower(outputMW)}</span>
            </div>
            <div>
              <span className="inspector-metric-label">Thermal loss</span>
              <span className="tabular inspector-metric-val inspector-loss">
                −{formatPower(lossMW)} ({formatPercent(shareOfTotalLoss)})
              </span>
            </div>
            <div>
              <span className="inspector-metric-label">Cooling cascade</span>
              <span className="tabular inspector-metric-val">
                {coolingPenaltyMW > 0 ? `+${formatPower(coolingPenaltyMW)}` : '0 kW'}
              </span>
            </div>
          </div>
        </div>

        <div className="inspector-tuner">
          <label className="slider-field">
            <span className="slider-head">
              <span className="slider-name">Stage efficiency</span>
              <span className="tabular slider-value">{formatPercent(efficiency)}</span>
            </span>
            <input
              type="range"
              min={stage.minEfficiency}
              max={stage.maxEfficiency}
              step={0.001}
              value={efficiency}
              onChange={(event) => onChangeEfficiency(stage.id, Number(event.target.value))}
            />
            <span className="slider-foot">
              <span>{formatPercent(stage.minEfficiency)}</span>
              <span>Default {formatPercent(stage.defaultEfficiency)}</span>
              <span>{formatPercent(stage.maxEfficiency)}</span>
            </span>
          </label>

          {isCustomized && (
            <button
              type="button"
              className="reset-btn inspector-reset"
              onClick={() => onResetStage(stage.id)}
            >
              <RotateCcw size={13} strokeWidth={1.75} />
              Reset to {formatPercent(stage.defaultEfficiency)}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
