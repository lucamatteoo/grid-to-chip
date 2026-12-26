import {
  formatAmps,
  formatCurrency,
  formatKilograms,
  formatMetricTons,
  formatPercent,
  formatPower,
} from '../engine/format';
import type { ArchitectureSimulationResult } from '../engine/physics';

interface KpiStripProps {
  result: ArchitectureSimulationResult;
  currencySymbol: '€' | '$';
}

export function KpiStrip({ result, currencySymbol }: KpiStripProps) {
  const lossPercent = 1 - result.endToEndEfficiency;

  return (
    <section className="kpi-strip" aria-label="Key electrical and economic metrics">
      <div className="kpi-cell">
        <span className="kpi-label">Grid-to-Chip efficiency</span>
        <span className="tabular kpi-value kpi-value-gain">
          {formatPercent(result.endToEndEfficiency)}
        </span>
        <span className="kpi-detail">
          <span className="tabular">{formatPercent(lossPercent)}</span> lost across{' '}
          {result.stages.length} stages
        </span>
      </div>

      <div className="kpi-cell">
        <span className="kpi-label">Total facility draw</span>
        <span className="tabular kpi-value">{formatPower(result.totalFacilityMW)}</span>
        <span className="kpi-detail">
          Incl.{' '}
          <span className="tabular kpi-loss-text">
            {formatPower(result.coolingCascadePenaltyMW)}
          </span>{' '}
          cooling cascade
        </span>
      </div>

      <div className="kpi-cell">
        <span className="kpi-label">Annual electricity OpEx</span>
        <span className="tabular kpi-value">
          {formatCurrency(result.annualOpEx, currencySymbol)}
        </span>
        <span className="kpi-detail">
          5-year total:{' '}
          <span className="tabular">{formatCurrency(result.fiveYearOpEx, currencySymbol)}</span>
        </span>
      </div>

      <div className="kpi-cell">
        <span className="kpi-label">Rack busbar ({result.architecture.rackBusVoltageV} V DC)</span>
        <span className="tabular kpi-value">{formatAmps(result.rackCurrentAmps)}</span>
        <span className="kpi-detail">
          ~<span className="tabular">{formatKilograms(result.copperPerRackKg)}</span> Cu/rack ·{' '}
          <span className="tabular">{formatMetricTons(result.totalCopperMetricTons)}</span> campus
        </span>
      </div>

      <div className="kpi-cell">
        <span className="kpi-label">Annual CO₂ footprint</span>
        <span className="tabular kpi-value">{formatMetricTons(result.annualCo2MetricTons)}</span>
        <span className="kpi-detail">
          <span className="tabular">
            {Math.round(result.equivalentRacks).toLocaleString('en-US')}
          </span>{' '}
          equiv. racks · {result.gridToChipMultiplier.toFixed(2)}× grid/chip
        </span>
      </div>
    </section>
  );
}
