<script>
  import { ChevronRight, Plus, X } from '@lucide/svelte';
  import { months } from './months';
  import { schwab, schwabByMonth } from './schwab';
  import { listMeta } from './lists';
  import { centsToDollars, computeSummary } from './summary';
  import { defaultScenarios, futureValue, parseInput } from './projections';

  /** While true, the current values aren't known yet. */
  export let loading = false;

  // v2 saves each projection's end year rather than its number of years,
  // so a projection keeps targeting the same year as time passes.
  const storageKey = 'divs:projections:v2';
  let open = false;

  /** @typedef {{starting: string, growth: string, endYear: string, savings: string}} Scenario */
  /** @type {Scenario[]} */
  let scenarios = loadScenarios();

  function loadScenarios() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {
      // Fall back to the defaults.
    }
    return defaultScenarios.map((scenario) => ({ ...scenario }));
  }

  $: localStorage.setItem(storageKey, JSON.stringify(scenarios));

  function addScenario() {
    const last = scenarios[scenarios.length - 1];
    scenarios = [...scenarios, last ? { ...last } : { ...defaultScenarios[0] }];
  }

  /** @param {number} index */
  function removeScenario(index) {
    scenarios = scenarios.filter((_, i) => i !== index);
  }

  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const wholeDollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const empty = '—';
  /** @param {number | null} value */
  const known = (value) => !loading && value !== null && Number.isFinite(value);

  $: s = computeSummary({
    months: $months,
    byMonth: $schwabByMonth,
    records: Array.isArray($schwab) ? $schwab : [],
    portfolioValue: centsToDollars($listMeta?.portfolioValue),
    costBasis: centsToDollars($listMeta?.costBasis),
  });

  // Blank fields use these current values, shown as placeholders.
  $: current = {
    starting: known(s.portfolioValue) ? wholeDollars.format(s.portfolioValue) : '',
    growth: known(s.cagr) ? percent.format(s.cagr) : '',
    years: '',
    endYear: '',
    savings: known(s.avgSavings) ? wholeDollars.format(s.avgSavings) : '',
  };

  const thisYear = new Date().getFullYear();

  /**
   * Set a projection's end year from a typed No. of years.
   * @param {number} index
   * @param {string} text
   */
  function setYears(index, text) {
    const years = parseInput(text);
    if (years === null || years < 0) return;
    scenarios[index].endYear = String(thisYear + Math.round(years));
  }

  /** @param {Scenario} scenario */
  function project(scenario) {
    const typedGrowth = parseInput(scenario.growth);
    const starting = parseInput(scenario.starting) ?? s.portfolioValue;
    const growth = typedGrowth === null ? s.cagr : typedGrowth / 100;
    const endYear = parseInput(scenario.endYear);
    const years = endYear === null || endYear < thisYear ? null : endYear - thisYear;
    const monthly = parseInput(scenario.savings) ?? s.avgSavings;
    const yearsText = years === null ? '' : String(years);
    if (![starting, growth, years, monthly].every(known)) {
      return { years: yearsText, value: empty, dividend: empty, income: empty };
    }
    const value = futureValue({ starting, growth, years, monthly });
    /** @param {number | null} rate */
    const monthlyAt = (rate) => (known(rate) ? wholeDollars.format((value * rate) / 12) : empty);
    return {
      years: yearsText,
      value: wholeDollars.format(value),
      dividend: monthlyAt(s.dividendRate),
      income: monthlyAt(s.incomeRate),
    };
  }

  // Recompute whenever an input or a current value changes.
  $: results = (s, loading, scenarios.map(project));

  /** @type {{key: 'starting' | 'growth' | 'years' | 'endYear' | 'savings', label: string, blank?: string, inputmode: 'decimal' | 'numeric'}[]} */
  const inputs = [
    { key: 'starting', label: 'Starting', blank: 'Portfolio', inputmode: 'decimal' },
    { key: 'growth', label: 'Growth rate %', blank: 'CAGR', inputmode: 'decimal' },
    { key: 'years', label: 'No. of years', inputmode: 'numeric' },
    { key: 'endYear', label: 'End year', inputmode: 'numeric' },
    { key: 'savings', label: 'Monthly savings', blank: 'Avg savings', inputmode: 'decimal' },
  ];
</script>

<section class="projections">
  <button
    type="button"
    class="section-toggle"
    aria-expanded={open}
    aria-controls="projections-body"
    on:click={() => (open = !open)}
  >
    <span class="chevron" class:rotate-90={open}><ChevronRight size={18} aria-hidden="true" /></span>
    <h2 class="section-heading !m-0">Projections</h2>
  </button>

  {#if open}
    <div id="projections-body">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col" class="label-col"><span class="sr-only">Input</span></th>
              {#each scenarios as _, i}
                <th scope="col">
                  <span class="flex items-center justify-between gap-1">
                    <span>#{i + 1}</span>
                    <button
                      type="button"
                      class="icon-button"
                      aria-label={`Remove projection ${i + 1}`}
                      title="Remove"
                      on:click={() => removeScenario(i)}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </span>
                </th>
              {/each}
              <th scope="col" class="add-col">
                <button type="button" class="add-button" on:click={addScenario}>
                  <Plus size={14} aria-hidden="true" /> Add
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {#each inputs as input}
              <tr>
                <th scope="row" class="label-col">
                  {input.label}
                  {#if input.blank}<span class="blank-note">blank = {input.blank}</span>{/if}
                </th>
                {#each scenarios as scenario, i}
                  <td>
                    {#if input.key === 'years'}
                      <input
                        type="text"
                        inputmode="numeric"
                        aria-label={`${input.label}, projection ${i + 1}`}
                        value={results[i]?.years ?? ''}
                        on:input={(event) => setYears(i, event.currentTarget.value)}
                      />
                    {:else}
                      <input
                        type="text"
                        inputmode={input.inputmode}
                        aria-label={`${input.label}, projection ${i + 1}`}
                        placeholder={current[input.key]}
                        bind:value={scenario[input.key]}
                      />
                    {/if}
                  </td>
                {/each}
                <td class="add-col"></td>
              </tr>
            {/each}
            <tr class="result first-result">
              <th scope="row" class="label-col">Future value</th>
              {#each results as result}
                <td>{result.value}</td>
              {/each}
              <td class="add-col"></td>
            </tr>
            <tr class="result">
              <th scope="row" class="label-col">Monthly dividend</th>
              {#each results as result}
                <td>{result.dividend}</td>
              {/each}
              <td class="add-col"></td>
            </tr>
            <tr class="result">
              <th scope="row" class="label-col">Monthly income</th>
              {#each results as result}
                <td>{result.income}</td>
              {/each}
              <td class="add-col"></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="hint">
        Gray values are current values, used when a field is blank. Monthly dividend is future value × Dividend rate
        {known(s.dividendRate) ? `(${percent.format(s.dividendRate)})` : ''} ÷ 12, and monthly income is future value
        × Income rate {known(s.incomeRate) ? `(${percent.format(s.incomeRate)})` : ''} ÷ 12.
      </p>
    </div>
  {/if}
</section>

<style>
  .projections {
    margin-top: 1.5rem;
    text-align: left;
  }

  .section-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
    padding: 0;
    background: transparent;
    color: #0f172a;
  }

  .section-toggle:hover {
    background: transparent;
  }

  .chevron {
    display: inline-flex;
    transition: transform 150ms;
  }

  .table-wrap {
    overflow-x: auto;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
  }

  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  th,
  td {
    padding: 0.4rem 0.5rem;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
    white-space: nowrap;
    text-align: right;
    font-size: 0.875rem;
  }

  thead th {
    background: #f8fafc;
    font-weight: 600;
    color: #475569;
    min-width: 5.5rem;
  }

  .label-col {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: 0;
    background: #f8fafc;
    text-align: left;
    font-weight: 500;
    color: #475569;
    border-right: 2px solid #cbd5e1;
  }

  .add-col {
    min-width: 0;
    border-right: none;
    border-bottom: none;
    vertical-align: top;
    background: #fff;
  }

  input {
    width: 100%;
    min-width: 5.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 0.3rem 0.5rem;
    text-align: right;
    color: #0f172a;
    background: #fff;
  }

  input::placeholder {
    color: #94a3b8;
  }

  .blank-note {
    display: block;
    font-size: 0.7rem;
    font-weight: 400;
    color: #94a3b8;
  }

  .first-result .add-col {
    border-top: none;
  }

  .result td {
    font-weight: 600;
    color: #0f172a;
  }

  .first-result th,
  .first-result td {
    border-top: 2px solid #cbd5e1;
  }

  tbody tr:last-child th,
  tbody tr:last-child td {
    border-bottom: none;
  }

  .icon-button {
    padding: 0.15rem;
    background: transparent;
    color: #94a3b8;
    border-radius: 4px;
  }

  .icon-button:hover {
    background: #e2e8f0;
    color: #334155;
  }

  .add-button {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.25rem 0.5rem;
    background: transparent;
    color: #0f766e;
    font-size: 0.875rem;
  }

  .add-button:hover {
    background: #f0fdfa;
  }

  .hint {
    margin: 0.5rem 0 0;
    font-size: 0.75rem;
    color: #64748b;
  }
</style>
