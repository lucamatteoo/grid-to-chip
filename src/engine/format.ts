export function formatPower(mw: number): string {
  const abs = Math.abs(mw);
  if (abs < 1) {
    const kw = mw * 1000;
    return `${kw.toFixed(abs < 0.01 ? 2 : 1)} kW`;
  }
  if (abs >= 100) {
    return `${mw.toFixed(1)} MW`;
  }
  return `${mw.toFixed(2)} MW`;
}

export function formatPercent(ratio: number, decimals = 1): string {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function formatCurrency(amount: number, symbol: '€' | '$'): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${symbol}${(abs / 1_000).toFixed(1)}k`;
  }
  return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatAmps(amps: number): string {
  if (amps >= 1000) {
    return `${(amps / 1000).toFixed(2)} kA`;
  }
  return `${Math.round(amps).toLocaleString('en-US')} A`;
}

export function formatMetricTons(tons: number): string {
  const abs = Math.abs(tons);
  if (abs >= 1_000_000) {
    return `${(tons / 1_000_000).toFixed(2)} Mt`;
  }
  if (abs >= 10_000) {
    return `${(tons / 1_000).toFixed(1)} kt`;
  }
  if (abs >= 100) {
    return `${Math.round(tons).toLocaleString('en-US')} t`;
  }
  return `${tons.toFixed(1)} t`;
}

export function formatKilograms(kg: number): string {
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(2)} t`;
  }
  return `${Math.round(kg).toLocaleString('en-US')} kg`;
}
