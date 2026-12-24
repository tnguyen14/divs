import { writable } from 'svelte/store';

/** Auth0 audience of the lists API; its tokens differ from the sheets API's. */
export const listsAudience = 'https://lists.cloud.tridnguyen.com';

/** The divs list holds portfolio numbers that aren't in the Schwab data. */
export const listsMetaUrl = `${listsAudience}/divs/schwab/meta`;

/**
 * Meta of the divs/schwab list, in integer cents, e.g. `{ portfolioValue: 41235025, costBasis: 33890000 }`.
 * @type {import('svelte/store').Writable<Record<string, unknown> | null>}
 */
export const listMeta = writable(null);

const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(2020, i, 1)),
);

/**
 * A month's account value from list meta `accountValues` (`{ "YYYY": { "MM": cents } }`), in dollars.
 * Accepts months with or without a leading zero ("03" or "3").
 *
 * @example
 * accountValueFor({ accountValues: { 2026: { 11: 55288700 } } }, 'Nov 2026'); // => 552887
 *
 * @param {Record<string, any> | null} meta
 * @param {string} month - a month label from months.js, e.g. 'Nov 2026'
 * @returns {number | null} dollars, or null when the month has no value
 */
export function accountValueFor(meta, month) {
  const [name, year] = month.split(' ');
  const monthNumber = monthNames.indexOf(name) + 1;
  const byMonth = meta?.accountValues?.[year];
  if (!monthNumber || !byMonth) return null;
  const cents = byMonth[String(monthNumber).padStart(2, '0')] ?? byMonth[String(monthNumber)];
  return typeof cents === 'number' ? cents / 100 : null;
}
