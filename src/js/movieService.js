import { normalizeText } from "./utils.js";

/**
 * Finds movies that contain at least one of the selected tags.
 *
 * @param {Array<Object>} movies - Movies loaded from the local CSV dataset.
 * @param {string[]} tags - Tags used as search filters.
 * @returns {Array<Object>} Filtered movie list.
 */
export function findMoviesByTags(movies, tags) {
  if (!Array.isArray(movies)) {
    return [];
  }

  // Search terms are normalized once so every movie uses the same comparison format.
  const normalizedTags = normalizeTags(tags);

  if (normalizedTags.length === 0) {
    return movies;
  }

  return movies.filter((movie) => {
    // Some datasets expose searchable values as tags, while this CSV also uses genres.
    const movieTags = normalizeTags(movie.tags || movie.genres);

    // The search uses OR logic: a movie matches if it has at least one selected tag.
    return normalizedTags.some((tag) => movieTags.includes(tag));
  });
}

/**
 * Lists unique tags found in the movie dataset.
 *
 * @param {Array<Object>} movies - Movies loaded from the local CSV dataset.
 * @returns {string[]} Alphabetically sorted tags.
 */
export function listAvailableTags(movies) {
  if (!Array.isArray(movies)) {
    return [];
  }

  // The map stores normalized names as keys to remove duplicates safely.
  const tagsByNormalizedName = new Map();

  movies.forEach((movie) => {
    (movie.tags || movie.genres || []).forEach((tag) => {
      const normalizedTag = normalizeText(tag);

      if (normalizedTag && !tagsByNormalizedName.has(normalizedTag)) {
        // The original trimmed value is kept for display after duplicate detection.
        tagsByNormalizedName.set(normalizedTag, String(tag).trim());
      }
    });
  });

  // Sorting keeps suggestions stable between renders.
  return [...tagsByNormalizedName.values()].sort((firstTag, secondTag) =>
    firstTag.localeCompare(secondTag)
  );
}

/**
 * Converts a raw tag list into normalized values used by search functions.
 *
 * @param {string[]} tags - Raw tag list.
 * @returns {string[]} Normalized non-empty tags.
 */
function normalizeTags(tags) {
  if (!Array.isArray(tags)) {
    return [];
  }

  return tags.map((tag) => normalizeText(tag)).filter(Boolean);
}
