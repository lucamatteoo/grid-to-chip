import { ArrowRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import {
  formatAmps,
  formatCurrency,
  formatKilograms,
  formatMetricTons,
  formatPercent,
  formatPower,
} from '../engine/format';
import type { ComparisonDelta } from '../engine/physics';
import type { PowerArchitecture } from '../engine/schema';

interface ComparePanelProps {
  architectures: PowerArchitecture[];
  baselineArchId: string;
  targetArchId: string;
  onSelectBaseline: (id: string) => void;
  onSelectTarget: (id: string) => void;
  delta: ComparisonDelta;
  currencySymbol: '€' | '$';
}

function formatSignedPoints(points: number): string {
  const sign = points >= 0 ? '+' : '';
  return `${sign}${(points * 100).toFixed(1)} pp`;
}

function formatSignedPower(mw: number): string {
  const sign = mw >= 0 ? '+' : '−';
  return `${sign}${formatPower(Math.abs(mw))}`;
}

export function ComparePanel({
  architectures,
  baselineArchId,
  targetArchId,
  onSelectBaseline,
  onSelectTarget,
  delta,
  currencySymbol,
}: ComparePanelProps) {
  const [copied, setCopied] = useState(false);
  const { baseline, target } = delta;
  const isFixedGrid = target.mode === 'fixed-grid-feed';
  const sameArch = baseline.architecture.id === target.architecture.id;

  const baseLossShare = 1 - baseline.endToEndEfficiency;
  const targetLossShare = 1 - target.endToEndEfficiency;
  const maxLossShare = Math.max(baseLossShare, targetLossShare, 0.01);

  const uniqueReferences = Array.from(
    new Set([...baseline.architecture.references, ...target.architecture.references]),
  );

  const handleCopySummary = async () => {
    const lines = [
      `WAYNE RESEARCH — grid-to-chip: ${baseline.architecture.shortName} -> ${target.architecture.shortName}`,
      `Mode: ${isFixedGrid ? 'Fixed Grid Feed (Power-Constrained)' : 'Fixed IT Compute Load'}`,
      `Grid-to-Chip Efficiency: ${formatPercent(baseline.endToEndEfficiency)} -> ${formatPercent(target.endToEndEfficiency)} (${formatSignedPoints(delta.efficiencyGainPoints)})`,
      isFixedGrid
        ? `Unlocked GPU Compute: ${formatSignedPower(delta.unlockedComputeMW)} (+${Math.round(delta.unlockedRacks)} racks on same utility feed)`
        : `Annual OpEx Saved: ${formatCurrency(delta.annualOpExSaved, currencySymbol)} / yr (5-yr: ${formatCurrency(delta.fiveYearOpExSaved, currencySymbol)}) · ${formatPower(delta.facilityPowerSavedMW)} saved`,
      `Rack Busbar Current: ${formatAmps(baseline.rackCurrentAmps)} @ ${baseline.architecture.rackBusVoltageV}V -> ${formatAmps(target.rackCurrentAmps)} @ ${target.architecture.rackBusVoltageV}V`,
      `Copper Benchmark: ${formatKilograms(baseline.copperPerRackKg)}/rack -> ${formatKilograms(target.copperPerRackKg)}/rack`,
      `Simulator: https://lucamatteoo.github.io/grid-to-chip/ | Research: https://wayneresearch.com/`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="compare-section" aria-label="Architecture comparison and business case">
      <div className="compare-header">
        <div>
          <h2 className="section-title">Architecture Comparison &amp; Business Case</h2>
          <p className="section-subtitle">
            {isFixedGrid
              ? 'Power-constrained utility feed: efficiency gains translate directly into extra usable GPU compute MW.'
              : 'Fixed GPU compute target: efficiency gains cut facility power draw, chiller load, OpEx, and CO₂.'}
          </p>
        </div>

        <div className="compare-pickers">
          <label className="picker-label">
            <span>Baseline</span>
            <select
              value={baselineArchId}
              onChange={(event) => onSelectBaseline(event.target.value)}
            >
              {architectures.map((arch) => (
                <option key={arch.id} value={arch.id}>
                  {arch.shortName}
                </option>
              ))}
            </select>
          </label>

          <ArrowRight size={13} strokeWidth={1.5} className="picker-arrow" aria-hidden="true" />

          <label className="picker-label">
            <span>Target</span>
            <select value={targetArchId} onChange={(event) => onSelectTarget(event.target.value)}>
              {architectures.map((arch) => (
                <option key={arch.id} value={arch.id}>
                  {arch.shortName}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="copy-btn" onClick={handleCopySummary}>
            {copied ? <Check size={12} strokeWidth={1.75} /> : <Copy size={12} strokeWidth={1.5} />}
            {copied ? 'Copied' : 'Copy summary'}
          </button>
        </div>
      </div>

      {/* Headline Delta Strip — inverted primary anchor */}
      <div className="delta-strip">
        {isFixedGrid ? (
          <>
            <div className="delta-cell delta-cell-primary">
              <span className="kpi-label">Unlocked GPU compute</span>
              <span className="tabular delta-value">
                {formatSignedPower(delta.unlockedComputeMW)}
              </span>
              <span className="kpi-detail">
                {delta.unlockedRacks >= 0 ? '+' : ''}
                {Math.round(delta.unlockedRacks).toLocaleString('en-US')} extra AI racks on the same
                grid feed
              </span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Conversion loss reduction</span>
              <span className="tabular delta-value">
                {sameArch ? '0.0%' : `−${formatPercent(delta.lossReductionRatio)}`}
              </span>
              <span className="kpi-detail">
                {formatSignedPoints(delta.efficiencyGainPoints)} Grid-to-Chip efficiency
              </span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Cooling cascade freed</span>
              <span className="tabular delta-value">
                {formatPower(Math.abs(delta.coolingCascadeSavedMW))}
              </span>
              <span className="kpi-detail">Chiller capacity redirected to productive IT load</span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Rack busbar &amp; copper</span>
              <span className="tabular delta-value">
                {delta.rackCurrentReductionRatio > 0
                  ? `−${formatPercent(delta.rackCurrentReductionRatio)} A`
                  : '0.0%'}
              </span>
              <span className="kpi-detail">
                {delta.copperReductionRatio > 0
                  ? `−${formatPercent(delta.copperReductionRatio)} copper (${formatMetricTons(delta.copperSavedMetricTons)} saved)`
                  : 'Same busbar voltage class'}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="delta-cell delta-cell-primary">
              <span className="kpi-label">Annual OpEx saved</span>
              <span className="tabular delta-value">
                {formatCurrency(delta.annualOpExSaved, currencySymbol)}
              </span>
              <span className="kpi-detail">
                5-year savings:{' '}
                <span className="tabular">
                  {formatCurrency(delta.fiveYearOpExSaved, currencySymbol)}
                </span>
              </span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Facility power saved</span>
              <span className="tabular delta-value">{formatPower(delta.facilityPowerSavedMW)}</span>
              <span className="kpi-detail">
                {formatPower(delta.conversionLossSavedMW)} chain +{' '}
                {formatPower(delta.coolingCascadeSavedMW)} cooling cascade
              </span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Annual CO₂ avoided</span>
              <span className="tabular delta-value">
                {formatMetricTons(delta.annualCo2SavedMetricTons)}
              </span>
              <span className="kpi-detail">
                <span className="tabular">
                  {Math.round(delta.annualEnergySavedMWh).toLocaleString('en-US')}
                </span>{' '}
                MWh/yr saved
              </span>
            </div>

            <div className="delta-cell">
              <span className="kpi-label">Rack busbar &amp; copper</span>
              <span className="tabular delta-value">
                {delta.rackCurrentReductionRatio > 0
                  ? `−${formatPercent(delta.rackCurrentReductionRatio)} A`
                  : '0.0%'}
              </span>
              <span className="kpi-detail">
                {delta.copperReductionRatio > 0
                  ? `−${formatPercent(delta.copperReductionRatio)} Cu (${formatMetricTons(delta.copperSavedMetricTons)} campus)`
                  : 'Same busbar voltage class'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Visual Loss Bar Comparison + Compact Spec Table */}
      <div className="compare-grid">
        <div className="loss-bars-box">
          <h3 className="sub-heading">Conversion Loss Ratio (Lower is Better)</h3>

          <div className="bar-row">
            <div className="bar-meta">
              <span>{baseline.architecture.shortName}</span>
              <span className="tabular bar-num">
                {formatPercent(baseLossShare)} loss ({formatPower(baseline.totalConversionLossMW)})
              </span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill bar-fill-baseline"
                style={{ width: `${(baseLossShare / maxLossShare) * 100}%` }}
              />
            </div>
          </div>

          <div className="bar-row">
            <div className="bar-meta">
              <span>{target.architecture.shortName}</span>
              <span className="tabular bar-num">
                {formatPercent(targetLossShare)} loss ({formatPower(target.totalConversionLossMW)})
              </span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill bar-fill-target"
                style={{ width: `${(targetLossShare / maxLossShare) * 100}%` }}
              />
            </div>
          </div>

          <p className="bar-caption">
            {sameArch
              ? 'Select two different architectures above to inspect the conversion and TCO delta.'
              : `Switching from ${baseline.architecture.shortName} (${baseline.stages.length} stages) to ${target.architecture.shortName} (${target.stages.length} stages) shifts end-to-end efficiency by ${formatSignedPoints(delta.efficiencyGainPoints)}.`}
          </p>
        </div>

        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th className="num-col">{baseline.architecture.shortName}</th>
                <th className="num-col">{target.architecture.shortName}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Grid-to-Chip efficiency</td>
                <td className="tabular num-col">{formatPercent(baseline.endToEndEfficiency)}</td>
                <td className="tabular num-col cell-strong">
                  {formatPercent(target.endToEndEfficiency)}
                </td>
              </tr>
              <tr>
                <td>Conversion stages</td>
                <td className="tabular num-col">{baseline.stages.length}</td>
                <td className="tabular num-col">{target.stages.length}</td>
              </tr>
              <tr>
                <td>Delivered GPU compute</td>
                <td className="tabular num-col">{formatPower(baseline.deliveredComputeMW)}</td>
                <td className="tabular num-col cell-strong">
                  {formatPower(target.deliveredComputeMW)}
                </td>
              </tr>
              <tr>
                <td>Power-chain heat loss</td>
                <td className="tabular num-col">{formatPower(baseline.totalConversionLossMW)}</td>
                <td className="tabular num-col">{formatPower(target.totalConversionLossMW)}</td>
              </tr>
              <tr>
                <td>Cooling cascade penalty</td>
                <td className="tabular num-col">{formatPower(baseline.coolingCascadePenaltyMW)}</td>
                <td className="tabular num-col">{formatPower(target.coolingCascadePenaltyMW)}</td>
              </tr>
              <tr>
                <td>Rack busbar current</td>
                <td className="tabular num-col">
                  {formatAmps(baseline.rackCurrentAmps)} @ {baseline.architecture.rackBusVoltageV}V
                </td>
                <td className="tabular num-col cell-strong">
                  {formatAmps(target.rackCurrentAmps)} @ {target.architecture.rackBusVoltageV}V
                </td>
              </tr>
              <tr>
                <td>Copper mass / rack</td>
                <td className="tabular num-col">{formatKilograms(baseline.copperPerRackKg)}</td>
                <td className="tabular num-col">{formatKilograms(target.copperPerRackKg)}</td>
              </tr>
              <tr>
                <td>Annual electricity OpEx</td>
                <td className="tabular num-col">
                  {formatCurrency(baseline.annualOpEx, currencySymbol)}
                </td>
                <td className="tabular num-col cell-strong">
                  {formatCurrency(target.annualOpEx, currencySymbol)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Progressive Disclosure: Wayne Research Companion Papers & Public Standards */}
      <details className="references-disclosure">
        <summary>[ Sources &amp; Wayne Research Papers ({uniqueReferences.length + 2}) ]</summary>
        <ul className="references-list">
          <li>
            Wayne Research:{' '}
            <a
              href="https://wayneresearch.com/research/solid-state-transformers-800-vdc"
              target="_blank"
              rel="noreferrer"
            >
              Are Solid-State Transformers Ready for 800 VDC Data Centers?
            </a>
          </li>
          <li>
            Wayne Research:{' '}
            <a
              href="https://wayneresearch.com/research/anatomy-of-ai-power"
              target="_blank"
              rel="noreferrer"
            >
              The Anatomy of AI Power
            </a>
          </li>
          {uniqueReferences.map((ref) => (
            <li key={ref}>{ref}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
