import { writable } from 'svelte/store';

/** Auth0 audience of the lists API; its tokens differ from the sheets API's. */
export const listsAudience = 'https://lists.cloud.tridnguyen.com';

/** The divs list holds portfolio numbers that aren't in the Schwab data. */
export const listsMetaUrl = `${listsAudience}/divs/tri/meta`;

/**
 * Meta of the divs/tri list, e.g. `{ portfolioValue: 412350, costBasis: 338900 }`.
 * @type {import('svelte/store').Writable<Record<string, unknown> | null>}
 */
export const listMeta = writable(null);
