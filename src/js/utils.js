/**
 * Normalizes text values before comparing tags.
 *
 * @param {string} text - Raw text value.
 * @returns {string} Lowercase text without accents or extra spaces.
 */
export function normalizeText(text) {
  return String(text)
    .trim()
    .toLowerCase()
    // NFD separates letters from accent marks so the next replace can remove accents.
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Formats a date-like string as a display year.
 *
 * @param {string} value - Raw date or year value.
 * @returns {string} Year used by movie cards.
 */
export function formatYear(value) {
  if (!value) {
    return "";
  }

  // The CSV can provide either a full date or an already shortened year.
  return String(value).slice(0, 4);
}
