import { computeMonthTotals } from './totals';

/** The first month of Schwab data (months are zero-based), as in months.js. */
export const firstMonth = new Date(2020, 10, 1);

/**
 * Turn a meta value into a number, or null if it isn't one.
 * Accepts numbers and strings such as "$412,350.00".
 * @param {unknown} value
 * @returns {number | null}
 */
export function toNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[$,\s]/g, '');
    if (cleaned === '') {
      return null;
    }
    const number = Number(cleaned);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

/**
 * Turn a meta value in integer cents into dollars, or null if it isn't a number.
 * @param {unknown} value
 * @returns {number | null}
 */
export function centsToDollars(value) {
  const cents = toNumber(value);
  return cents === null ? null : cents / 100;
}

/**
 * Turn dollars into the integer cents stored in meta.
 * @param {number | null} dollars
 * @returns {number | null}
 */
export function dollarsToCents(dollars) {
  return dollars === null ? null : Math.round(dollars * 100);
}

/**
 * Compute the summary stats.
 *
 * "12-mo" stats and Avg savings use the last 12 complete months, so the
 * month in progress doesn't pull the numbers down.
 *
 * @param {object} input
 * @param {string[]} input.months - month labels, newest first (current month first)
 * @param {Record<string, import('./schwab').SchwabRecord[]>} input.byMonth - records grouped by month label
 * @param {import('./schwab').SchwabRecord[]} input.records - all Schwab records
 * @param {number | null} input.portfolioValue
 * @param {number | null} input.costBasis
 * @param {Date} [input.now]
 */
export function computeSummary({ months, byMonth, records, portfolioValue, costBasis, now = new Date() }) {
  const last12 = months.slice(1, 13).map((month) => computeMonthTotals(byMonth[month] || []));
  const sum12 = (/** @type {string} */ column) => last12.reduce((total, totals) => total + totals[column], 0);

  const dividends12 = sum12('Dividends');
  // Income withdrawals are negative amounts; show income as a positive number.
  const income12 = -sum12('Income Withdrawal');
  const savings12 = sum12('Savings');

  const cashBalance = records.reduce((total, record) => total + record.Amount, 0);
  const years = (now.getTime() - firstMonth.getTime()) / (365.25 * 24 * 60 * 60 * 1000);

  const hasValues = portfolioValue !== null && costBasis !== null && costBasis !== 0;
  const gainLoss = hasValues ? portfolioValue - costBasis : null;
  const totalReturn = hasValues ? gainLoss / costBasis : null;
  const cagr = hasValues && portfolioValue > 0 ? (portfolioValue / costBasis) ** (1 / years) - 1 : null;
  const rateOf = (/** @type {number} */ amount) => (portfolioValue ? amount / portfolioValue : null);

  return {
    portfolioValue,
    costBasis,
    cashBalance,
    avgSavings: savings12 / 12,
    gainLoss,
    totalReturn,
    years,
    cagr,
    dividends12,
    dividendsMonthly: dividends12 / 12,
    dividendRate: rateOf(dividends12),
    income12,
    incomeMonthly: income12 / 12,
    incomeRate: rateOf(income12),
  };
}
