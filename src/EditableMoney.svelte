<script>
  import { tick } from 'svelte';
  import { Check, Pencil, X } from '@lucide/svelte';
  import { toNumber } from './summary';

  /** What the amount is, for screen readers, e.g. 'portfolio value'. */
  export let label = '';
  /** The formatted value to show when not editing. */
  export let display = '';
  /** @type {number | null} The saved value in dollars. */
  export let value = null;
  /** False while the saved value isn't known, which hides the edit button. */
  export let editable = false;
  /** Whether saving a blank field is allowed, which clears the value. */
  export let clearable = false;
  /** Put the edit button after the value, shown only on hover or focus where the device has hover. */
  export let subtle = false;
  /** @type {(dollars: number | null) => Promise<void>} Rejects with a readable message when the save fails. */
  export let onSave;

  let editing = false;
  let saving = false;
  let text = '';
  let error = '';
  const errorId = `money-error-${Math.random().toString(36).slice(2)}`;
  /** @type {HTMLInputElement} */
  let inputEl;
  /** @type {HTMLButtonElement} */
  let editButton;

  const plain = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  async function startEditing() {
    text = value === null ? '' : plain.format(value);
    error = '';
    editing = true;
    await tick();
    inputEl.select();
  }

  async function stopEditing() {
    editing = false;
    await tick();
    editButton?.focus();
  }

  async function save() {
    if (saving) return;

    const dollars = toNumber(text);
    const cleared = clearable && text.trim() === '';
    if (!cleared && (dollars === null || dollars <= 0)) {
      error = 'Enter an amount above $0.';
      inputEl.focus();
      return;
    }

    saving = true;
    error = '';
    try {
      await onSave(dollars);
      await stopEditing();
    } catch (saveError) {
      error = /** @type {Error} */ (saveError).message;
    } finally {
      saving = false;
    }
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key === 'Escape' && !saving) {
      stopEditing();
    }
  }
</script>

{#if editing}
  <form class="inline-flex max-w-full flex-col text-right" on:submit|preventDefault={save}>
    <span class="flex items-center justify-end gap-1">
      <input
        bind:this={inputEl}
        bind:value={text}
        type="text"
        inputmode="decimal"
        autocomplete="off"
        aria-label={`New ${label} in dollars`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        readonly={saving}
        on:keydown={handleKeydown}
      />
      <button type="submit" class="icon-button save" disabled={saving} aria-label={`Save ${label}`} title="Save">
        <Check size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="icon-button"
        disabled={saving}
        aria-label="Cancel"
        title="Cancel"
        on:click={stopEditing}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </span>
    {#if saving}
      <span class="mt-1 block text-xs font-normal text-slate-500" role="status">Saving...</span>
    {:else if error}
      <span id={errorId} class="mt-1 block max-w-56 self-end whitespace-normal text-xs font-normal text-red-700" role="alert">{error}</span>
    {/if}
  </form>
{:else}
  <span class="display inline-flex items-center gap-1" class:subtle>
    {#if editable}
      <button
        bind:this={editButton}
        type="button"
        class="icon-button"
        aria-label={`Edit ${label}`}
        title="Edit"
        on:click={startEditing}
      >
        <Pencil size={14} aria-hidden="true" />
      </button>
    {/if}
    {display}
  </span>
{/if}

<style>
  .subtle {
    flex-direction: row-reverse;
  }

  @media (hover: hover) {
    .subtle .icon-button {
      opacity: 0;
    }

    :global(tr:hover) .subtle .icon-button,
    .subtle .icon-button:focus-visible {
      opacity: 1;
    }
  }

  input {
    width: 8rem;
    min-width: 0;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 0.2rem 0.5rem;
    text-align: right;
    font: inherit;
    color: #0f172a;
    background: #fff;
  }

  .icon-button {
    display: inline-flex;
    flex: none;
    padding: 0.3rem;
    border-radius: 6px;
    background: transparent;
    color: #64748b;
  }

  .icon-button:hover {
    background: #e2e8f0;
    color: #334155;
  }

  .icon-button.save {
    background: #0f766e;
    color: #fff;
  }

  .icon-button.save:hover {
    background: #115e59;
  }
</style>
