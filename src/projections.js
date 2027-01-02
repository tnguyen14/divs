/**
 * Future value of a starting amount plus a monthly deposit.
 * The annual growth rate is compounded monthly at its monthly equivalent,
 * so a full year grows by exactly that rate, and deposits land at each month's end.
 *
 * @param {object} input
 * @param {number} input.starting - dollars today
 * @param {number} input.growth - annual rate, e.g. 0.07 for 7%
 * @param {number} input.years
 * @param {number} input.monthly - dollars saved each month
 * @returns {number}
 */
export function futureValue({ starting, growth, years, monthly }) {
  const rate = (1 + growth) ** (1 / 12) - 1;
  const months = Math.round(years * 12);
  const factor = (1 + rate) ** months;
  const deposits = rate === 0 ? monthly * months : (monthly * (factor - 1)) / rate;
  return starting * factor + deposits;
}

/**
 * Read a typed number such as "$3,000", "7%" or "10", or null when the field is blank or not a number.
 * @param {string} text
 * @returns {number | null}
 */
export function parseInput(text) {
  const cleaned = String(text ?? '').replace(/[$,%\s]/g, '');
  if (cleaned === '') return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

/**
 * The projections shown the first time: 2030 and 2035, each with current and custom savings.
 * A blank field means "use the current value" (Portfolio, CAGR or Avg savings).
 */
export const defaultScenarios = [
  { starting: '', growth: '', endYear: '2030', savings: '' },
  { starting: '', growth: '', endYear: '2030', savings: '3000' },
  { starting: '', growth: '', endYear: '2035', savings: '' },
  { starting: '', growth: '', endYear: '2035', savings: '3000' },
];
