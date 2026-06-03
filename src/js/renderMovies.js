import { formatYear } from "./utils.js";

/**
 * Renders movie cards inside the provided container.
 *
 * @param {HTMLElement} container - Element that receives the movie cards.
 * @param {Array<Object>} movies - Movies to render.
 */
export function renderMovies(container, movies) {
  // Clearing with textContent removes previous nodes without interpreting CSV content as HTML.
  container.textContent = "";

  movies.forEach((movie) => {
    // Each movie is rendered as an article because it is a standalone result item.
    const card = document.createElement("article");
    card.className = "movie-card";

    const content = document.createElement("div");
    content.className = "movie-card__content";

    const meta = document.createElement("p");
    meta.className = "movie-card__meta";
    // Metadata is built separately so missing year or rating values do not create stray separators.
    meta.textContent = buildMetaText(movie);

    const title = document.createElement("h3");
    title.className = "movie-card__title";
    // textContent keeps dataset values safe even when titles contain special characters.
    title.textContent = movie.title || "Filme sem título";

    const description = document.createElement("p");
    description.className = "movie-card__description";
    description.textContent =
      movie.description || movie.overview || "Descrição não disponível.";

    const tags = document.createElement("ul");
    tags.className = "movie-card__tags";
    tags.setAttribute("aria-label", `Tags de ${title.textContent}`);

    // Tags are joined visually as chips while the original array remains unchanged.
    (movie.tags || movie.genres || []).slice(0, 4).forEach((tag) => {
      const tagItem = document.createElement("li");
      tagItem.className = "movie-card__tag";
      tagItem.textContent = tag;
      tags.appendChild(tagItem);
    });

    content.append(meta, title, description, tags);
    // Appending built nodes in order keeps the visual hierarchy predictable.
    card.appendChild(content);
    container.appendChild(card);
  });
}

/**
 * Renders an empty state with a short visible message.
 *
 * @param {HTMLElement} container - Element that receives the state message.
 * @param {string} message - Message displayed to the user.
 */
export function renderEmptyState(container, message) {
  // The empty state replaces any previous card list or loading indicator.
  container.textContent = "";

  const emptyState = document.createElement("p");
  emptyState.className = "empty-state";
  emptyState.textContent = message;

  container.appendChild(emptyState);
}

/**
 * Renders a looping loading indicator while the interface is processing data.
 *
 * @param {HTMLElement} container - Element that receives the loading state.
 * @param {string} message - Message displayed near the loading indicator.
 */
export function renderLoadingState(container, message) {
  // The loading state is announced politely without interrupting screen reader focus.
  container.textContent = "";

  const loadingState = document.createElement("div");
  loadingState.className = "loading-state";
  loadingState.setAttribute("role", "status");
  loadingState.setAttribute("aria-live", "polite");

  const spinner = document.createElement("span");
  spinner.className = "loading-state__spinner";
  spinner.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.textContent = message;

  loadingState.append(spinner, text);
  container.appendChild(loadingState);
}

/**
 * Builds the small metadata line shown above each movie title.
 *
 * @param {Object} movie - Movie displayed by the card.
 * @returns {string} Year and rating text, or a generic fallback.
 */
function buildMetaText(movie) {
  const year = formatYear(movie.year || movie.releaseDate);
  const rating = movie.voteAverage
    ? `Nota ${Number(movie.voteAverage).toFixed(1)}`
    : "";

  return [year, rating].filter(Boolean).join(" - ") || "Filme";
}
