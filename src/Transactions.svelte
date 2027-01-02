<script>
  import { Search } from '@lucide/svelte';
  import { months } from './months';
  import { parseDate, schwabByMonth, sumAmount } from './schwab';
  import { searchMatcher } from './transactions';
  import Loading from './Loading.svelte';

  /** While true, show a loading row instead of transactions. */
  export let loading = false;

  let search = '';

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const dayFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

  /** Round to cents first, so tiny sum remainders don't show as -$0.00. @param {number} amount */
  const formatAmount = (amount) => currency.format(Math.round(amount * 100) / 100 || 0);

  /** @param {number} count */
  const formatCount = (count) => `${count.toLocaleString('en-US')} transaction${count === 1 ? '' : 's'}`;

  /** @param {import('./schwab').SchwabRecord} record */
  const formatDay = (record) => dayFormatter.format(/** @type {Date} */ (parseDate(record['Date - Clean'])));

  /** @param {import('./schwab').SchwabRecord[]} records */
  const total = (records) => sumAmount(records, () => true);

  $: matchesSearch = searchMatcher(search, Object.values($schwabByMonth).flat());
  $: groups = $months
    .map((month) => ({ month, records: $schwabByMonth[month].filter(matchesSearch) }))
    .filter((group) => group.records.length > 0);
  $: shown = groups.flatMap((group) => group.records);
</script>

<section class="transactions">
  <h2 class="sr-only">Schwab transactions</h2>
  <label class="search">
    <Search size={16} aria-hidden="true" />
    <input
      type="search"
      bind:value={search}
      placeholder="Symbol, description or note"
      aria-label="Search transactions"
    />
  </label>

  {#if !loading}
    <p class="result" aria-live="polite">
      <span>{formatCount(shown.length)}</span>
      <span>Total <strong>{formatAmount(total(shown))}</strong></span>
    </p>
  {/if}

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Action</th>
          <th scope="col">Symbol</th>
          <th scope="col">Description</th>
          <th scope="col" class="num">Quantity</th>
          <th scope="col" class="num">Price</th>
          <th scope="col" class="num">Amount</th>
          <th scope="col">Type</th>
        </tr>
      </thead>
      {#if loading || groups.length === 0}
        <tbody>
          <tr class="message">
            <td colspan="8">
              {#if loading}
                <Loading message="Loading Schwab data..." />
              {:else}
                No transactions found.
              {/if}
            </td>
          </tr>
        </tbody>
      {:else}
        {#each groups as { month, records } (month)}
          <tbody>
            <tr class="month">
              <th colspan="6" scope="rowgroup">{month} <span class="count">{formatCount(records.length)}</span></th>
              <td class="num">{formatAmount(total(records))}</td>
              <td class="type"></td>
            </tr>
            {#each records as record}
              <tr class="record" class:no-symbol={!record.Symbol}>
                <td class="date" title={String(record.Date)}>{formatDay(record)}</td>
                <td class="action">{record.Action}</td>
                <td class="symbol">{record.Symbol ?? ''}</td>
                <td class="description" title={String(record.Description ?? '')}>
                  {record.Description ?? ''}
                  {#if record.Note}<span class="note">{record.Note}</span>{/if}
                </td>
                <td class="num quantity">{record.Quantity ?? ''}</td>
                <td class="num price">{record.Price ?? ''}</td>
                <td class="num amount" class:inflow={record.Amount > 0}>{formatAmount(record.Amount)}</td>
                <td class="type">{record.Type ?? ''}</td>
              </tr>
            {/each}
          </tbody>
        {/each}
      {/if}
    </table>
  </div>
</section>

<style>
  .transactions {
    margin-top: 1rem;
    text-align: left;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 17rem;
    margin-bottom: 0.9rem;
    padding: 0.4rem 0.6rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    color: #64748b;
  }

  .search:focus-within {
    outline: 2px solid #0f766e;
  }

  .search input {
    width: 100%;
    border: none;
    outline: none;
    color: #0f172a;
  }

  .result {
    display: flex;
    justify-content: space-between;
    margin: 0 0 0.5rem;
    color: #475569;
    font-size: 0.9rem;
  }

  .result strong {
    color: #0f172a;
    font-variant-numeric: tabular-nums;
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
    padding: 0.45rem 0.7rem;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
    text-align: left;
  }

  tbody:last-child tr:last-child td {
    border-bottom: none;
  }

  thead {
    background: #f8fafc;
    font-size: 0.875rem;
  }

  td {
    color: #475569;
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .month {
    background: #f1f5f9;
  }

  .month th,
  .month td {
    color: #0f172a;
    font-weight: 700;
  }

  .count {
    margin-left: 0.5rem;
    color: #64748b;
    font-size: 0.875rem;
    font-weight: 400;
  }

  .symbol {
    color: #0f172a;
    font-weight: 600;
  }

  /* Takes the leftover width and cuts off long text, instead of widening the table. */
  .description {
    width: 45%;
    min-width: 10rem;
    max-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.875rem;
  }

  .note {
    margin-left: 0.5rem;
    color: #0f172a;
    font-style: italic;
  }

  .amount {
    color: #0f172a;
  }

  .amount.inflow {
    color: #0f766e;
  }

  .message td {
    padding: 2rem 0.75rem;
    text-align: center;
  }

  /* On narrow screens, each transaction is two lines: date, symbol, amount, then action and type. */
  @media (max-width: 960px) {
    .search {
      width: 100%;
    }

    thead,
    .description,
    .quantity,
    .price,
    .month .type {
      display: none;
    }

    table,
    tbody {
      display: block;
    }

    tr {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: 0.5rem;
      padding: 0.5rem 0.7rem;
      border-bottom: 1px solid #e2e8f0;
    }

    tbody:last-child tr:last-child {
      border-bottom: none;
    }

    tr.message {
      display: block;
    }

    tr.record {
      grid-template-columns: 3.75rem minmax(0, 1fr) auto;
    }

    tr.month th,
    tr.month td,
    tr.record td {
      padding: 0;
      border: none;
    }

    .record .symbol {
      grid-area: 1 / 2;
    }

    .record .amount {
      grid-area: 1 / 3;
    }

    .record .action {
      grid-area: 2 / 2;
      font-size: 0.875rem;
    }

    .record .type {
      grid-area: 2 / 3;
      font-size: 0.875rem;
      text-align: right;
    }

    .no-symbol .symbol {
      display: none;
    }

    .no-symbol .action {
      grid-area: 1 / 2;
      font-size: 1rem;
    }
  }
</style>
