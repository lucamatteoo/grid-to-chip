import { describe, expect, it } from 'vitest';
import {
  formatAmps,
  formatCurrency,
  formatKilograms,
  formatMetricTons,
  formatPercent,
  formatPower,
} from './format';

describe('engineering display formatters', () => {
  it('switches cleanly between kW and MW', () => {
    expect(formatPower(0.12)).toBe('120.0 kW');
    expect(formatPower(10.25)).toBe('10.25 MW');
    expect(formatPower(124.67)).toBe('124.7 MW');
  });

  it('formats currency concisely for executive KPIs', () => {
    expect(formatCurrency(24_500_000, '€')).toBe('€24.50M');
    expect(formatCurrency(1_250_000_000, '$')).toBe('$1.25B');
    expect(formatCurrency(84_200, '€')).toBe('€84.2k');
  });

  it('formats electrical current, percentages, and mass cleanly', () => {
    expect(formatAmps(18518.5)).toBe('18.52 kA');
    expect(formatAmps(750)).toBe('750 A');
    expect(formatPercent(0.8904)).toBe('89.0%');
    expect(formatMetricTons(42_500)).toBe('42.5 kt');
    expect(formatKilograms(200)).toBe('200 kg');
  });
});
