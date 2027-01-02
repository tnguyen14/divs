<script>
  import { months } from './months';
  import { schwab, schwabByMonth } from './schwab';
  import { listMeta } from './lists';
  import { centsToDollars, computeSummary } from './summary';
  import EditableMoney from './EditableMoney.svelte';

  /** While true, show dashes instead of numbers. */
  export let loading = false;
  /** @type {(field: 'portfolioValue' | 'costBasis', dollars: number | null) => Promise<void>} */
  export let onSave;

  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  const empty = '—';
  /** @param {(value: number) => string} format */
  const show = (format) => (/** @type {number | null} */ value) =>
    loading || value === null || !Number.isFinite(value) ? empty : format(value);
  $: money = show((value) => dollars.format(value));
  $: signedMoney = show((value) => (value > 0 ? '+' : '') + dollars.format(value));
  $: pct = show((value) => percent.format(value));
  $: num = show((value) => decimal.format(value));
  $: perMonth = show((value) => `(${dollars.format(value)}/mo)`);

  $: records = Array.isArray($schwab) ? $schwab : [];
  $: s = computeSummary({
    months: $months,
    byMonth: $schwabByMonth,
    records,
    portfolioValue: centsToDollars($listMeta?.portfolioValue),
    costBasis: centsToDollars($listMeta?.costBasis),
  });

  /** @type {{name: string, rows: {label: string, value: string, extra?: string, field?: 'portfolioValue' | 'costBasis'}[]}[]} */
  $: groups = [
    {
      name: 'Portfolio',
      rows: [
        { label: 'Portfolio', value: money(s.portfolioValue), field: 'portfolioValue' },
        { label: 'Cost Basis', value: money(s.costBasis), field: 'costBasis' },
        { label: 'Cash Balance', value: money(s.cashBalance) },
        { label: 'Avg savings', value: money(s.avgSavings) },
      ],
    },
    {
      name: 'Returns',
      rows: [
        { label: 'Gain/ Loss', value: signedMoney(s.gainLoss) },
        { label: 'Total Return', value: pct(s.totalReturn) },
        { label: 'No. of Years', value: num(s.years) },
        { label: 'CAGR', value: pct(s.cagr) },
      ],
    },
    {
      name: 'Dividends & income',
      rows: [
        { label: '12-mo dividends', value: money(s.dividends12), extra: perMonth(s.dividendsMonthly) },
        { label: 'Dividend rate', value: pct(s.dividendRate) },
        { label: '12-mo income', value: money(s.income12), extra: perMonth(s.incomeMonthly) },
        { label: 'Income rate', value: pct(s.incomeRate) },
      ],
    },
  ];
</script>

<section class="summary">
  <h2 class="section-heading">Summary</h2>
  <div class="grid gap-2 grid-cols-1 sm:grid-cols-3 lg:gap-3 items-start">
    {#each groups as group}
      <div class="rounded-lg border border-slate-200 bg-white px-3 pt-2 pb-0.5 lg:px-4 lg:pt-3 lg:pb-1">
        <h3 class="m-0 mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.name}</h3>
        <dl class="m-0">
          {#each group.rows as row, i}
            <div
              class="flex flex-wrap items-baseline justify-between gap-x-2 py-1.5 lg:py-2"
              class:border-b={i < group.rows.length - 1}
              class:border-slate-100={i < group.rows.length - 1}
            >
              <dt class="text-xs text-slate-600 lg:text-sm">{row.label}</dt>
              <dd class="m-0 ml-auto text-right text-sm font-semibold tabular-nums text-slate-900 lg:text-base">
                {#if row.field && !loading && $listMeta}
                  <EditableMoney
                    label={row.label}
                    required
                    value={s[row.field]}
                    onSave={(dollars) => onSave(row.field, dollars)}
                  />
                {:else}
                  {row.value}
                {/if}
                {#if row.extra && row.extra !== empty}
                  <span class="ml-1 inline text-xs font-normal text-slate-500 sm:ml-0 sm:block lg:ml-1 lg:inline lg:text-sm">{row.extra}</span>
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
      </div>
    {/each}
  </div>
</section>

<style>
  .summary {
    margin-top: 1rem;
    text-align: left;
  }
</style>
