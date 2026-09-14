import type { Stat } from './types';

export interface MetricParts {
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
}

/**
 * The hero counters are stored as four separate fields because the count-up
 * animation needs a real number to animate toward, plus the decoration to wrap
 * around it. Nobody editing their own portfolio should have to think in those
 * terms, so the admin form asks for one thing - "what should the number show?"
 * - and this pair of functions converts between that and the stored shape.
 *
 *   "12.5k+"  ->  { prefix: '',  value: 12.5, suffix: 'k+', decimals: 1 }
 *   "+24%"    ->  { prefix: '+', value: 24,   suffix: '%',  decimals: 0 }
 */
const DISPLAY_PATTERN = /^([^\d.,\-+]*)\s*([+-]?[\d,]*\.?\d+)\s*(.*)$/;

export function parseMetricDisplay(input: string): MetricParts | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const match = trimmed.match(DISPLAY_PATTERN);
  if (!match) return null;

  const [, rawPrefix, rawNumber, rawSuffix] = match;
  const normalized = rawNumber.replace(/,/g, '');
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value)) return null;

  // A leading "+" belongs in front of the number, not inside it: "+24%" should
  // animate 0 -> 24 and render as "+24%", never as the number positive-24.
  const explicitPlus = normalized.startsWith('+');
  const dot = normalized.indexOf('.');
  const decimals = dot === -1 ? 0 : Math.min(2, normalized.length - dot - 1);

  return {
    value: Math.abs(value) > 1_000_000 ? 1_000_000 : value,
    prefix: `${rawPrefix.trim()}${explicitPlus ? '+' : ''}`.slice(0, 8),
    suffix: rawSuffix.trim().slice(0, 8),
    decimals,
  };
}

export function formatMetricDisplay(parts: MetricParts): string {
  const value = Number.isFinite(parts.value) ? parts.value : 0;
  return `${parts.prefix}${value.toFixed(parts.decimals)}${parts.suffix}`;
}

export function statToDisplay(stat: Pick<Stat, 'value' | 'prefix' | 'suffix' | 'decimals'>) {
  return formatMetricDisplay(stat);
}

/** Shown under the field so the format is obvious without reading a manual. */
export const METRIC_EXAMPLES = [
  { display: '5+', label: 'Years of Experience' },
  { display: '12.5k+', label: 'Daily Active Users Supported' },
  { display: '35%', label: 'LLM Inference Latency Reduced' },
  { display: '+24%', label: 'RAG Retrieval Accuracy Gain' },
] as const;
