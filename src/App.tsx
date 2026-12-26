import { useState } from 'react';
import { ComparePanel } from './components/ComparePanel';
import { ControlBar } from './components/ControlBar';
import { KpiStrip } from './components/KpiStrip';
import { SankeyDiagram } from './components/SankeyDiagram';
import { StageInspector } from './components/StageInspector';
import {
  compareArchitectures,
  type SimulationParams,
  type StageEfficiencyOverrides,
  simulateArchitecture,
} from './engine/physics';
import { CATALOG, type RegionPreset, type ScalePreset } from './engine/schema';
import './styles/app.css';

function requireItem<T>(item: T | undefined, label: string): T {
  if (item === undefined) {
    throw new Error(`Architecture catalog missing required ${label}.`);
  }
  return item;
}

const DEFAULT_SCALE: ScalePreset = requireItem(
  CATALOG.scalePresets[2] ?? CATALOG.scalePresets[0],
  'default scale preset',
);
const DEFAULT_REGION: RegionPreset = requireItem(CATALOG.regionPresets[0], 'default region preset');

const INITIAL_PARAMS: SimulationParams = {
  targetMW: DEFAULT_SCALE.targetMW,
  rackPowerKW: DEFAULT_SCALE.rackPowerKW,
  coolingOverheadFactor: DEFAULT_SCALE.coolingOverheadFactor,
  electricityPricePerKWh: DEFAULT_REGION.electricityPricePerKWh,
  gridCarbonGPerKWh: DEFAULT_REGION.gridCarbonGPerKWh,
  hoursPerYear: 8760,
  mode: 'fixed-it-load',
};

type OverridesByArch = Record<string, Record<string, number>>;

export function App() {
  const [activeArchId, setActiveArchId] = useState<string>('hvdc-800v-wbg');
  const [baselineArchId, setBaselineArchId] = useState<string>('legacy-ac-54v');
  const [activeScaleId, setActiveScaleId] = useState<string | null>(DEFAULT_SCALE.id);
  const [activeRegionId, setActiveRegionId] = useState<string>(DEFAULT_REGION.id);
  const [params, setParams] = useState<SimulationParams>(INITIAL_PARAMS);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [overridesByArch, setOverridesByArch] = useState<OverridesByArch>({});

  const activeArchitecture = requireItem(
    CATALOG.architectures.find((a) => a.id === activeArchId) ?? CATALOG.architectures[0],
    'active architecture',
  );
  const baselineArchitecture = requireItem(
    CATALOG.architectures.find((a) => a.id === baselineArchId) ?? CATALOG.architectures[0],
    'baseline architecture',
  );
  const activeRegion = CATALOG.regionPresets.find((r) => r.id === activeRegionId) ?? DEFAULT_REGION;

  const activeOverrides: StageEfficiencyOverrides = overridesByArch[activeArchitecture.id] ?? {};
  const baselineOverrides: StageEfficiencyOverrides =
    overridesByArch[baselineArchitecture.id] ?? {};

  // Pure derived calculations — zero useEffect sync bugs (@poteto hard rule)
  const simulation = simulateArchitecture(activeArchitecture, params, activeOverrides);
  const baselineSimulation = simulateArchitecture(baselineArchitecture, params, baselineOverrides);
  const comparisonDelta = compareArchitectures(baselineSimulation, simulation);

  const selectedStage = simulation.stages.find((item) => item.stage.id === selectedStageId) ?? null;

  const customizedStageIds = new Set(Object.keys(activeOverrides));
  const totalCustomStages = Object.values(overridesByArch).reduce(
    (sum, map) => sum + Object.keys(map).length,
    0,
  );

  const hasCustomOverrides =
    activeScaleId === null ||
    params.electricityPricePerKWh !== activeRegion.electricityPricePerKWh ||
    params.mode !== 'fixed-it-load' ||
    totalCustomStages > 0;

  const handleSelectArch = (id: string) => {
    setActiveArchId(id);
    setSelectedStageId(null);
  };

  const handleSelectScale = (preset: ScalePreset) => {
    setActiveScaleId(preset.id);
    setParams((prev) => ({
      ...prev,
      targetMW: preset.targetMW,
      rackPowerKW: preset.rackPowerKW,
      coolingOverheadFactor: preset.coolingOverheadFactor,
    }));
  };

  const handleSelectRegion = (region: RegionPreset) => {
    setActiveRegionId(region.id);
    setParams((prev) => ({
      ...prev,
      electricityPricePerKWh: region.electricityPricePerKWh,
      gridCarbonGPerKWh: region.gridCarbonGPerKWh,
    }));
  };

  const handleChangeParams = (patch: Partial<SimulationParams>) => {
    if (patch.targetMW !== undefined || patch.coolingOverheadFactor !== undefined) {
      setActiveScaleId(null);
    }
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleChangeStageEfficiency = (stageId: string, efficiency: number) => {
    setOverridesByArch((prev) => ({
      ...prev,
      [activeArchitecture.id]: {
        ...(prev[activeArchitecture.id] ?? {}),
        [stageId]: efficiency,
      },
    }));
  };

  const handleResetStage = (stageId: string) => {
    setOverridesByArch((prev) => {
      const current = prev[activeArchitecture.id];
      if (!current) {
        return prev;
      }
      const nextArchMap = { ...current };
      delete nextArchMap[stageId];
      return {
        ...prev,
        [activeArchitecture.id]: nextArchMap,
      };
    });
  };

  const handleResetAll = () => {
    setActiveScaleId(DEFAULT_SCALE.id);
    setActiveRegionId(DEFAULT_REGION.id);
    setParams(INITIAL_PARAMS);
    setOverridesByArch({});
    setSelectedStageId(null);
  };

  return (
    <div className="page">
      <header className="site-header">
        <div className="brand-block">
          <h1 className="site-title">grid-to-chip</h1>
          <p className="site-subtitle">
            AI data center power-chain physics, thermal cascade, and TCO
          </p>
        </div>
        <nav className="header-links" aria-label="Project links">
          <a
            className="header-link"
            href="https://github.com/lucamatteoo/grid-to-chip"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <span className="tabular">v{CATALOG.version}</span>
        </nav>
      </header>

      <main>
        <ControlBar
          architectures={CATALOG.architectures}
          activeArchId={activeArchitecture.id}
          onSelectArch={handleSelectArch}
          scalePresets={CATALOG.scalePresets}
          activeScaleId={activeScaleId}
          onSelectScale={handleSelectScale}
          regionPresets={CATALOG.regionPresets}
          activeRegionId={activeRegion.id}
          onSelectRegion={handleSelectRegion}
          params={params}
          currencySymbol={activeRegion.currencySymbol}
          onChangeParams={handleChangeParams}
          hasCustomOverrides={hasCustomOverrides}
          onResetAll={handleResetAll}
        />

        <SankeyDiagram
          result={simulation}
          selectedStageId={selectedStageId}
          customizedStageIds={customizedStageIds}
          onSelectStage={setSelectedStageId}
        />

        {selectedStage && (
          <StageInspector
            stageFlow={selectedStage}
            isCustomized={customizedStageIds.has(selectedStage.stage.id)}
            onChangeEfficiency={handleChangeStageEfficiency}
            onResetStage={handleResetStage}
            onClose={() => setSelectedStageId(null)}
          />
        )}

        <KpiStrip result={simulation} currencySymbol={activeRegion.currencySymbol} />

        <ComparePanel
          architectures={CATALOG.architectures}
          baselineArchId={baselineArchitecture.id}
          targetArchId={activeArchitecture.id}
          onSelectBaseline={setBaselineArchId}
          onSelectTarget={handleSelectArch}
          delta={comparisonDelta}
          currencySymbol={activeRegion.currencySymbol}
        />
      </main>

      <footer className="site-footer">
        <p className="footer-disclaimer">{CATALOG.disclaimer}</p>
        <span className="tabular">MIT License · Open-Source Reference Tool</span>
      </footer>
    </div>
  );
}
