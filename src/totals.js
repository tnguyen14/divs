import { isAction, sumAmount } from './schwab';

/**
 * Each column computes a month's value from that month's Schwab records.
 * `totals` holds the totals of the columns before it.
 * @type {{name: string, value: (records: import('./schwab').SchwabRecord[], totals: Record<string, number>) => number}[]}
 */
export const columns = [
  { name: 'Savings', value: (records) => sumAmount(records, (r) => r.Type === 'Savings') },
  {
    name: 'Deposits',
    value: (records) => sumAmount(records, (r) => r.Amount > 0 && isAction(r, 'deposit') && r.Type !== 'Savings'),
  },
  { name: 'Dividends', value: (records) => sumAmount(records, (r) => isAction(r, 'dividend')) },
  { name: 'Sell', value: (records) => sumAmount(records, (r) => isAction(r, 'sell')) },
  {
    name: 'Other Deposits',
    value: (records, totals) =>
      sumAmount(records, (r) => r.Amount > 0) -
      (totals['Savings'] + totals['Deposits'] + totals['Dividends'] + totals['Sell']),
  },
  { name: 'Buy', value: (records) => sumAmount(records, (r) => isAction(r, 'buy')) },
  {
    name: 'Tax Withdrawal',
    value: (records) => sumAmount(records, (r) => isAction(r, 'tax') || r.Type === 'Tax'),
  },
  { name: 'Income Withdrawal', value: (records) => sumAmount(records, (r) => r.Type === 'Income') },
  {
    name: 'Other Withdrawals',
    value: (records, totals) =>
      sumAmount(records, (r) => r.Amount < 0) -
      (totals['Buy'] + totals['Tax Withdrawal'] + totals['Income Withdrawal']),
  },
];

/**
 * Total a month's transactions into each column, keyed by column name.
 * Columns run in order, so a column can use the totals before it.
 *
 * @example
 * computeMonthTotals([
 *   { Action: 'MoneyLink Transfer', Type: 'Savings', Amount: 3000 },
 *   { Action: 'Bank Interest', Amount: 1.5 },
 *   { Action: 'Qualified Dividend', Amount: 43.29 },
 *   { Action: 'Buy', Amount: -55.37 },
 *   { Action: 'MoneyLink Transfer', Type: 'Income', Amount: -800 },
 *   { Action: 'Journal', Amount: -100 },
 * ]);
 * // => {
 * //   'Savings': 3000,
 * //   'Deposits': 1.5,
 * //   'Dividends': 43.29,
 * //   'Sell': 0,
 * //   'Other Deposits': 0,
 * //   'Buy': -55.37,
 * //   'Tax Withdrawal': 0,
 * //   'Income Withdrawal': -800,
 * //   'Other Withdrawals': -100,
 * // }
 *
 * @param {import('./schwab').SchwabRecord[]} transactions - all of one month's transactions
 * @returns {Record<string, number>}
 */
export function computeMonthTotals(transactions) {
  /** @type {Record<string, number>} */
  const totals = {};
  for (const column of columns) {
    // Round to cents: summing and subtracting decimals can leave tiny
    // remainders (e.g. -3.6e-12) that would otherwise show as -$0.00.
    // `|| 0` turns -0 into 0 for the same reason.
    totals[column.name] = Math.round(column.value(transactions, totals) * 100) / 100 || 0;
  }
  return totals;
}
