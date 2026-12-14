<script>
  import { months } from './months';
  import { schwabByMonth, isAction, sumAmount } from './schwab';
  import Loading from './Loading.svelte';

  /** While true, show a loading row instead of month totals. */
  export let loading = false;

  /**
   * Each column computes a month's value from that month's Schwab records.
   * `totals` holds the totals of the columns before it.
   * @type {{name: string, value: (records: import('./schwab').SchwabRecord[], totals: Record<string, number>) => number}[]}
   */
  const columns = [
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
  function computeMonthTotals(transactions) {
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

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  /** @param {number} amount */
  const formatAmount = (amount) => currency.format(amount);

  /**
   * The year part of a month label, e.g. 'Dec 2026' => '2026'.
   * @param {string} month
   */
  const yearOf = (month) => month.slice(-4);
</script>

<section class="monthly">
  <h2>Monthly</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col">Month</th>
          {#each columns as column}
            <th scope="col">{column.name}</th>
          {/each}
          <th scope="col">Value</th>
          <th scope="col" class="wide">Annualized Dividend %</th>
        </tr>
      </thead>
      <tbody>
        {#if loading}
          <tr>
            <td class="loading-cell" colspan={columns.length + 3}>
              <Loading message="Loading Schwab data..." />
            </td>
          </tr>
        {:else}
          {#each $months as month, i}
            {@const totals = computeMonthTotals($schwabByMonth[month] || [])}
            <tr class:year-start={i > 0 && yearOf(month) !== yearOf($months[i - 1])}>
              <td>{month}</td>
              {#each columns as column}
                <td>{formatAmount(totals[column.name])}</td>
              {/each}
              <td></td>
              <td></td>
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
</section>

<style>
  .monthly {
    margin-top: 1.5rem;
    text-align: left;
  }

  .monthly h2 {
    margin: 0 0 0.75rem;
    font-size: 1.1rem;
  }

  .table-wrap {
    overflow-x: auto;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 0.6rem 0.5rem;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
    text-align: left;
  }

  /* Let headers wrap (up to 2 lines) so columns are only as wide as their values. */
  th {
    white-space: normal;
    vertical-align: bottom;
    line-height: 1.2;
    min-width: 5.5rem;
    max-width: 6rem;
    font-size: 0.875rem;
  }

  th.wide {
    min-width: 7.5rem;
  }

  /* Thicker line where a new year starts (rows run newest first). */
  tbody tr.year-start td {
    border-top: 2px solid #cbd5e1;
  }

  thead {
    background: #f8fafc;
  }

  tbody td {
    color: #475569;
  }

  .loading-cell {
    padding: 2rem 0.75rem;
    text-align: center;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }
</style>
