<script>
  import { months } from './months';
  import { schwabByMonth } from './schwab';
  import { columns, computeMonthTotals } from './totals';
  import { accountValueFor, listMeta } from './lists';
  import Loading from './Loading.svelte';
  import EditableMoney from './EditableMoney.svelte';

  /** While true, show a loading row instead of month totals. */
  export let loading = false;
  /** @type {(month: string, dollars: number | null) => Promise<void>} */
  export let onSaveAccountValue;

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  /** @param {number} amount */
  const formatAmount = (amount) => currency.format(amount);

  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  /**
   * A month's dividends as a yearly rate of the account value: dividends × 12 ÷ value.
   * Blank when the month has no account value.
   * @param {number} dividends
   * @param {number | null} value
   */
  const annualizedDividend = (dividends, value) => (value ? percent.format((dividends * 12) / value) : '');

  /**
   * The year part of a month label, e.g. 'Dec 2026' => '2026'.
   * @param {string} month
   */
  const yearOf = (month) => month.slice(-4);

  /** Columns that close a group (inflows, outflows) and get a thicker divider after them. */
  const groupEnds = new Set(['Other Deposits', 'Other Withdrawals']);
</script>

<section class="monthly">
  <h2 class="section-heading">Monthly</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col" class="group-end">Month</th>
          {#each columns as column}
            <th scope="col" class:group-end={groupEnds.has(column.name)}>{column.name}</th>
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
          {#each $months as month, i (month)}
            {@const totals = computeMonthTotals($schwabByMonth[month] || [])}
            {@const value = accountValueFor($listMeta, month)}
            <tr class:year-start={i > 0 && yearOf(month) !== yearOf($months[i - 1])}>
              <td class="group-end">{month}</td>
              {#each columns as column}
                <td class:group-end={groupEnds.has(column.name)}>{formatAmount(totals[column.name])}</td>
              {/each}
              <td>
                {#if $listMeta}
                  <EditableMoney
                    label={`${month} value`}
                    {value}
                    editClass="edit-value"
                    onSave={(dollars) => onSaveAccountValue(month, dollars)}
                  />
                {/if}
              </td>
              <td>{annualizedDividend(totals['Dividends'], value)}</td>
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
    border-right: 1px solid #e2e8f0;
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

  /* Thicker divider after Month and at the end of the deposits and withdrawals groups. */
  .group-end {
    border-right: 2px solid #cbd5e1;
  }

  th:last-child,
  td:last-child {
    border-right: none;
  }

  thead {
    background: #f8fafc;
  }

  tbody td {
    color: #475569;
  }

  /* Edit buttons sit after the value, hidden until the row is hovered where the device has hover. */
  td :global(.edit-value) {
    order: 1;
  }

  @media (hover: hover) {
    tr:not(:hover) :global(.edit-value:not(:focus-visible)) {
      opacity: 0;
    }
  }

  .loading-cell {
    padding: 2rem 0.75rem;
    text-align: center;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }
</style>
