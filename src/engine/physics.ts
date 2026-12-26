import type { ConversionStage, PowerArchitecture } from './schema';

export type PlanningMode = 'fixed-it-load' | 'fixed-grid-feed';

export interface SimulationParams {
  /**
   * In 'fixed-it-load' mode: target GPU/silicon compute power delivered (MW).
   * In 'fixed-grid-feed' mode: fixed utility substation electrical budget including cooling (MW).
   */
  targetMW: number;
  /** Single rack power density in kW (used for busbar current I = P/V & copper estimates). */
  rackPowerKW: number;
  /** Cooling electricity per W of indoor heat rejected: k_cool = PUE_cooling - 1 (e.g. 0.20). */
  coolingOverheadFactor: number;
  /** Industrial electricity price per kWh in chosen currency. */
  electricityPricePerKWh: number;
  /** Grid carbon intensity in gCO2 / kWh. */
  gridCarbonGPerKWh: number;
  /** Operating hours per year (8760 = 24/7 continuous AI cluster). */
  hoursPerYear: number;
  /** Planning lens: fixed compute target vs. power-constrained substation feed. */
  mode: PlanningMode;
}

export interface StageFlowResult {
  stage: ConversionStage;
  efficiency: number;
  inputMW: number;
  outputMW: number;
  lossMW: number;
  coolingPenaltyMW: number;
  shareOfTotalLoss: number;
}

export interface ArchitectureSimulationResult {
  architecture: PowerArchitecture;
  mode: PlanningMode;
  endToEndEfficiency: number;
  /** Electrical power entering Stage 1 (Grid -> Power Chain, excluding chiller electricity). */
  gridPowerInMW: number;
  /** Useful electrical power reaching GPU silicon after the final VRM stage. */
  deliveredComputeMW: number;
  /** Sum of all electrical conversion/distribution losses across stages. */
  totalConversionLossMW: number;
  /** Portion of conversion losses rejected inside the facility (loads chillers/CDUs). */
  indoorConversionLossMW: number;
  /** Cooling electricity needed strictly for useful compute heat (k_cool * deliveredComputeMW). */
  baseComputeCoolingMW: number;
  /** Extra cooling electricity triggered solely by indoor conversion losses (Schneider Cascade). */
  coolingCascadePenaltyMW: number;
  /** Total cooling electricity (baseComputeCoolingMW + coolingCascadePenaltyMW). */
  totalCoolingMW: number;
  /** Total utility substation meter draw: gridPowerInMW + totalCoolingMW. */
  totalFacilityMW: number;
  /** Effective Grid-to-Chip facility multiplier: totalFacilityMW / deliveredComputeMW. */
  gridToChipMultiplier: number;
  /** Number of racks equivalent to deliveredComputeMW at rackPowerKW. */
  equivalentRacks: number;
  /** In-rack DC busbar current per rack: I = (rackPowerKW * 1000) / rackBusVoltageV [A]. */
  rackCurrentAmps: number;
  /** Estimated in-rack & pod distribution copper mass per rack [kg]. */
  copperPerRackKg: number;
  /** Estimated total campus distribution copper mass [metric tons]. */
  totalCopperMetricTons: number;
  /** Annual facility electricity consumption [MWh/yr]. */
  annualEnergyMWh: number;
  /** Annual electricity operating cost in user currency. */
  annualOpEx: number;
  /** Five-year electricity operating cost in user currency. */
  fiveYearOpEx: number;
  /** Annual facility CO2 emissions [metric tons/yr]. */
  annualCo2MetricTons: number;
  /** Stage-by-stage breakdown from grid entry to GPU core. */
  stages: StageFlowResult[];
}

export interface ComparisonDelta {
  baseline: ArchitectureSimulationResult;
  target: ArchitectureSimulationResult;
  /** Percentage-point gain in Grid-to-Chip efficiency (e.g., +0.101 = +10.1 pp). */
  efficiencyGainPoints: number;
  /** Relative reduction in power-chain conversion losses (0..1, e.g. 0.48 = 48% fewer losses). */
  lossReductionRatio: number;
  /** Saved total facility draw [MW] (positive = target uses less power; ~0 in fixed-grid-feed). */
  facilityPowerSavedMW: number;
  /** Unlocked extra GPU compute power [MW] (0 in fixed-it-load; positive in fixed-grid-feed). */
  unlockedComputeMW: number;
  /** Equivalent additional racks unlocked at fixed grid feed. */
  unlockedRacks: number;
  /** Saved conversion loss MW (power chain only). */
  conversionLossSavedMW: number;
  /** Saved cooling cascade penalty MW. */
  coolingCascadeSavedMW: number;
  /** Annual electricity savings [MWh/yr]. */
  annualEnergySavedMWh: number;
  /** Annual OpEx savings in user currency. */
  annualOpExSaved: number;
  /** 5-year OpEx savings in user currency. */
  fiveYearOpExSaved: number;
  /** Annual CO2 avoided [metric tons/yr]. */
  annualCo2SavedMetricTons: number;
  /** Rack current reduction ratio (e.g. 0.9325 = 93.25% lower current). */
  rackCurrentReductionRatio: number;
  /** Campus copper mass saved [metric tons]. */
  copperSavedMetricTons: number;
  /** Relative copper mass reduction ratio. */
  copperReductionRatio: number;
}

export type StageEfficiencyOverrides = Readonly<Record<string, number>>;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function resolveStageEfficiency(
  stage: ConversionStage,
  overrides?: StageEfficiencyOverrides,
): number {
  const custom = overrides?.[stage.id];
  if (custom === undefined || Number.isNaN(custom)) {
    return stage.defaultEfficiency;
  }
  return clamp(custom, stage.minEfficiency, stage.maxEfficiency);
}

export function simulateArchitecture(
  architecture: PowerArchitecture,
  params: SimulationParams,
  overrides?: StageEfficiencyOverrides,
): ArchitectureSimulationResult {
  const safeTargetMW = Math.max(params.targetMW, 0.001);
  const safeRackKW = Math.max(params.rackPowerKW, 1);
  const safeCoolingFactor = Math.max(params.coolingOverheadFactor, 0);
  const safeHours = Math.max(params.hoursPerYear, 1);

  // First pass on a unit input (1.0 MW entering stage 1) to derive exact linear ratios.
  let unitFlow = 1;
  let unitIndoorLoss = 0;

  const resolvedEfficiencies = architecture.stages.map((stage) => {
    const eff = resolveStageEfficiency(stage, overrides);
    const out = unitFlow * eff;
    const loss = unitFlow - out;
    if (stage.location === 'indoor') {
      unitIndoorLoss += loss;
    }
    unitFlow = out;
    return eff;
  });

  const endToEndEfficiency = unitFlow;

  // Total facility draw per 1 MW entering Stage 1:
  // P_facility / P_in1 = 1 + k_cool * (eta_total + unitIndoorLoss)
  const facilityPerGridInRatio = 1 + safeCoolingFactor * (endToEndEfficiency + unitIndoorLoss);

  const gridPowerInMW =
    params.mode === 'fixed-it-load'
      ? safeTargetMW / endToEndEfficiency
      : safeTargetMW / facilityPerGridInRatio;

  // Forward pass with actual MW flows.
  let currentMW = gridPowerInMW;
  let totalConversionLossMW = 0;
  let indoorConversionLossMW = 0;

  const rawStages = architecture.stages.map((stage, index) => {
    const efficiency = resolvedEfficiencies[index] ?? stage.defaultEfficiency;
    const inputMW = currentMW;
    const outputMW = inputMW * efficiency;
    const lossMW = inputMW - outputMW;
    const coolingPenaltyMW = stage.location === 'indoor' ? lossMW * safeCoolingFactor : 0;

    totalConversionLossMW += lossMW;
    if (stage.location === 'indoor') {
      indoorConversionLossMW += lossMW;
    }

    currentMW = outputMW;

    return {
      stage,
      efficiency,
      inputMW,
      outputMW,
      lossMW,
      coolingPenaltyMW,
    };
  });

  const deliveredComputeMW = currentMW;
  const stages: StageFlowResult[] = rawStages.map((item) => ({
    ...item,
    shareOfTotalLoss: totalConversionLossMW > 0 ? item.lossMW / totalConversionLossMW : 0,
  }));

  const baseComputeCoolingMW = deliveredComputeMW * safeCoolingFactor;
  const coolingCascadePenaltyMW = indoorConversionLossMW * safeCoolingFactor;
  const totalCoolingMW = baseComputeCoolingMW + coolingCascadePenaltyMW;
  const totalFacilityMW = gridPowerInMW + totalCoolingMW;
  const gridToChipMultiplier = totalFacilityMW / deliveredComputeMW;

  const equivalentRacks = (deliveredComputeMW * 1000) / safeRackKW;
  const rackCurrentAmps = (safeRackKW * 1000) / architecture.rackBusVoltageV;
  const copperPerRackKg = (safeRackKW / 1000) * architecture.copperKgPerMW;
  const totalCopperMetricTons = (deliveredComputeMW * architecture.copperKgPerMW) / 1000;

  const annualEnergyMWh = totalFacilityMW * safeHours;
  const annualOpEx = annualEnergyMWh * 1000 * params.electricityPricePerKWh;
  const fiveYearOpEx = annualOpEx * 5;
  const annualCo2MetricTons = (annualEnergyMWh * params.gridCarbonGPerKWh) / 1000;

  return {
    architecture,
    mode: params.mode,
    endToEndEfficiency,
    gridPowerInMW,
    deliveredComputeMW,
    totalConversionLossMW,
    indoorConversionLossMW,
    baseComputeCoolingMW,
    coolingCascadePenaltyMW,
    totalCoolingMW,
    totalFacilityMW,
    gridToChipMultiplier,
    equivalentRacks,
    rackCurrentAmps,
    copperPerRackKg,
    totalCopperMetricTons,
    annualEnergyMWh,
    annualOpEx,
    fiveYearOpEx,
    annualCo2MetricTons,
    stages,
  };
}

export function compareArchitectures(
  baseline: ArchitectureSimulationResult,
  target: ArchitectureSimulationResult,
): ComparisonDelta {
  const efficiencyGainPoints = target.endToEndEfficiency - baseline.endToEndEfficiency;
  const conversionLossSavedMW = baseline.totalConversionLossMW - target.totalConversionLossMW;
  const lossReductionRatio =
    baseline.totalConversionLossMW > 0 ? conversionLossSavedMW / baseline.totalConversionLossMW : 0;

  const facilityPowerSavedMW = baseline.totalFacilityMW - target.totalFacilityMW;
  const unlockedComputeMW = target.deliveredComputeMW - baseline.deliveredComputeMW;
  const unlockedRacks = target.equivalentRacks - baseline.equivalentRacks;
  const coolingCascadeSavedMW = baseline.coolingCascadePenaltyMW - target.coolingCascadePenaltyMW;

  const annualEnergySavedMWh = baseline.annualEnergyMWh - target.annualEnergyMWh;
  const annualOpExSaved = baseline.annualOpEx - target.annualOpEx;
  const fiveYearOpExSaved = baseline.fiveYearOpEx - target.fiveYearOpEx;
  const annualCo2SavedMetricTons = baseline.annualCo2MetricTons - target.annualCo2MetricTons;

  const rackCurrentReductionRatio =
    baseline.rackCurrentAmps > 0
      ? (baseline.rackCurrentAmps - target.rackCurrentAmps) / baseline.rackCurrentAmps
      : 0;

  // Compare copper at equivalent delivered MW (baseline scale) so copper savings stay apples-to-apples.
  const baselineCopperPerMW = baseline.architecture.copperKgPerMW;
  const targetCopperPerMW = target.architecture.copperKgPerMW;
  const copperReductionRatio =
    baselineCopperPerMW > 0 ? (baselineCopperPerMW - targetCopperPerMW) / baselineCopperPerMW : 0;
  const copperSavedMetricTons =
    (baseline.deliveredComputeMW * (baselineCopperPerMW - targetCopperPerMW)) / 1000;

  return {
    baseline,
    target,
    efficiencyGainPoints,
    lossReductionRatio,
    facilityPowerSavedMW,
    unlockedComputeMW,
    unlockedRacks,
    conversionLossSavedMW,
    coolingCascadeSavedMW,
    annualEnergySavedMWh,
    annualOpExSaved,
    fiveYearOpExSaved,
    annualCo2SavedMetricTons,
    rackCurrentReductionRatio,
    copperSavedMetricTons,
    copperReductionRatio,
  };
}
