<script>
  import { ChevronRight, Plus, X } from '@lucide/svelte';
  import { months } from './months';
  import { schwab, schwabByMonth } from './schwab';
  import { listMeta } from './lists';
  import { centsToDollars, computeSummary } from './summary';
  import { defaultScenarios, futureValue, parseInput } from './projections';

  /** While true, the current values aren't known yet. */
  export let loading = false;

  const storageKey = 'divs:projections';
  let open = false;

  /** @type {{starting: string, growth: string, years: string, savings: string}[]} */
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
    savings: known(s.avgSavings) ? wholeDollars.format(s.avgSavings) : '',
  };

  /**
   * The calendar year a projection lands in, `years` from today.
   * @param {number} years
   */
  function resultYear(years) {
    const date = new Date();
    date.setMonth(date.getMonth() + Math.round(years * 12));
    return String(date.getFullYear());
  }

  /**
   * Set a projection's No. of years from a typed end year.
   * Waits for a full 4-digit year that isn't in the past, so typing "20" doesn't jump the years.
   * @param {number} index
   * @param {string} text
   */
  function setEndYear(index, text) {
    const typed = text.trim();
    const thisYear = new Date().getFullYear();
    if (!/^[0-9]{4}$/.test(typed) || Number(typed) < thisYear) return;
    scenarios[index].years = String(Number(typed) - thisYear);
  }

  /** @param {{starting: string, growth: string, years: string, savings: string}} scenario */
  function project(scenario) {
    const typedGrowth = parseInput(scenario.growth);
    const starting = parseInput(scenario.starting) ?? s.portfolioValue;
    const growth = typedGrowth === null ? s.cagr : typedGrowth / 100;
    const years = parseInput(scenario.years);
    const monthly = parseInput(scenario.savings) ?? s.avgSavings;
    const year = known(years) ? resultYear(years) : empty;
    if (![starting, growth, years, monthly].every(known)) {
      return { year, value: empty, income: empty };
    }
    const value = futureValue({ starting, growth, years, monthly });
    const income = known(s.incomeRate) ? wholeDollars.format((value * s.incomeRate) / 12) : empty;
    return { year, value: wholeDollars.format(value), income };
  }

  // Recompute whenever an input or a current value changes.
  $: results = (s, loading, scenarios.map(project));

  /** @type {{key: 'starting' | 'growth' | 'years' | 'savings', label: string, blank?: string, note?: string, inputmode: 'decimal' | 'numeric'}[]} */
  const inputs = [
    { key: 'starting', label: 'Starting', blank: 'Portfolio', inputmode: 'decimal' },
    { key: 'growth', label: 'Growth rate %', blank: 'CAGR', inputmode: 'decimal' },
    { key: 'years', label: 'No. of years', note: '→ end year', inputmode: 'numeric' },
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
                  {#if input.note}<span class="blank-note">{input.note}</span>{/if}
                </th>
                {#each scenarios as scenario, i}
                  <td>
                    {#if input.key === 'years'}
                      <span class="years-cell">
                        <input
                          type="text"
                          inputmode={input.inputmode}
                          aria-label={`${input.label}, projection ${i + 1}`}
                          bind:value={scenario[input.key]}
                        />
                        <span class="years-sep" aria-hidden="true">→</span>
                        <input
                          type="text"
                          inputmode="numeric"
                          class="year-input"
                          aria-label={`End year, projection ${i + 1}`}
                          value={results[i]?.year === empty ? '' : (results[i]?.year ?? '')}
                          on:input={(event) => setEndYear(i, event.currentTarget.value)}
                        />
                      </span>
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
        Gray values are current values, used when a field is blank. Monthly income is future value × Income rate
        {known(s.incomeRate) ? `(${percent.format(s.incomeRate)})` : ''} ÷ 12.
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
    min-width: 7rem;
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
    min-width: 6.5rem;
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

  .years-cell {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .years-cell input {
    min-width: 2.75rem;
    flex: 1;
  }

  .years-cell .year-input {
    min-width: 4.25rem;
    flex: 1.4;
  }

  .years-sep {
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
