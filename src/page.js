import { writable } from 'svelte/store';

/** The app's pages, each at `#/<name>`. The first one is also the default. */
export const pages = ['divs', 'schwab'];

function currentPage() {
  const name = location.hash.replace(/^#\/?/, '');
  return pages.includes(name) ? name : pages[0];
}

/** Name of the page in the URL hash. */
export const page = writable(currentPage());

/** Read the page from the URL again. Needed after history.replaceState, which fires no hashchange. */
export const syncPage = () => page.set(currentPage());

window.addEventListener('hashchange', syncPage);
