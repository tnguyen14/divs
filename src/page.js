import { writable } from 'svelte/store';

const base = import.meta.env.BASE_URL;

/**
 * URL path of each page. The first page is the default.
 * Every other page also needs an HTML file, which the build script in package.json
 * makes, so that GitHub Pages can serve its URL.
 * @type {Record<string, string>}
 */
export const pages = { divs: base, schwab: `${base}schwab` };

function currentPage() {
  const path = location.pathname.replace(/\/$/, '');
  return Object.keys(pages).find((name) => pages[name] === path) ?? Object.keys(pages)[0];
}

/** Name of the page in the URL. */
export const page = writable(currentPage());

/** Read the page from the URL again. Needed after changing the URL with the history API. */
export const syncPage = () => page.set(currentPage());

window.addEventListener('popstate', syncPage);

/**
 * Open a page link without reloading the app, which would load all data again.
 * Leaves clicks that open a new tab or window to the browser.
 * @param {MouseEvent} event
 */
export function openPage(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  event.preventDefault();
  const { href } = /** @type {HTMLAnchorElement} */ (event.currentTarget);
  if (href !== location.href) {
    history.pushState({}, '', href);
    syncPage();
  }
}
