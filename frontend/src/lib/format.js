/** Display helpers. Money input is always ₹ lakhs; unit is 'lakhs' or 'crores'. */
export function money(lakhs, unit) {
  if (lakhs == null) return 'Not available';
  const value = unit === 'crores' ? lakhs / 100 : lakhs;
  const text = Math.abs(value).toLocaleString('en-IN', { maximumFractionDigits: unit === 'crores' ? 3 : 2 });
  return `${value < 0 ? '−' : ''}₹${text} ${unit === 'crores' ? 'Cr' : 'L'}`;
}

/** Applies the reader's choice for years whose unit looks wrong. */
export function viewYears(years, adjust) {
  return years.map((y) => (y.status === 'suspect'
    ? { ...y, ...(adjust ? y.adjusted : {}), estimated: adjust }
    : y));
}

/**
 * Year-on-year change for 'revenue' or 'profit' between two consecutive years.
 * Refuses to give a percentage when it would mislead.
 */
export function yoy(prev, cur, key) {
  if (!prev || prev.status === 'missing') return { text: 'No prior year to compare', pct: null };
  if ([prev, cur].some((y) => y.status === 'suspect' && !y.estimated)) return { text: 'Not comparable: unit doubtful', pct: null };
  if (prev[key] <= 0) return { text: key === 'profit' ? 'Prior year was not a profit' : 'No prior revenue', pct: null };
  const pct = (100 * (cur[key] - prev[key])) / prev[key];
  const estimate = prev.estimated || cur.estimated ? ' (estimate)' : '';
  return { pct, text: `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(1)}% on FY ${prev.fy}${estimate}` };
}

/** Net profit margin in percent, or null when it cannot be worked out. */
export function margin(y) {
  return y && y.revenue > 0 && y.profit != null ? (100 * y.profit) / y.revenue : null;
}

export const percent = (n) => (n == null ? 'Not available' : `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`);

/**
 * Compound annual revenue growth up to the latest year, from `span` years back
 * (or from the first year on file). Only the two end years matter.
 */
export function cagr(years, span) {
  const present = years.filter((y) => y.status !== 'missing');
  const last = present.at(-1);
  if (!last) return null;
  const start = (y) => Number(y.fy.slice(0, 4));
  const first = span ? present.find((y) => start(y) === start(last) - span) : present[0];
  if (!first || first === last) return null;
  const doubtful = [first, last].some((y) => y.status === 'suspect' && !y.estimated);
  if (doubtful || first.revenue <= 0 || last.revenue <= 0) return null;
  const n = start(last) - start(first);
  return { from: first.fy, years: n, pct: 100 * ((last.revenue / first.revenue) ** (1 / n) - 1) };
}

export function prettyDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}
