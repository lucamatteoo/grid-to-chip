import { RotateCcw } from 'lucide-react';
import { formatPower } from '../engine/format';
import type { PlanningMode, SimulationParams } from '../engine/physics';
import type { PowerArchitecture, RegionPreset, ScalePreset } from '../engine/schema';

interface ControlBarProps {
  architectures: PowerArchitecture[];
  activeArchId: string;
  onSelectArch: (id: string) => void;
  scalePresets: ScalePreset[];
  activeScaleId: string | null;
  onSelectScale: (preset: ScalePreset) => void;
  regionPresets: RegionPreset[];
  activeRegionId: string;
  onSelectRegion: (preset: RegionPreset) => void;
  params: SimulationParams;
  currencySymbol: '€' | '$';
  onChangeParams: (patch: Partial<SimulationParams>) => void;
  hasCustomOverrides: boolean;
  onResetAll: () => void;
}

export function ControlBar({
  architectures,
  activeArchId,
  onSelectArch,
  scalePresets,
  activeScaleId,
  onSelectScale,
  regionPresets,
  activeRegionId,
  onSelectRegion,
  params,
  currencySymbol,
  onChangeParams,
  hasCustomOverrides,
  onResetAll,
}: ControlBarProps) {
  const modeLabel =
    params.mode === 'fixed-it-load' ? 'Target GPU compute' : 'Utility substation cap';

  // Use a smooth logarithmic-feeling step scale so both 0.12 MW racks and 100 MW campuses feel natural
  const isSubMw = params.targetMW < 1;

  const setMode = (mode: PlanningMode) => {
    onChangeParams({ mode });
  };

  return (
    <section className="controls-shell" aria-label="Simulation parameters">
      {/* Row 1: Architecture selector + Planning Mode */}
      <div className="controls-top">
        <div className="control-group">
          <span className="control-label">Power architecture</span>
          <div className="segmented" role="tablist" aria-label="Power architecture">
            {architectures.map((arch) => {
              const active = arch.id === activeArchId;
              return (
                <button
                  key={arch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`seg-btn ${active ? 'is-active' : ''}`}
                  onClick={() => onSelectArch(arch.id)}
                >
                  {arch.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Planning lens</span>
          <div className="segmented" role="tablist" aria-label="Planning mode">
            <button
              type="button"
              role="tab"
              aria-selected={params.mode === 'fixed-it-load'}
              className={`seg-btn ${params.mode === 'fixed-it-load' ? 'is-active' : ''}`}
              onClick={() => setMode('fixed-it-load')}
            >
              Fixed IT load
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={params.mode === 'fixed-grid-feed'}
              className={`seg-btn ${params.mode === 'fixed-grid-feed' ? 'is-active' : ''}`}
              onClick={() => setMode('fixed-grid-feed')}
            >
              Fixed grid feed
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Scale & Region presets + Reset */}
      <div className="presets-row">
        <div className="preset-cluster">
          <span className="preset-label">Scale</span>
          {scalePresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip-btn ${activeScaleId === preset.id ? 'is-active' : ''}`}
              onClick={() => onSelectScale(preset)}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="preset-cluster">
          <span className="preset-label">Grid</span>
          {regionPresets.map((region) => (
            <button
              key={region.id}
              type="button"
              className={`chip-btn ${activeRegionId === region.id ? 'is-active' : ''}`}
              onClick={() => onSelectRegion(region)}
            >
              {region.name}
            </button>
          ))}

          {hasCustomOverrides && (
            <button type="button" className="reset-btn" onClick={onResetAll}>
              <RotateCcw size={13} strokeWidth={1.75} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Row 3: 1:1 Direct Manipulation Sliders */}
      <div className="sliders-grid">
        <label className="slider-field">
          <span className="slider-head">
            <span className="slider-name">{modeLabel}</span>
            <span className="tabular slider-value">{formatPower(params.targetMW)}</span>
          </span>
          <input
            type="range"
            min={isSubMw ? 0.05 : 1}
            max={isSubMw ? 1 : 200}
            step={isSubMw ? 0.01 : 1}
            value={params.targetMW}
            onChange={(event) => onChangeParams({ targetMW: Number(event.target.value) })}
          />
          <span className="slider-foot">
            <span>{isSubMw ? '50 kW' : '1 MW'}</span>
            <span>Rack density: {params.rackPowerKW} kW</span>
            <span>{isSubMw ? '1 MW' : '200 MW'}</span>
          </span>
        </label>

        <label className="slider-field">
          <span className="slider-head">
            <span className="slider-name">Cooling overhead (PUE cascade)</span>
            <span className="tabular slider-value">
              +{(params.coolingOverheadFactor * 100).toFixed(0)}%{' '}
              <span className="slider-sub">
                (PUE {(1 + params.coolingOverheadFactor).toFixed(2)})
              </span>
            </span>
          </span>
          <input
            type="range"
            min={0.05}
            max={0.6}
            step={0.01}
            value={params.coolingOverheadFactor}
            onChange={(event) =>
              onChangeParams({ coolingOverheadFactor: Number(event.target.value) })
            }
          />
          <span className="slider-foot">
            <span>Liquid 1.05</span>
            <span>Chilled 1.25</span>
            <span>Legacy Air 1.60</span>
          </span>
        </label>

        <label className="slider-field">
          <span className="slider-head">
            <span className="slider-name">Electricity tariff</span>
            <span className="tabular slider-value">
              {currencySymbol}
              {params.electricityPricePerKWh.toFixed(3)} / kWh
            </span>
          </span>
          <input
            type="range"
            min={0.03}
            max={0.32}
            step={0.005}
            value={params.electricityPricePerKWh}
            onChange={(event) =>
              onChangeParams({ electricityPricePerKWh: Number(event.target.value) })
            }
          />
          <span className="slider-foot">
            <span>{currencySymbol}0.03</span>
            <span>{params.gridCarbonGPerKWh} gCO₂/kWh</span>
            <span>{currencySymbol}0.32</span>
          </span>
        </label>
      </div>
    </section>
  );
}
