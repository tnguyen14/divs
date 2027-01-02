<script>
  import { Check, Pencil, X } from '@lucide/svelte';
  import { toNumber } from './summary';

  /** What the amount is, for screen readers, e.g. 'portfolio value'. */
  export let label = '';
  /** @type {number | null} The saved amount in dollars. */
  export let value = null;
  /** @type {(dollars: number | null) => Promise<void>} Null clears the value. Rejects with a readable message. */
  export let onSave;
  /** Whether the value can't be cleared. */
  export let required = false;
  /** Extra classes for the edit button. */
  export let editClass = '';

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const formatted = (/** @type {number | null} */ amount) => (amount === null ? '' : currency.format(amount));

  let editing = false;
  let saving = false;
  let text = '';
  let error = '';

  $: dollars = toNumber(text);
  // The form can't be submitted, by button or Enter, while Save is disabled.
  $: valid = text.trim() === '' ? !required : dollars > 0;

  function edit() {
    text = formatted(value);
    error = '';
    editing = true;
  }

  /** @param {HTMLInputElement} input */
  const selectText = (input) => input.select();

  async function save() {
    saving = true;
    error = '';
    try {
      await onSave(dollars);
      editing = false;
    } catch (saveError) {
      error = /** @type {Error} */ (saveError).message;
    }
    saving = false;
  }
</script>

{#if editing}
  <form class="inline-flex flex-col items-end" on:submit|preventDefault={save}>
    <span class="flex items-center gap-1">
      <input
        class="w-32 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-right text-slate-900"
        inputmode="decimal"
        aria-label={`New ${label} in dollars`}
        readonly={saving}
        bind:value={text}
        use:selectText
        on:keydown={(event) => event.key === 'Escape' && (editing = false)}
      />
      <button class="icon-button" disabled={saving || !valid} aria-label={`Save ${label}`}>
        <Check size={16} aria-hidden="true" />
      </button>
      <button type="button" class="icon-button plain" disabled={saving} aria-label="Cancel" on:click={() => (editing = false)}>
        <X size={16} aria-hidden="true" />
      </button>
    </span>
    {#if error}
      <span class="mt-1 max-w-56 text-right text-xs font-normal whitespace-normal text-red-700" role="alert">{error}</span>
    {/if}
  </form>
{:else}
  <!-- Blue marks values entered by hand, as in spreadsheets. Calculated values stay black. -->
  <span class="inline-flex items-center gap-1 text-blue-700">
    <button type="button" class="icon-button plain {editClass}" aria-label={`Edit ${label}`} on:click={edit}>
      <Pencil size={14} aria-hidden="true" />
    </button>
    {formatted(value)}
  </span>
{/if}

<style>
  .icon-button {
    display: flex;
    padding: 0.3rem;
    border-radius: 6px;
  }

  .plain {
    background: transparent;
    color: #64748b;
  }

  .plain:hover {
    background: #e2e8f0;
  }
</style>
