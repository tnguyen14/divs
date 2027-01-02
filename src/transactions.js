/** @typedef {import('./schwab').SchwabRecord} SchwabRecord */

/**
 * Make a predicate for a search. A query that is exactly a symbol matches only
 * that symbol, since short ones like "O" are part of nearly every description.
 * @param {string} query
 * @param {SchwabRecord[]} records - all records, to know which symbols exist
 * @returns {(record: SchwabRecord) => boolean}
 */
export function searchMatcher(query, records) {
  const text = query.trim().toLowerCase();
  if (!text) return () => true;

  const lower = (/** @type {unknown} */ value) => String(value ?? '').toLowerCase();
  if (records.some((record) => lower(record.Symbol) === text)) {
    return (record) => lower(record.Symbol) === text;
  }
  return (record) =>
    ['Symbol', 'Description', 'Note', 'Action', 'Type'].some((field) => lower(record[field]).includes(text));
}
