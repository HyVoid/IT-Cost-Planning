import {MONTH_NAMES} from './types';

export function makeDimKey(resourceType: string, country: string, profile: string): string {
  return `${resourceType}|${country}|${profile}`;
}

export function makeFullKey(
  project: string,
  resourceType: string,
  country: string,
  profile: string,
): string {
  return `${project}|${resourceType}|${country}|${profile}`;
}

export function getMonthName(monthNum: number): string {
  const idx = Math.max(1, Math.min(12, Math.round(monthNum))) - 1;
  return MONTH_NAMES[idx];
}

export function formatCHF(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return 'CHF 0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}CHF ${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatSignedCHF(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return formatCHF(0, decimals);
  if (Math.abs(value) < 0.005) return formatCHF(0, decimals);
  const sign = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  return `${sign}CHF ${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatCHFCompact(value: number): string {
  if (!Number.isFinite(value)) return 'CHF 0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${sign}CHF ${(abs / 1_000_000).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}M`;
  }
  if (abs >= 1_000) {
    return `${sign}CHF ${(abs / 1_000).toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}k`;
  }
  return `${sign}CHF ${abs.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatSignedCHFCompact(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.5) return 'CHF 0';
  const sign = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${sign}CHF ${(abs / 1_000_000).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}M`;
  }
  if (abs >= 1_000) {
    return `${sign}CHF ${(abs / 1_000).toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}k`;
  }
  return `${sign}CHF ${abs.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPct(ratio: number, decimals = 1): string {
  if (!Number.isFinite(ratio)) return '0.0%';
  return `${(ratio * 100).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatSignedPct(ratio: number, decimals = 1): string {
  if (!Number.isFinite(ratio) || Math.abs(ratio) < 0.00005) return '0.0%';
  const sign = ratio > 0 ? '+' : '-';
  return `${sign}${(Math.abs(ratio) * 100).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatTimestampEnUs(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}
