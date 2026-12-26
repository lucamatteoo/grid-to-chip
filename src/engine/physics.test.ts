import { describe, expect, it } from 'vitest';
import { compareArchitectures, type SimulationParams, simulateArchitecture } from './physics';
import { CATALOG, parseArchitectureCatalog } from './schema';

const DEFAULT_PARAMS: SimulationParams = {
  targetMW: 100,
  rackPowerKW: 600,
  coolingOverheadFactor: 0.2,
  electricityPricePerKWh: 0.12,
  gridCarbonGPerKWh: 380,
  hoursPerYear: 8760,
  mode: 'fixed-it-load',
};

describe('architectures.json schema validation (hard guardrail)', () => {
  it('validates the shipped public catalog cleanly', () => {
    expect(CATALOG.architectures.length).toBeGreaterThanOrEqual(3);
    expect(CATALOG.scalePresets.length).toBeGreaterThanOrEqual(3);
    expect(CATALOG.regionPresets.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects malformed architecture presets (e.g. efficiency > 100%)', () => {
    const broken = structuredClone(CATALOG);
    const firstArch = broken.architectures[0];
    const firstStage = firstArch?.stages[0];
    if (!firstStage) {
      throw new Error('Expected at least one stage in test fixture.');
    }
    firstStage.defaultEfficiency = 1.05;

    expect(() => parseArchitectureCatalog(broken)).toThrow();
  });
});

describe('grid-to-chip physics engine invariants', () => {
  it('conserves energy across every shipped architecture in fixed-it-load mode', () => {
    for (const arch of CATALOG.architectures) {
      const result = simulateArchitecture(arch, DEFAULT_PARAMS);

      // Exact conservation: Grid In === Delivered Compute + Sum(Stage Losses)
      const stageLossSum = result.stages.reduce((acc, s) => acc + s.lossMW, 0);
      expect(result.deliveredComputeMW).toBeCloseTo(DEFAULT_PARAMS.targetMW, 9);
      expect(result.totalConversionLossMW).toBeCloseTo(stageLossSum, 9);
      expect(result.gridPowerInMW).toBeCloseTo(
        result.deliveredComputeMW + result.totalConversionLossMW,
        9,
      );

      // Share of total losses sums to 1.0
      const shareSum = result.stages.reduce((acc, s) => acc + s.shareOfTotalLoss, 0);
      expect(shareSum).toBeCloseTo(1, 9);
    }
  });

  it('conserves total substation feed in power-constrained fixed-grid-feed mode', () => {
    const constrainedParams: SimulationParams = {
      ...DEFAULT_PARAMS,
      targetMW: 100,
      mode: 'fixed-grid-feed',
    };

    for (const arch of CATALOG.architectures) {
      const result = simulateArchitecture(arch, constrainedParams);

      // Substation meter draw MUST equal the 100 MW utility cap
      expect(result.totalFacilityMW).toBeCloseTo(100, 9);
      expect(result.gridPowerInMW + result.totalCoolingMW).toBeCloseTo(100, 9);
      expect(result.gridPowerInMW).toBeCloseTo(
        result.deliveredComputeMW + result.totalConversionLossMW,
        9,
      );
    }
  });

  it('applies the Schneider cooling cascade only to indoor conversion losses', () => {
    const legacy = CATALOG.architectures.find((a) => a.id === 'legacy-ac-54v');
    if (!legacy) {
      throw new Error('legacy-ac-54v preset missing');
    }

    const result = simulateArchitecture(legacy, DEFAULT_PARAMS);
    const outdoorStage = result.stages.find((s) => s.stage.location === 'outdoor');
    const indoorStage = result.stages.find((s) => s.stage.location === 'indoor');

    expect(outdoorStage?.coolingPenaltyMW).toBe(0);
    expect(indoorStage?.coolingPenaltyMW).toBeCloseTo(
      (indoorStage?.lossMW ?? 0) * DEFAULT_PARAMS.coolingOverheadFactor,
      9,
    );

    const zeroCooling = simulateArchitecture(legacy, {
      ...DEFAULT_PARAMS,
      coolingOverheadFactor: 0,
    });
    expect(zeroCooling.totalCoolingMW).toBe(0);
    expect(zeroCooling.coolingCascadePenaltyMW).toBe(0);
  });

  it('reproduces NVIDIA/SemiAnalysis rack current & copper physics (54V vs 800V at 1 MW)', () => {
    const legacy = CATALOG.architectures.find((a) => a.id === 'legacy-ac-54v');
    const hvdc = CATALOG.architectures.find((a) => a.id === 'hvdc-800v-wbg');
    if (!legacy || !hvdc) {
      throw new Error('Core presets missing');
    }

    const oneMwRackParams: SimulationParams = {
      ...DEFAULT_PARAMS,
      targetMW: 1,
      rackPowerKW: 1000,
    };

    const legacyRes = simulateArchitecture(legacy, oneMwRackParams);
    const hvdcRes = simulateArchitecture(hvdc, oneMwRackParams);

    // 1 MW / 54 V = 18,518.5 A (~200 kg copper); 1 MW / 800 V = 1,250 A (~110 kg, 45% reduction)
    expect(legacyRes.rackCurrentAmps).toBeCloseTo(18518.52, 1);
    expect(hvdcRes.rackCurrentAmps).toBeCloseTo(1250, 5);
    expect(legacyRes.copperPerRackKg).toBeCloseTo(200, 5);
    expect(hvdcRes.copperPerRackKg).toBeCloseTo(110, 5);

    const delta = compareArchitectures(legacyRes, hvdcRes);
    expect(delta.copperReductionRatio).toBeCloseTo(0.45, 5);
    expect(delta.rackCurrentReductionRatio).toBeGreaterThan(0.93);
  });

  it('proves 800V HVDC unlocks substantial extra GPU compute MW under fixed 100 MW grid feed', () => {
    const legacy = CATALOG.architectures.find((a) => a.id === 'legacy-ac-54v');
    const hvdc = CATALOG.architectures.find((a) => a.id === 'hvdc-800v-wbg');
    if (!legacy || !hvdc) {
      throw new Error('Core presets missing');
    }

    const gridParams: SimulationParams = {
      ...DEFAULT_PARAMS,
      targetMW: 100,
      mode: 'fixed-grid-feed',
    };

    const baseline = simulateArchitecture(legacy, gridParams);
    const target = simulateArchitecture(hvdc, gridParams);
    const delta = compareArchitectures(baseline, target);

    expect(delta.efficiencyGainPoints).toBeGreaterThan(0.08);
    expect(delta.unlockedComputeMW).toBeGreaterThan(7);
    expect(delta.unlockedRacks).toBeGreaterThan(10);
    expect(delta.facilityPowerSavedMW).toBeCloseTo(0, 9);
  });

  it('clamps custom stage efficiency overrides safely within physical stage bounds', () => {
    const hvdc = CATALOG.architectures.find((a) => a.id === 'hvdc-800v-wbg');
    const firstStage = hvdc?.stages[0];
    if (!hvdc || !firstStage) {
      throw new Error('hvdc preset missing');
    }

    const tooHigh = simulateArchitecture(hvdc, DEFAULT_PARAMS, { [firstStage.id]: 1.5 });
    const tooLow = simulateArchitecture(hvdc, DEFAULT_PARAMS, { [firstStage.id]: 0.1 });

    expect(tooHigh.stages[0]?.efficiency).toBe(firstStage.maxEfficiency);
    expect(tooLow.stages[0]?.efficiency).toBe(firstStage.minEfficiency);
  });
});
