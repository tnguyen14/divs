<script>
  import { LoaderCircle } from '@lucide/svelte';

  /** Text shown next to the spinner, and announced to screen readers. */
  export let message = 'Loading...';
</script>

<span class="loading-indicator" role="status" aria-live="polite">
  <LoaderCircle class="animate-spin" size={18} aria-hidden="true" />
  <span>{message}</span>
</span>
