import Papa from "papaparse";

// Default values centralize dataset location and pagination size for the repository.
const DEFAULT_MOVIES_PATH = "/data/movies.csv";
const DEFAULT_PAGE_SIZE = 20;

/**
 * Repository-style service for loading and searching movies from the local CSV dataset.
 */
export class MovieCsvRepository {
  // Private cache prevents repeated network requests for the same local CSV file.
  static #movies = null;

  /**
   * Loads the movie dataset only once and keeps it cached in memory.
   *
   * @param {string} path - Public CSV path served by the development server.
   * @returns {Promise<Array<Object>>} Movie objects parsed from the CSV dataset.
   */
  static async loadMovies(path = DEFAULT_MOVIES_PATH) {
    if (this.#movies) {
      return this.#movies;
    }

    // The repository loads raw CSV first, then converts it into app-ready objects.
    const csvText = await this.#loadCsv(path);
    this.#movies = this.parseCsvToMovies(csvText);

    return this.#movies;
  }

  /**
   * Converts raw CSV text into movie objects used by the application.
   *
   * @param {string} csvText - Raw CSV content loaded from the local dataset.
   * @returns {Array<Object>} Normalized movie objects.
   */
  static parseCsvToMovies(csvText) {
    if (!csvText || !String(csvText).trim()) {
      return [];
    }

    // Papa Parse reads the header row and returns each CSV row as an object.
    const result = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim()
    });

    if (result.errors.length > 0) {
      throw new Error("Falha ao interpretar o arquivo CSV de filmes.");
    }

    return result.data
      // Rows without the required display/search fields are ignored by the interface.
      .filter((item) => item.id && item.title && item.genres)
      .map((item) => {
        // The current dataset stores genres as a hyphen-separated text list.
        const genres = this.#splitList(item.genres);

        return {
          id: item.id,
          title: item.title,
          genres,
          // Tags mirror genres so the rest of the app can use generic tag filtering.
          tags: genres,
          originalLanguage: item.original_language || "",
          overview: item.overview || "",
          popularity: item.popularity || "",
          releaseDate: item.release_date || "",
          runtime: item.runtime || "",
          status: item.status || "",
          voteAverage: item.vote_average || "",
          voteCount: item.vote_count || "",
          posterPath: item.poster_path || "",
          backdropPath: item.backdrop_path || ""
        };
      });
  }

  /**
   * Finds every movie that has at least one of the provided genre tags.
   *
   * @param {string[]} tags - Genre tags selected by the user.
   * @param {string} path - Optional CSV path used mainly for tests or alternate datasets.
   * @returns {Promise<Array<Object>>} Movies that match at least one genre tag.
   */
  static async findMoviesByTags(tags, path = DEFAULT_MOVIES_PATH) {
    const movies = await this.loadMovies(path);

    // Filtering is delegated so loaded and preloaded lists follow the same rule.
    return this.filterMoviesByTags(movies, tags);
  }

  /**
   * Filters a provided movie list by genre tags without reading the CSV again.
   *
   * @param {Array<Object>} movies - Movie list already loaded from the CSV dataset.
   * @param {string[]} tags - Genre tags used as search filters.
   * @returns {Array<Object>} Movies that contain at least one matching genre.
   */
  static filterMoviesByTags(movies, tags) {
    if (!Array.isArray(movies)) {
      return [];
    }

    // Search terms are normalized once before looping through the movie list.
    const normalizedTags = this.#normalizeTags(tags);

    if (normalizedTags.length === 0) {
      return movies;
    }

    return movies.filter((movie) => {
      const movieGenres = this.#normalizeTags(movie.genres || movie.tags);

      // The search uses OR logic: any matching genre is enough to include the movie.
      return normalizedTags.some((tag) => movieGenres.includes(tag));
    });
  }

  /**
   * Returns one page from an already loaded movie list without mutating the source array.
   *
   * @param {Array<Object>} movies - Movie list already loaded or filtered in memory.
   * @param {number} page - One-based page number requested by the interface.
   * @param {number} pageSize - Amount of movies displayed per page.
   * @returns {Object} Pagination metadata and movies for the current page.
   */
  static getMoviePage(movies, page = 1, pageSize = DEFAULT_PAGE_SIZE) {
    if (!Array.isArray(movies)) {
      return this.#buildPageResult([], 1, pageSize, 0, 0);
    }

    // Page inputs are normalized to keep pagination stable even with invalid values.
    const safePageSize = this.#normalizePageSize(pageSize);
    const totalItems = movies.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
    const currentPage = this.#clampPage(page, totalPages);
    const startIndex = (currentPage - 1) * safePageSize;
    const endIndex = startIndex + safePageSize;

    // Slice reads only the requested window, keeping page rendering inexpensive.
    return this.#buildPageResult(
      movies.slice(startIndex, endIndex),
      currentPage,
      safePageSize,
      totalItems,
      totalPages
    );
  }

  /**
   * Clears the in-memory cache, which is useful when tests need a fresh dataset.
   */
  static clearCache() {
    this.#movies = null;
  }

  /**
   * Loads raw CSV text from the local public folder.
   *
   * @param {string} path - CSV path served by Vite.
   * @returns {Promise<string>} Raw CSV text.
   */
  static async #loadCsv(path) {
    const response = await fetch(path);

    if (!response.ok) {
      throw new Error("Falha ao carregar o arquivo CSV de filmes.");
    }

    return response.text();
  }

  /**
   * Splits the dataset list field into clean string values.
   *
   * @param {string} value - Raw list value from the CSV row.
   * @returns {string[]} Clean list items.
   */
  static #splitList(value) {
    return String(value)
      .split("-")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  /**
   * Normalizes a tag array and removes empty values before comparison.
   *
   * @param {string[]} tags - Raw tags or genres.
   * @returns {string[]} Normalized tag values.
   */
  static #normalizeTags(tags) {
    if (!Array.isArray(tags)) {
      return [];
    }

    return tags.map((tag) => this.#normalizeText(tag)).filter(Boolean);
  }

  /**
   * Makes text comparison case-insensitive and accent-insensitive.
   *
   * @param {string} text - Raw text value.
   * @returns {string} Normalized text.
   */
  static #normalizeText(text) {
    return String(text)
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /**
   * Creates a consistent pagination response object for the interface.
   *
   * @param {Array<Object>} items - Movies shown on the current page.
   * @param {number} currentPage - Normalized current page.
   * @param {number} pageSize - Normalized page size.
   * @param {number} totalItems - Total movies in the active list.
   * @param {number} totalPages - Total pages in the active list.
   * @returns {Object} Pagination data used by app.js.
   */
  static #buildPageResult(items, currentPage, pageSize, totalItems, totalPages) {
    return {
      items,
      currentPage,
      pageSize,
      totalItems,
      totalPages,
      hasPreviousPage: currentPage > 1,
      hasNextPage: currentPage < totalPages
    };
  }

  /**
   * Converts page size input into a positive integer.
   *
   * @param {number} pageSize - Raw page size value.
   * @returns {number} Safe page size.
   */
  static #normalizePageSize(pageSize) {
    const parsedPageSize = Number.parseInt(pageSize, 10);

    return Number.isFinite(parsedPageSize) && parsedPageSize > 0
      ? parsedPageSize
      : DEFAULT_PAGE_SIZE;
  }

  /**
   * Keeps the requested page inside the available page range.
   *
   * @param {number} page - Raw requested page.
   * @param {number} totalPages - Maximum page number.
   * @returns {number} Safe page number.
   */
  static #clampPage(page, totalPages) {
    const parsedPage = Number.parseInt(page, 10);

    if (!Number.isFinite(parsedPage) || parsedPage < 1) {
      return 1;
    }

    return Math.min(parsedPage, totalPages);
  }
}
