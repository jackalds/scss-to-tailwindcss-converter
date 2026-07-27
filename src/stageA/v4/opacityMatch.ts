/**
 * Tailwind's default opacity scale is every multiple of 5 from 0 to 100 (as a
 * percentage), compiled literally (`opacity: 50%`) with no theme/var() indirection.
 * SCSS authors typically write the CSS-native 0-1 decimal form, so that's normalized
 * to a percentage before checking it lands on a real scale step.
 */
export function matchOpacity(value: string): string | undefined {
  const trimmed = value.trim();
  let percent: number | undefined;

  if (/^\d*\.?\d+%$/.test(trimmed)) {
    percent = Math.round(Number(trimmed.slice(0, -1)));
  } else if (/^\d*\.?\d+$/.test(trimmed)) {
    percent = Math.round(Number(trimmed) * 100);
  }

  if (percent === undefined || percent < 0 || percent > 100 || percent % 5 !== 0) return undefined;
  return `opacity-${percent}`;
}
