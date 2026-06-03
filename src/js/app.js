import { MovieCsvRepository } from "./csvService.js";
import { findMoviesByTags, listAvailableTags } from "./movieService.js";
import {
  renderEmptyState,
  renderLoadingState,
  renderMovies
} from "./renderMovies.js";
import { normalizeText } from "./utils.js";

// Pagination, suggestions and loading constants keep interface behavior easy to tune.
const MOVIES_PER_PAGE = 20;
const SUGGESTION_LIMIT = 12;
const SEARCH_LOADING_DELAY = 250;
const VISIBLE_PAGE_BUTTONS = 5;

// DOM references are grouped in one object to avoid repeated queries across handlers.
const elements = {
  form: document.querySelector("#search-form"),
  tagField: document.querySelector("#tag-field"),
  tagInput: document.querySelector("#tag-input"),
  selectedTags: document.querySelector("#selected-tags"),
  suggestions: document.querySelector("#tag-suggestions"),
  clearButton: document.querySelector("#clear-button"),
  statusMessage: document.querySelector("#status-message"),
  movieList: document.querySelector("#movie-list"),
  resultsCount: document.querySelector("#results-count"),
  pagination: document.querySelector("#pagination")
};

// The application state stores loaded data and the current interface selection in memory.
const state = {
  movies: [],
  visibleMovies: [],
  currentPage: 1,
  selectedTags: [],
  availableTags: [],
  isSearching: false
};

initApp();

/**
 * Starts the application by loading the CSV once and rendering the initial movie list.
 */
async function initApp() {
  showLoadingState();
  bindEvents();

  try {
    // Movies are cached by the repository, so later searches do not fetch the CSV again.
    state.movies = await MovieCsvRepository.loadMovies();
    state.availableTags = listAvailableTags(state.movies);

    renderSelectedTags();
    renderSuggestions();
    setVisibleMovies(state.movies);
    setStatusMessage(
      "Filmes carregados. Adicione tags e clique em Buscar filmes."
    );
  } catch (error) {
    showErrorState(error);
  }
}

/**
 * Connects user interactions to state updates and rendering functions.
 */
function bindEvents() {
  elements.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    // Submitting the form first turns the typed value into a selected tag.
    addTagFromInput();
    await searchMovies();
  });

  elements.clearButton.addEventListener("click", () => {
    // Clearing search restores the full loaded list without touching the CSV cache.
    state.selectedTags = [];
    elements.tagInput.value = "";
    renderSelectedTags();
    renderSuggestions();
    setVisibleMovies(state.movies);
    setStatusMessage("Busca limpa. Exibindo filmes em destaque.");
  });

  elements.pagination.addEventListener("click", (event) => {
    // Event delegation keeps pagination working after buttons are re-rendered.
    const button = event.target.closest("[data-page]");

    if (!button || state.isSearching) {
      return;
    }

    updateCurrentPage(Number(button.dataset.page));
  });

  elements.tagField.addEventListener("click", () => {
    // The whole tag field behaves like an input area for easier mouse use.
    elements.tagInput.focus();
  });

  elements.tagInput.addEventListener("keydown", (event) => {
    // Enter and comma are both quick ways to confirm a tag while typing.
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTagFromInput();
    }

    // Backspace removes the latest chip only when the text input is already empty.
    if (
      event.key === "Backspace" &&
      !elements.tagInput.value &&
      state.selectedTags.length > 0
    ) {
      state.selectedTags.pop();
      renderSelectedTags();
      renderSuggestions();
      setStatusMessage(
        "Tag removida. Clique em Buscar filmes para atualizar os resultados."
      );
    }
  });
}

/**
 * Reads the input value and tries to add it to the selected tag list.
 */
function addTagFromInput() {
  const tag = elements.tagInput.value.trim();

  if (!tag) {
    return;
  }

  const wasAdded = addSelectedTag(tag);
  elements.tagInput.value = "";

  setStatusMessage(
    wasAdded
      ? "Tag adicionada. Clique em Buscar filmes para pesquisar."
      : "Essa tag já foi adicionada."
  );
}

/**
 * Adds a tag only when its normalized value is not already selected.
 *
 * @param {string} tag - Tag typed by the user or clicked from suggestions.
 * @returns {boolean} Whether the tag was added.
 */
function addSelectedTag(tag) {
  const normalizedTag = normalizeText(tag);
  const alreadySelected = state.selectedTags.some(
    (selectedTag) => normalizeText(selectedTag) === normalizedTag
  );

  if (!normalizedTag || alreadySelected) {
    return false;
  }

  state.selectedTags.push(tag.trim());
  renderSelectedTags();
  renderSuggestions();

  return true;
}

/**
 * Removes a selected tag using normalized comparison so accents and case do not matter.
 *
 * @param {string} tag - Tag to remove from the current selection.
 */
function removeSelectedTag(tag) {
  const normalizedTag = normalizeText(tag);

  state.selectedTags = state.selectedTags.filter(
    (selectedTag) => normalizeText(selectedTag) !== normalizedTag
  );

  renderSelectedTags();
  renderSuggestions();
  setStatusMessage(
    "Tag removida. Clique em Buscar filmes para atualizar os resultados."
  );
}

/**
 * Runs the movie search against the already loaded dataset and updates visible results.
 */
async function searchMovies() {
  if (state.isSearching) {
    return;
  }

  showSearchLoadingState();

  try {
    // The short delay gives the browser a paint cycle, so the loading loop is visible.
    await wait(SEARCH_LOADING_DELAY);

    const matchingMovies = findMoviesByTags(state.movies, state.selectedTags);

    // Empty selection is treated as browsing all movies instead of an error.
    if (state.selectedTags.length === 0) {
      setVisibleMovies(state.movies);
      setStatusMessage(
        "Exibindo filmes em destaque. Adicione uma tag para filtrar."
      );
      return;
    }

    // Empty search results replace the list with a clear state and reset pagination.
    if (matchingMovies.length === 0) {
      elements.resultsCount.textContent = "0 filmes";
      elements.pagination.textContent = "";
      renderEmptyState(
        elements.movieList,
        "Nenhum filme encontrado para essa tag."
      );
      setStatusMessage("Nenhum filme encontrado para essa tag.");
      return;
    }

    // Matching movies become the source list used by pagination.
    setVisibleMovies(matchingMovies);
    setStatusMessage(
      `${matchingMovies.length} ${matchingMovies.length === 1 ? "filme encontrado" : "filmes encontrados"}.`
    );
  } finally {
    hideSearchLoadingState();
  }
}

/**
 * Renders selected tags as removable chips beside the text input.
 */
function renderSelectedTags() {
  elements.selectedTags.textContent = "";

  state.selectedTags.forEach((tag) => {
    const item = document.createElement("li");
    item.className = "selected-tag";

    const text = document.createElement("span");
    text.textContent = tag;

    const button = document.createElement("button");
    button.className = "selected-tag__remove";
    button.type = "button";
    button.textContent = "x";
    button.setAttribute("aria-label", `Remover ${tag}`);
    // Stop propagation prevents the chip remove button from refocusing the tag field.
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      removeSelectedTag(tag);
    });

    item.append(text, button);
    elements.selectedTags.appendChild(item);
  });

  // The placeholder is hidden when chips exist because the field already has context.
  elements.tagInput.placeholder =
    state.selectedTags.length > 0 ? "" : "Digite um gênero ou clima...";
}

/**
 * Renders a short list of available tag suggestions that are not already selected.
 */
function renderSuggestions() {
  elements.suggestions.textContent = "";

  // Normalized values avoid showing duplicate suggestions with different casing or accents.
  const selectedNormalizedTags = state.selectedTags.map(normalizeText);
  const visibleTags = state.availableTags
    .filter((tag) => !selectedNormalizedTags.includes(normalizeText(tag)))
    .slice(0, SUGGESTION_LIMIT);

  visibleTags.forEach((tag) => {
    const button = document.createElement("button");
    button.className = "tag-suggestion";
    button.type = "button";
    button.textContent = `+ ${tag}`;
    // Suggestion buttons reuse the same validation path as manually typed tags.
    button.addEventListener("click", () => {
      const wasAdded = addSelectedTag(tag);
      setStatusMessage(
        wasAdded
          ? "Tag adicionada. Clique em Buscar filmes para pesquisar."
          : "Essa tag já foi adicionada."
      );
      elements.tagInput.focus();
    });

    elements.suggestions.appendChild(button);
  });
}

/**
 * Replaces the movie list used by pagination and starts from the requested page.
 *
 * @param {Array<Object>} movies - Movies that should be visible after filtering.
 * @param {number} page - One-based page number to display.
 */
function setVisibleMovies(movies, page = 1) {
  state.visibleMovies = Array.isArray(movies) ? movies : [];
  state.currentPage = page;

  updatePaginatedResults();
}

/**
 * Changes only the current page while keeping the active filtered movie list.
 *
 * @param {number} page - Page selected by the user.
 */
function updateCurrentPage(page) {
  state.currentPage = page;
  updatePaginatedResults();
}

/**
 * Calculates the current page data and renders the corresponding cards and controls.
 */
function updatePaginatedResults() {
  const pageData = MovieCsvRepository.getMoviePage(
    state.visibleMovies,
    state.currentPage,
    MOVIES_PER_PAGE
  );

  state.currentPage = pageData.currentPage;
  updateResultsCount(pageData);

  // An empty visible list can happen after load errors or invalid data.
  if (pageData.totalItems === 0) {
    renderEmptyState(elements.movieList, "Nenhum filme disponível.");
    elements.pagination.textContent = "";
    return;
  }

  renderMovies(elements.movieList, pageData.items);
  renderPagination(pageData);
}

/**
 * Updates the compact result count shown above the movie cards.
 *
 * @param {Object} pageData - Pagination metadata returned by the repository.
 */
function updateResultsCount(pageData) {
  if (pageData.totalItems === 0) {
    elements.resultsCount.textContent = "0 filmes";
    return;
  }

  const firstVisibleMovie = (pageData.currentPage - 1) * pageData.pageSize + 1;
  const lastVisibleMovie = Math.min(
    firstVisibleMovie + pageData.items.length - 1,
    pageData.totalItems
  );

  // The range helps users understand which page window they are viewing.
  elements.resultsCount.textContent = `${firstVisibleMovie}-${lastVisibleMovie} de ${pageData.totalItems} ${
    pageData.totalItems === 1 ? "filme" : "filmes"
  }`;
}

/**
 * Renders previous, numbered and next pagination buttons.
 *
 * @param {Object} pageData - Pagination metadata for the active movie list.
 */
function renderPagination(pageData) {
  elements.pagination.textContent = "";

  if (pageData.totalPages <= 1) {
    return;
  }

  const fragment = document.createDocumentFragment();
  const previousButton = createPaginationButton(
    "Anterior",
    pageData.currentPage - 1,
    !pageData.hasPreviousPage
  );
  const nextButton = createPaginationButton(
    "Próxima",
    pageData.currentPage + 1,
    !pageData.hasNextPage
  );

  fragment.appendChild(previousButton);

  // Only a small window of page numbers is shown so pagination stays compact.
  getVisiblePages(pageData.currentPage, pageData.totalPages).forEach((page) => {
    const button = createPaginationButton(String(page), page);

    if (page === pageData.currentPage) {
      button.classList.add("pagination__button--active");
      button.setAttribute("aria-current", "page");
    }

    fragment.appendChild(button);
  });

  fragment.appendChild(nextButton);
  elements.pagination.appendChild(fragment);
}

/**
 * Creates a pagination button with the target page stored in a data attribute.
 *
 * @param {string} label - Text shown inside the button.
 * @param {number} page - Page number used by the click handler.
 * @param {boolean} isDisabled - Whether the button should be disabled.
 * @returns {HTMLButtonElement} Pagination button.
 */
function createPaginationButton(label, page, isDisabled = false) {
  const button = document.createElement("button");
  button.className = "pagination__button";
  button.type = "button";
  button.textContent = label;
  button.dataset.page = String(page);
  button.disabled = isDisabled;

  return button;
}

/**
 * Builds a centered window of page numbers around the current page.
 *
 * @param {number} currentPage - Active page number.
 * @param {number} totalPages - Total available pages.
 * @returns {number[]} Page numbers that should be rendered.
 */
function getVisiblePages(currentPage, totalPages) {
  const halfWindow = Math.floor(VISIBLE_PAGE_BUTTONS / 2);
  // The start page is clamped so the window never goes below 1 or past the end.
  const startPage = Math.max(
    1,
    Math.min(currentPage - halfWindow, totalPages - VISIBLE_PAGE_BUTTONS + 1)
  );
  const endPage = Math.min(totalPages, startPage + VISIBLE_PAGE_BUTTONS - 1);

  return Array.from(
    { length: endPage - startPage + 1 },
    (_, index) => startPage + index
  );
}

/**
 * Shows the initial loading state while the CSV is being fetched and parsed.
 */
function showLoadingState() {
  elements.resultsCount.textContent = "Carregando";
  elements.pagination.textContent = "";
  renderLoadingState(elements.movieList, "Carregando filmes...");
  setStatusMessage("Carregando filmes...");
}

/**
 * Disables controls and shows feedback while a search is being processed.
 */
function showSearchLoadingState() {
  state.isSearching = true;
  elements.form.setAttribute("aria-busy", "true");
  elements.resultsCount.textContent = "Buscando";
  elements.pagination.textContent = "";
  renderLoadingState(elements.movieList, "Buscando filmes...");
  setStatusMessage("Buscando filmes...");
  updateSearchControls(true);
}

/**
 * Re-enables controls after search rendering finishes.
 */
function hideSearchLoadingState() {
  state.isSearching = false;
  elements.form.removeAttribute("aria-busy");
  updateSearchControls(false);
}

/**
 * Shows a friendly dataset error while logging the detailed error for debugging.
 *
 * @param {Error} error - Error thrown while loading or parsing the CSV dataset.
 */
function showErrorState(error) {
  elements.resultsCount.textContent = "Erro";
  elements.pagination.textContent = "";
  renderEmptyState(
    elements.movieList,
    "Falha ao carregar a base de dados. Verifique o arquivo movies.csv."
  );
  setStatusMessage(
    "Falha ao carregar a base de dados. Verifique o arquivo movies.csv."
  );

  // Keep the technical error in the console so the visible message stays simple.
  console.error(error);
}

/**
 * Updates the live status message used by screen readers and visible feedback.
 *
 * @param {string} message - Status text displayed to the user.
 */
function setStatusMessage(message) {
  elements.statusMessage.textContent = message;
}

/**
 * Enables or disables every search-related control at once.
 *
 * @param {boolean} isDisabled - Whether controls should be disabled.
 */
function updateSearchControls(isDisabled) {
  const controls = [
    ...elements.form.querySelectorAll("button, input"),
    ...elements.suggestions.querySelectorAll("button")
  ];

  controls.forEach((control) => {
    control.disabled = isDisabled;
  });
}

/**
 * Waits for a short interval without blocking the browser main thread.
 *
 * @param {number} milliseconds - Delay duration.
 * @returns {Promise<void>} Promise resolved after the requested delay.
 */
function wait(milliseconds) {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, milliseconds);
  });
}
